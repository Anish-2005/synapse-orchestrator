"""User repository using SQLAlchemy.

Provides CRUD operations for User entities.
"""

from __future__ import annotations

from typing import List, Optional

from sqlalchemy.orm import Session

from ..models import User


def get_user(db: Session, user_id: str) -> Optional[User]:
    return db.query(User).filter(User.id == user_id).first()


def get_user_by_email(db: Session, email: str) -> Optional[User]:
    return db.query(User).filter(User.email == email).first()


def save_user(db: Session, user: User) -> User:
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def list_users(db: Session, org_id: str, offset: int = 0, limit: int = 100) -> List[User]:
    return (
        db.query(User)
        .filter(User.org_id == org_id)
        .order_by(User.created_at)
        .offset(offset)
        .limit(limit)
        .all()
    )
