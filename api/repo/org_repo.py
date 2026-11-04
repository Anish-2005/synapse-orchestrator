"""Organization repository using SQLAlchemy.

Provides basic CRUD operations mirroring the previous in‑memory Store API.
"""

from __future__ import annotations

from typing import List, Optional

from sqlalchemy.orm import Session

from ..models import Organization


def get_organization(db: Session, org_id: str) -> Optional[Organization]:
    return db.query(Organization).filter(Organization.id == org_id).first()


def save_organization(db: Session, org: Organization) -> Organization:
    db.add(org)
    db.commit()
    db.refresh(org)
    return org


def list_organizations(db: Session, offset: int = 0, limit: int = 100) -> List[Organization]:
    return db.query(Organization).order_by(Organization.created_at).offset(offset).limit(limit).all()
