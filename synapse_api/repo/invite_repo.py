"""Invite repository using SQLAlchemy.

Provides CRUD operations for Invite entities.
"""
from __future__ import annotations

from typing import List, Optional

from sqlalchemy.orm import Session

from ..models import Invite


def get_by_id(db: Session, invite_id: str) -> Optional[Invite]:
    return db.query(Invite).filter(Invite.id == invite_id).first()


def get_by_code(db: Session, code: str) -> Optional[Invite]:
    return db.query(Invite).filter(Invite.code == code).first()


def save(db: Session, invite: Invite) -> Invite:
    db.add(invite)
    db.commit()
    db.refresh(invite)
    return invite


def list_by_org(db: Session, org_id: str) -> List[Invite]:
    return (
        db.query(Invite)
        .filter(Invite.org_id == org_id)
        .order_by(Invite.created_at.desc())
        .all()
    )
