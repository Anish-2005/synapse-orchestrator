"""Org admin router: org settings, members, invites."""
from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException, status

from ..cache import _invite, store
from ..deps import Principal, require_admin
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
def get_org(principal: Principal = Depends(require_admin)):
    org = store.get_org(principal.org_id)
    if org is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    members = store.list_users(org.id)
    return OrgDetailOut(**OrgOut.model_validate(org).model_dump(), members=[UserOut.model_validate(u) for u in members])


@router.patch("", response_model=OrgOut)
def update_org(req: OrgUpdateRequest, principal: Principal = Depends(require_admin)):
    org = store.get_org(principal.org_id)
    if org is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    for field, value in req.model_dump(exclude_unset=True).items():
        setattr(org, field, value)
    store.save_org(org)
    return OrgOut.model_validate(org)


@router.get("/members", response_model=list[UserOut])
def list_members(principal: Principal = Depends(require_admin)):
    return [UserOut.model_validate(u) for u in store.list_users(principal.org_id)]


@router.patch("/members/{user_id}", response_model=UserOut)
def update_member_role(
    user_id: str,
    req: MemberRoleUpdate,
    principal: Principal = Depends(require_admin),
):
    user = store.get_user(user_id)
    if user is None or user.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")
    user.role = req.role
    store.save_user(user)
    return user


@router.delete("/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_member(user_id: str, principal: Principal = Depends(require_admin)):
    if user_id == principal.user_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot remove yourself")
    user = store.get_user(user_id)
    if user is None or user.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Member not found")
    store.delete_user(user_id)


@router.post("/invites", response_model=InviteOut, status_code=status.HTTP_201_CREATED)
def create_invite(req: InviteCreateRequest, principal: Principal = Depends(require_admin)):
    invite = store.save_invite(
        _invite(principal.org_id, random_invite_code(), req.role, principal.user_id)
    )
    log.info("invite created", extra={"org_id": principal.org_id, "invite_id": invite.id})
    return InviteOut.model_validate(invite)


@router.get("/invites", response_model=list[InviteOut])
def list_invites(principal: Principal = Depends(require_admin)):
    return [InviteOut.model_validate(inv) for inv in store.list_invites(principal.org_id)]


@router.delete("/invites/{invite_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_invite(invite_id: str, principal: Principal = Depends(require_admin)):
    invite = store.get_invite_by_id(invite_id)
    if invite is None or invite.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invite not found")
    invite.used_at = utcnow()
    store.save_invite(invite)
