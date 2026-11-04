"""Event repository using SQLAlchemy.

Provides CRUD operations for Event entities.
"""
from __future__ import annotations

from typing import List

from sqlalchemy.orm import Session

from ..models import Event


def add_event(db: Session, run_id: str, etype: str, payload: dict) -> Event:
    event = Event(run_id=run_id, type=etype, payload_json=payload)
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def get_events_after(
    db: Session, run_id: str, after_id: int, limit: int = 200
) -> List[Event]:
    return (
        db.query(Event)
        .filter(Event.run_id == run_id, Event.id > after_id)
        .order_by(Event.id)
        .limit(limit)
        .all()
    )


def count_events(db: Session, run_id: str) -> int:
    return db.query(Event).filter(Event.run_id == run_id).count()
