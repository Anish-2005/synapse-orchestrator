"""Iteration repository using SQLAlchemy.

Provides CRUD operations for Iteration entities.
"""
from __future__ import annotations

from typing import List, Optional

from sqlalchemy.orm import Session

from ..models import Iteration


def get_by_run_and_number(db: Session, run_id: str, number: int) -> Optional[Iteration]:
    return (
        db.query(Iteration)
        .filter(Iteration.run_id == run_id, Iteration.iteration_number == number)
        .first()
    )


def save(db: Session, iteration: Iteration) -> Iteration:
    db.add(iteration)
    db.commit()
    db.refresh(iteration)
    return iteration


def list_by_run(db: Session, run_id: str) -> List[Iteration]:
    return (
        db.query(Iteration)
        .filter(Iteration.run_id == run_id)
        .order_by(Iteration.iteration_number)
        .all()
    )
