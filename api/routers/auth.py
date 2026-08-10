"""Auth router: signup, invite signup, login, me."""
from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException, status

from ..cache import _invite, _org, _user, store
from ..deps import Principal, current_user, get_principal
from ..firebase import verify_id_token
from ..schemas import FirebaseAuthRequest, InviteSignupRequest, LoginRequest, SignupRequest, TokenOut, UserOut
from ..security import create_access_token, hash_password, verify_password
from ..settings import get_settings
from ..timeutil import utcnow

log = logging.getLogger("synapse.auth")
router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def _token_for(user) -> TokenOut:
    token = create_access_token(user.id, user.org_id, user.role, user.email)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/signup", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def signup(req: SignupRequest):
    existing = store.get_user_by_email(req.email)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    org = store.save_org(_org(req.org_name))
    user = store.save_user(
        _user(org.id, req.email, req.name, hash_password(req.password), role="admin")
    )
    log.info("org + admin created", extra={"org_id": org.id, "user_id": user.id})
    return _token_for(user)


@router.post("/signup/invite", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def signup_with_invite(req: InviteSignupRequest):
    invite = store.get_invite_by_code(req.code)
    if invite is None or invite.used_at is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or used invite code")
    if invite.expires_at < utcnow():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invite expired")

    existing = store.get_user_by_email(req.email)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    user = store.save_user(
        _user(invite.org_id, req.email, req.name, hash_password(req.password), role=invite.role)
    )
    invite.used_at = utcnow()
    store.save_invite(invite)
    return _token_for(user)


@router.post("/login", response_model=TokenOut)
def login(req: LoginRequest):
    user = store.get_user_by_email(req.email)
    if user is None or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    return _token_for(user)


@router.post("/firebase", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def firebase_login(req: FirebaseAuthRequest):
    """
    Exchange a Firebase ID token (email/password or Google sign-in) for a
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
    email = claims.get("email", "").lower()
    if not email:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Firebase account has no email")
    name = claims.get("name") or email.split("@")[0]

    user = store.get_user_by_email(email)
    if user is None:
        if req.invite_code:
            invite = store.get_invite_by_code(req.invite_code)
            if invite is None or invite.used_at is not None or invite.expires_at < utcnow():
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or used invite code")
            user = store.save_user(
                _user(invite.org_id, email, name, password_hash="!", role=invite.role)
            )
            invite.used_at = utcnow()
            store.save_invite(invite)
        else:
            org = store.save_org(_org(req.org_name or f"{email.split('@')[0]}'s Org"))
            user = store.save_user(
                _user(org.id, email, name, password_hash="!", role="admin")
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
