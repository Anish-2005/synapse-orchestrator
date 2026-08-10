"""Auth router: signup, invite signup, login, me."""
from __future__ import annotations

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import Principal, current_user, get_principal
from ..models import Invite, Organization, User
from ..schemas import InviteSignupRequest, LoginRequest, SignupRequest, TokenOut, UserOut
from ..security import create_access_token, hash_password, verify_password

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
    if invite.expires_at < datetime.now(timezone.utc):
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
    invite.used_at = datetime.now(timezone.utc)
    db.add(user)
    db.commit()
    return _token_for(user)


@router.post("/login", response_model=TokenOut)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.execute(select(User).where(User.email == req.email)).scalar_one_or_none()
    if user is None or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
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
            created_at=datetime.now(timezone.utc),
        )
    return UserOut.model_validate(user)
