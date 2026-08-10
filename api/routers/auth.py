"""Auth router: signup, invite signup, login, me."""
from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import Principal, current_user, get_principal
from ..firebase import verify_id_token
from ..models import Invite, Organization, User
from ..schemas import FirebaseAuthRequest, InviteSignupRequest, LoginRequest, SignupRequest, TokenOut, UserOut
from ..security import create_access_token, hash_password, verify_password
from ..settings import get_settings
from ..timeutil import utcnow

log = logging.getLogger("synapse.auth")
router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def _token_for(user: User) -> TokenOut:
    token = create_access_token(user.id, user.org_id, user.role, user.email)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/signup", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def signup(req: SignupRequest, db: Session = Depends(get_db)):
    existing = db.execute(select(User).where(User.email == req.email)).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    org = Organization(name=req.org_name)
    db.add(org)
    db.flush()
    user = User(
        org_id=org.id,
        email=req.email,
        name=req.name,
        password_hash=hash_password(req.password),
        role="admin",
    )
    db.add(user)
    db.commit()
    log.info("org + admin created", extra={"org_id": org.id, "user_id": user.id})
    return _token_for(user)


@router.post("/signup/invite", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def signup_with_invite(req: InviteSignupRequest, db: Session = Depends(get_db)):
    invite = db.execute(select(Invite).where(Invite.code == req.code)).scalar_one_or_none()
    if invite is None or invite.used_at is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or used invite code")
    if invite.expires_at < utcnow():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invite expired")

    existing = db.execute(select(User).where(User.email == req.email)).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = User(
        org_id=invite.org_id,
        email=req.email,
        name=req.name,
        password_hash=hash_password(req.password),
        role=invite.role,
    )
    invite.used_at = utcnow()
    db.add(user)
    db.commit()
    return _token_for(user)


@router.post("/login", response_model=TokenOut)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.execute(select(User).where(User.email == req.email)).scalar_one_or_none()
    if user is None or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    return _token_for(user)


@router.post("/firebase", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def firebase_login(req: FirebaseAuthRequest, db: Session = Depends(get_db)):
    """
    Exchange a Firebase ID token (email/password or Google sign-in) for a
    Synapse JWT. Users are provisioned on first sign-in: a new email creates
    an organization + admin (or joins via invite code when supplied).
    """
    settings = get_settings()
    if not settings.firebase_project_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Firebase auth is not configured",
        )

    claims, reason = verify_id_token(req.id_token, settings.firebase_project_id)
    if claims is None:
        log.warning("firebase login rejected", extra={"reason": reason})
        detail = "Invalid Firebase token"
        if not settings.is_production and reason:
            detail = f"Invalid Firebase token: {reason}"
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=detail)
    email = claims.get("email", "").lower()
    if not email:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Firebase account has no email")
    name = claims.get("name") or email.split("@")[0]

    user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if user is None:
        if req.invite_code:
            invite = db.execute(select(Invite).where(Invite.code == req.invite_code)).scalar_one_or_none()
            if invite is None or invite.used_at is not None or invite.expires_at < utcnow():
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or used invite code")
            user = User(
                org_id=invite.org_id,
                email=email,
                name=name,
                password_hash="!",  # passwordless: authentication is delegated to Firebase
                role=invite.role,
            )
            invite.used_at = utcnow()
        else:
            org = Organization(name=(req.org_name or "").strip() or f"{email.split('@')[0]}'s Org")
            db.add(org)
            db.flush()
            user = User(
                org_id=org.id,
                email=email,
                name=name,
                password_hash="!",
                role="admin",
            )
        db.add(user)
        db.commit()
        log.info("firebase user provisioned", extra={"org_id": user.org_id, "user_id": user.id})

    return _token_for(user)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(current_user), principal: Principal = Depends(get_principal)):
    if user is None:
        # api-key authenticated caller: no user identity to report
        return UserOut(
            id="api-key",
            email="service@api-key",
            name="API Key",
            role=principal.role,
            created_at=utcnow(),
        )
    return UserOut.model_validate(user)
