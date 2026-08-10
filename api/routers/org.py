"""Org admin router: org settings, members, invites."""
from __future__ import annotations

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import Principal, require_admin
from ..models import Invite, Organization, User
from ..schemas import (
    InviteCreateRequest,
    InviteOut,
    MemberRoleUpdate,
    OrgDetailOut,
    OrgOut,
    OrgUpdateRequest,
    UserOut,
)
from ..security import random_invite_code
from ..timeutil import utcnow

log = logging.getLogger("synapse.org")
router = APIRouter(prefix="/api/v1/org", tags=["org"])


@router.get("", response_model=OrgDetailOut)
def get_org(principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    org = db.get(Organization, principal.org_id)
    if org is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    members = db.execute(select(User).where(User.org_id == org.id).order_by(User.created_at)).scalars().all()
    return OrgDetailOut(**OrgOut.model_validate(org).model_dump(), members=[UserOut.model_validate(u) for u in members])


@router.patch("", response_model=OrgOut)
def update_org(req: OrgUpdateRequest, principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    org = db.get(Organization, principal.org_id)
    if org is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    for field, value in req.model_dump(exclude_unset=True).items():
        setattr(org, field, value)
    db.commit()
    db.refresh(org)
    return OrgOut.model_validate(org)


@router.get("/members", response_model=list[UserOut])
def list_members(principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    return db.execute(select(User).where(User.org_id == principal.org_id)).scalars().all()


@router.patch("/members/{user_id}", response_model=UserOut)
def update_member_role(
    user_id: str,
    req: MemberRoleUpdate,
    principal: Principal = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if user is None or user.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")
    user.role = req.role
    db.commit()
    db.refresh(user)
    return user


@router.delete("/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_member(user_id: str, principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    if user_id == principal.user_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot remove yourself")
    user = db.get(User, user_id)
    if user is None or user.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")
    db.delete(user)
    db.commit()


@router.post("/invites", response_model=InviteOut, status_code=status.HTTP_201_CREATED)
def create_invite(req: InviteCreateRequest, principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    invite = Invite(
        org_id=principal.org_id,
        code=random_invite_code(),
        role=req.role,
        created_by=principal.user_id,
    )
    db.add(invite)
    db.commit()
    db.refresh(invite)
    log.info("invite created", extra={"org_id": principal.org_id, "invite_id": invite.id})
    return InviteOut.model_validate(invite)


@router.get("/invites", response_model=list[InviteOut])
def list_invites(principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    return db.execute(select(Invite).where(Invite.org_id == principal.org_id)).scalars().all()


@router.delete("/invites/{invite_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_invite(invite_id: str, principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    invite = db.get(Invite, invite_id)
    if invite is None or invite.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invite not found")
    invite.used_at = utcnow()
    db.commit()
