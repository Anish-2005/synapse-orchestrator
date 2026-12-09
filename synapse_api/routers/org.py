"""Org admin router: org settings, members, invites."""
from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import Principal, require_admin
from ..models import Invite
from ..repo import invite_repo, org_repo, user_repo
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
from ..timeutil import utcnow, utcnow_plus

log = logging.getLogger("synapse.org")
router = APIRouter(prefix="/api/v1/org", tags=["org"])


@router.get("", response_model=OrgDetailOut)
def get_org(principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    org = org_repo.get_organization(db, principal.org_id)
    if org is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    members = user_repo.list_users(db, org.id)
    return OrgDetailOut(**OrgOut.model_validate(org).model_dump(), members=[UserOut.model_validate(u) for u in members])


@router.patch("", response_model=OrgOut)
def update_org(req: OrgUpdateRequest, principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    org = org_repo.get_organization(db, principal.org_id)
    if org is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    for field, value in req.model_dump(exclude_unset=True).items():
        setattr(org, field, value)
    org_repo.save_organization(db, org)
    return OrgOut.model_validate(org)


@router.get("/members", response_model=list[UserOut])
def list_members(principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    return [UserOut.model_validate(u) for u in user_repo.list_users(db, principal.org_id)]


@router.patch("/members/{user_id}", response_model=UserOut)
def update_member_role(
    user_id: str,
    req: MemberRoleUpdate,
    principal: Principal = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = user_repo.get_user(db, user_id)
    if user is None or user.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")
    user.role = req.role
    user_repo.save_user(db, user)
    return UserOut.model_validate(user)


@router.delete("/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_member(user_id: str, principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    if user_id == principal.user_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot remove yourself")
    user = user_repo.get_user(db, user_id)
    if user is None or user.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")
    db.delete(user)
    db.commit()


@router.post("/invites", response_model=InviteOut, status_code=status.HTTP_201_CREATED)
def create_invite(req: InviteCreateRequest, principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    invite = invite_repo.save(
        db,
        Invite(
            org_id=principal.org_id,
            code=random_invite_code(),
            role=req.role,
            created_by=principal.user_id,
            expires_at=utcnow_plus(days=7),
        ),
    )
    log.info("invite created", extra={"org_id": principal.org_id, "invite_id": invite.id})
    return InviteOut.model_validate(invite)


@router.get("/invites", response_model=list[InviteOut])
def list_invites(principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    return [InviteOut.model_validate(inv) for inv in invite_repo.list_by_org(db, principal.org_id)]


@router.delete("/invites/{invite_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_invite(invite_id: str, principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    invite = invite_repo.get_by_id(db, invite_id)
    if invite is None or invite.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invite not found")
    invite.used_at = utcnow()
    invite_repo.save(db, invite)
