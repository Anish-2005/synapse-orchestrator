"""In-memory data store replacing the database.

All state lives in this process: organizations, users, API keys, runs,
iterations, events and invites. Data is lost on restart by design — the DB was
removed "for now" in favor of a local cache. Firebase is used for login only;
everything else reads/writes this store.

The dataclasses mirror the API schemas so `XxxOut.model_validate(row)` keeps
working unchanged (Pydantic's `from_attributes`).
"""
from __future__ import annotations

import itertools
import threading
import uuid
from dataclasses import dataclass
from datetime import datetime
from typing import Optional

from .timeutil import utcnow, utcnow_plus


def _uuid() -> str:
    return uuid.uuid4().hex


@dataclass
class Organization:
    id: str
    name: str
    rate_limit_per_min: int = 60
    max_concurrent_runs: int = 5
    created_at: datetime = None  # type: ignore


@dataclass
class User:
    id: str
    org_id: str
    email: str
    name: str
    password_hash: str
    role: str = "member"
    created_at: datetime = None  # type: ignore


@dataclass
class ApiKey:
    id: str
    org_id: str
    name: str
    key_hash: str
    prefix: str
    role: str = "member"
    created_at: datetime = None  # type: ignore
    last_used_at: Optional[datetime] = None
    revoked_at: Optional[datetime] = None


@dataclass
class Run:
    id: str
    org_id: str
    user_id: Optional[str]
    task: str
    status: str = "queued"
    max_iterations: int = 3
    current_iteration: int = 0
    iterations_completed: int = 0
    passed: Optional[bool] = None
    final_report: Optional[str] = None
    trace_json: Optional[dict] = None
    model: Optional[str] = None
    total_tokens: int = 0
    tokens_in: int = 0
    tokens_out: int = 0
    total_cost: float = 0.0
    error: Optional[str] = None
    created_at: datetime = None  # type: ignore
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None


@dataclass
class Iteration:
    id: str
    run_id: str
    iteration_number: int
    plan_json: Optional[dict] = None
    report: Optional[str] = None
    verdict_json: Optional[dict] = None
    trace_json: Optional[dict] = None
    accepted: Optional[bool] = None
    created_at: datetime = None  # type: ignore


@dataclass
class Event:
    id: int
    run_id: str
    type: str
    payload_json: dict
    created_at: datetime = None  # type: ignore


@dataclass
class Invite:
    id: str
    org_id: str
    code: str
    role: str = "member"
    created_by: Optional[str] = None
    expires_at: datetime = None  # type: ignore
    used_at: Optional[datetime] = None
    created_at: datetime = None  # type: ignore


