"""Run repository using SQLAlchemy.

Provides CRUD operations for Run entities.
"""
from __future__ import annotations

from datetime import datetime
from typing import List, Optional, Tuple

from sqlalchemy import or_
from sqlalchemy.orm import Session

from ..models import Run


def get(db: Session, run_id: str) -> Optional[Run]:
    return db.query(Run).filter(Run.id == run_id).first()


def save(db: Session, run: Run) -> Run:
    db.add(run)
    db.commit()
    db.refresh(run)
    return run


def transition(db: Session, run_id: str, from_statuses: tuple[str, ...], status: str, **values) -> bool:
    updated = (
        db.query(Run)
        .filter(Run.id == run_id, Run.status.in_(from_statuses))
        .update({**values, "status": status}, synchronize_session="fetch")
    )
    db.commit()
    return updated == 1


def list_by_org(
    db: Session,
    org_id: str,
    status: Optional[str] = None,
    search: Optional[str] = None,
    offset: int = 0,
    limit: int = 20,
) -> Tuple[int, List[Run]]:
    query = db.query(Run).filter(Run.org_id == org_id)
    if status:
        query = query.filter(Run.status == status)
    if search and search.strip():
        term = search.strip()
        query = query.filter(or_(
            Run.task.icontains(term, autoescape=True),
            Run.model.icontains(term, autoescape=True),
            Run.id.icontains(term, autoescape=True),
        ))
    total = query.count()
    rows = query.order_by(Run.created_at.desc(), Run.id.desc()).offset(offset).limit(limit).all()
    return total, rows


def list_all_since(
    db: Session, org_id: str, since: Optional[datetime] = None
) -> List[Run]:
    query = db.query(Run).filter(Run.org_id == org_id)
    if since:
        query = query.filter(Run.created_at >= since)
    return query.order_by(Run.created_at.desc()).all()


def count_active_by_org(db: Session, org_id: str, statuses: Tuple[str, ...]) -> int:
    return (
        db.query(Run)
        .filter(Run.org_id == org_id, Run.status.in_(statuses))
        .count()
    )
