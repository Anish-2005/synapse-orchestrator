"""API key repository using SQLAlchemy.

Provides CRUD operations for ApiKey entities.
"""
from __future__ import annotations

from typing import List, Optional

from sqlalchemy.orm import Session

from ..models import ApiKey
from ..timeutil import utcnow


def get_by_hash(db: Session, key_hash: str) -> Optional[ApiKey]:
    return db.query(ApiKey).filter(ApiKey.key_hash == key_hash).first()


def get_by_id(db: Session, key_id: str) -> Optional[ApiKey]:
    return db.query(ApiKey).filter(ApiKey.id == key_id).first()


def save(db: Session, api_key: ApiKey) -> ApiKey:
    db.add(api_key)
    db.commit()
    db.refresh(api_key)
    return api_key


def list_by_org(db: Session, org_id: str) -> List[ApiKey]:
    return (
        db.query(ApiKey)
        .filter(ApiKey.org_id == org_id)
        .order_by(ApiKey.created_at.desc())
        .all()
    )


def revoke(db: Session, api_key: ApiKey) -> ApiKey:
    api_key.revoked_at = utcnow()
    db.add(api_key)
    db.commit()
    db.refresh(api_key)
    return api_key
