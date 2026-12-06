"""Auth router: signup, invite signup, login, me."""
from __future__ import annotations

import logging
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import Principal, current_user, get_principal
from ..firebase import verify_id_token
from ..models import Invite, Organization, User
from ..repo import invite_repo, org_repo, user_repo
from ..schemas import FirebaseAuthRequest, InviteSignupRequest, LoginRequest, SignupRequest, TokenOut, UserOut
from ..security import create_access_token, hash_password, random_invite_code, verify_password
from ..settings import get_settings
from ..timeutil import utcnow, utcnow_plus

log = logging.getLogger("synapse.auth")
router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def _token_for(user) -> TokenOut:
    token = create_access_token(user.id, user.org_id, user.role, user.email)
    return TokenOut(
        access_token=token, expires_in=get_settings().access_token_expire_minutes * 60,
        user=UserOut.model_validate(user),
    )


@router.post("/signup", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def signup(req: SignupRequest, db: Session = Depends(get_db)):
    existing = user_repo.get_user_by_email(db, req.email)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    org = org_repo.save_organization(db, Organization(name=req.org_name))
    user = user_repo.save_user(
        db,
        User(
            org_id=org.id,
            email=req.email,
            name=req.name,
            password_hash=hash_password(req.password),
            role="admin",
        ),
    )
    log.info("org + admin created", extra={"org_id": org.id, "user_id": user.id})
    return _token_for(user)


@router.post("/signup/invite", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def signup_with_invite(req: InviteSignupRequest, db: Session = Depends(get_db)):
    invite = invite_repo.get_by_code(db, req.code)
    if invite is None or invite.used_at is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or used invite code")
    if invite.expires_at < utcnow():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invite expired")

    existing = user_repo.get_user_by_email(db, req.email)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = user_repo.save_user(
        db,
        User(
            org_id=invite.org_id,
            email=req.email,
            name=req.name,
            password_hash=hash_password(req.password),
            role=invite.role,
        ),
    )
    invite.used_at = utcnow()
    invite_repo.save(db, invite)
    return _token_for(user)


@router.post("/login", response_model=TokenOut)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = user_repo.get_user_by_email(db, req.email)
    if user is None or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    return _token_for(user)


@router.post("/firebase", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def firebase_login(req: FirebaseAuthRequest, db: Session = Depends(get_db)):
    """
    Exchange a Firebase password or Google sign-in ID token for a
    Synapse JWT. Users are provisioned on first sign-in: a new email creates
    an organization + admin (or joins via invite code when supplied). Firebase
    is used for login only — no other state is read from it.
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
    provider = (claims.get("firebase") or {}).get("sign_in_provider")
    if provider not in ("password", "google.com"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Use email and password or Google to sign in")
    if provider == "google.com" and claims.get("email_verified") is not True:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Verify your Google account email to sign in")
    email = claims.get("email", "").lower()
    if not email:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Firebase account has no email")
    name = claims.get("name") or email.split("@")[0]

    user = user_repo.get_user_by_email(db, email)
    if user is not None and user.password_hash != "!":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This account uses Synapse password sign-in")
    if user is None:
        if req.invite_code:
            invite = invite_repo.get_by_code(db, req.invite_code)
            if invite is None or invite.used_at is not None or invite.expires_at < utcnow():
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or used invite code")
            user = user_repo.save_user(
                db,
                User(org_id=invite.org_id, email=email, name=name, password_hash="!", role=invite.role),
            )
            invite.used_at = utcnow()
            invite_repo.save(db, invite)
        else:
            org = org_repo.save_organization(db, Organization(name=req.org_name or f"{email.split('@')[0]}'s Org"))
            user = user_repo.save_user(
                db,
                User(org_id=org.id, email=email, name=name, password_hash="!", role="admin"),
            )
        log.info("firebase user provisioned", extra={"org_id": user.org_id, "user_id": user.id})

    return _token_for(user)


@router.get("/me", response_model=UserOut)
def me(user=Depends(current_user), principal: Principal = Depends(get_principal)):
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