class Store:
    """Thread-safe dict-backed store. Every mutation takes a single lock."""

    MAX_EVENTS_PER_RUN = 5000

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._clear()

    def _clear(self) -> None:
        self._users_by_id: dict[str, User] = {}
        self._users_by_email: dict[str, User] = {}
        self._orgs: dict[str, Organization] = {}
        self._api_keys: dict[str, ApiKey] = {}
        self._api_keys_by_hash: dict[str, ApiKey] = {}
        self._runs: dict[str, Run] = {}
        self._iterations: dict[str, Iteration] = {}
        self._events: dict[int, Event] = {}
        self._events_by_run: dict[str, list[int]] = {}
        self._invites: dict[str, Invite] = {}
        self._event_seq = itertools.count(1)

    def reset(self) -> None:
        with self._lock:
            self._clear()

    # --- organizations ------------------------------------------------------
    def save_org(self, org: Organization) -> Organization:
        with self._lock:
            self._orgs[org.id] = org
            return org

    def get_org(self, org_id: str) -> Optional[Organization]:
        with self._lock:
            return self._orgs.get(org_id)

    # --- users ----------------------------------------------------------------
    def save_user(self, user: User) -> User:
        with self._lock:
            self._users_by_id[user.id] = user
            self._users_by_email[user.email.lower()] = user
            return user

    def get_user(self, user_id: str) -> Optional[User]:
        with self._lock:
            return self._users_by_id.get(user_id)

    def get_user_by_email(self, email: str) -> Optional[User]:
        with self._lock:
            return self._users_by_email.get(email.lower())

    def list_users(self, org_id: str) -> list[User]:
        with self._lock:
            return sorted(
                (u for u in self._users_by_id.values() if u.org_id == org_id),
                key=lambda u: u.created_at,
            )

    def delete_user(self, user_id: str) -> None:
        with self._lock:
            user = self._users_by_id.pop(user_id, None)
            if user is not None:
                self._users_by_email.pop(user.email.lower(), None)

    # --- api keys -------------------------------------------------------------
    def save_api_key(self, key: ApiKey) -> ApiKey:
        with self._lock:
            self._api_keys[key.id] = key
            self._api_keys_by_hash[key.key_hash] = key
            return key

    def get_api_key_by_hash(self, key_hash: str) -> Optional[ApiKey]:
        with self._lock:
            return self._api_keys_by_hash.get(key_hash)

    def get_api_key_by_id(self, key_id: str) -> Optional[ApiKey]:
        with self._lock:
            return self._api_keys.get(key_id)

    def list_api_keys(self, org_id: str) -> list[ApiKey]:
        with self._lock:
            return sorted(
                (k for k in self._api_keys.values() if k.org_id == org_id),
                key=lambda k: k.created_at,
                reverse=True,
            )

    # --- runs ---------------------------------------------------------------
    def save_run(self, run: Run) -> Run:
        with self._lock:
            self._runs[run.id] = run
            return run

    def get_run(self, run_id: str) -> Optional[Run]:
        with self._lock:
            return self._runs.get(run_id)

    def list_runs(
        self, org_id: str, status: Optional[str] = None, offset: int = 0, limit: int = 20
    ) -> tuple[int, list[Run]]:
        with self._lock:
            rows = [r for r in self._runs.values() if r.org_id == org_id]
            if status:
                rows = [r for r in rows if r.status == status]
            rows.sort(key=lambda r: r.created_at, reverse=True)
            return len(rows), rows[offset : offset + limit]

    def list_all_runs(
        self, org_id: str, since: Optional[datetime] = None
    ) -> list[Run]:
        with self._lock:
            rows = [r for r in self._runs.values() if r.org_id == org_id]
            if since:
                rows = [r for r in rows if r.created_at >= since]
            rows.sort(key=lambda r: r.created_at, reverse=True)
            return rows

    def count_runs(self, org_id: str, statuses: tuple[str, ...]) -> int:
        with self._lock:
            return sum(1 for r in self._runs.values() if r.org_id == org_id and r.status in statuses)

    # --- iterations -----------------------------------------------------------
    def save_iteration(self, iteration: Iteration) -> Iteration:
        with self._lock:
            self._iterations[iteration.id] = iteration
            return iteration

    def get_iteration(self, run_id: str, number: int) -> Optional[Iteration]:
        with self._lock:
            for it in self._iterations.values():
                if it.run_id == run_id and it.iteration_number == number:
                    return it
            return None

    def list_iterations(self, run_id: str) -> list[Iteration]:
        with self._lock:
            return sorted(
                (it for it in self._iterations.values() if it.run_id == run_id),
                key=lambda it: it.iteration_number,
            )

    # --- events ----------------------------------------------------------------
    def add_event(self, run_id: str, etype: str, payload: dict) -> Event:
        with self._lock:
            eid = next(self._event_seq)
            event = Event(id=eid, run_id=run_id, type=etype, payload_json=payload, created_at=utcnow())
            self._events[eid] = event
            ids = self._events_by_run.setdefault(run_id, [])
            ids.append(eid)
            overflow = len(ids) - self.MAX_EVENTS_PER_RUN
            if overflow > 0:
                for old in ids[:overflow]:
                    self._events.pop(old, None)
                del ids[:overflow]
            return event

    def get_events_after(self, run_id: str, after_id: int, limit: int = 200) -> list[Event]:
        with self._lock:
            ids = self._events_by_run.get(run_id, [])
            return [self._events[i] for i in ids if i > after_id][:limit]

    def count_events(self, run_id: str) -> int:
        with self._lock:
            return len(self._events_by_run.get(run_id, []))

    # --- invites -----------------------------------------------------------------
    def save_invite(self, invite: Invite) -> Invite:
        with self._lock:
            self._invites[invite.id] = invite
            return invite

    def get_invite_by_id(self, invite_id: str) -> Optional[Invite]:
        with self._lock:
            return self._invites.get(invite_id)

    def get_invite_by_code(self, code: str) -> Optional[Invite]:
        with self._lock:
            for invite in self._invites.values():
                if invite.code == code:
                    return invite
            return None

    def list_invites(self, org_id: str) -> list[Invite]:
        with self._lock:
            return [inv for inv in self._invites.values() if inv.org_id == org_id]


def _org(name: str) -> Organization:
    return Organization(id=_uuid(), name=name, created_at=utcnow())


def _user(org_id: str, email: str, name: str, password_hash: str, role: str = "member") -> User:
    return User(id=_uuid(), org_id=org_id, email=email, name=name, password_hash=password_hash, role=role, created_at=utcnow())


def _run(org_id: str, user_id: Optional[str], task: str, max_iterations: int) -> Run:
    return Run(
        id=_uuid(),
        org_id=org_id,
        user_id=user_id,
        task=task,
        max_iterations=max_iterations,
        created_at=utcnow(),
    )


def _iteration(run_id: str, number: int) -> Iteration:
    return Iteration(id=_uuid(), run_id=run_id, iteration_number=number, created_at=utcnow())


def _api_key(org_id: str, name: str, key_hash: str, prefix: str) -> ApiKey:
    return ApiKey(id=_uuid(), org_id=org_id, name=name, key_hash=key_hash, prefix=prefix, created_at=utcnow())


def _invite(org_id: str, code: str, role: str, created_by: Optional[str]) -> Invite:
    return Invite(
        id=_uuid(),
        org_id=org_id,
        code=code,
        role=role,
        created_by=created_by,
        expires_at=utcnow_plus(days=7),
        created_at=utcnow(),
    )


store = Store()
