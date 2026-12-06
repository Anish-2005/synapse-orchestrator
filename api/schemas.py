"""API request/response schemas."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, EmailStr, Field

from .settings import get_settings


# --- auth --------------------------------------------------------------------
class SignupRequest(BaseModel):
    email: EmailStr
    name: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    org_name: str = Field(default="My Org", min_length=1, max_length=120)


class InviteSignupRequest(BaseModel):
    code: str = Field(min_length=4, max_length=64)
    email: EmailStr
    name: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class FirebaseAuthRequest(BaseModel):
    id_token: str = Field(min_length=20)
    org_name: Optional[str] = Field(default=None, max_length=120)
    invite_code: Optional[str] = Field(default=None, max_length=64)


class UserOut(BaseModel):
    id: str
    email: str
    name: str
    role: str
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenOut(BaseModel):
    access_token: str
    expires_in: int
    token_type: str = "bearer"
    user: UserOut


# --- runs --------------------------------------------------------------------
class RunCreateRequest(BaseModel):
    task: str = Field(min_length=5, max_length=20_000)
    max_iterations: int = Field(default=3, ge=1, le=10)


class RunOut(BaseModel):
    id: str
    task: str
    status: str
    max_iterations: int
    current_iteration: int
    iterations_completed: int
    passed: Optional[bool]
    final_report: Optional[str]
    model: Optional[str]
    total_tokens: int
    tokens_in: int
    tokens_out: int
    total_cost: float
    error: Optional[str]
    created_at: datetime
    started_at: Optional[datetime]
    finished_at: Optional[datetime]
    trace_json: Optional[Dict[str, Any]]

    model_config = {"from_attributes": True}


class RunCreatedOut(BaseModel):
    run_id: str
    status: str


class RunListOut(BaseModel):
    runs: List[RunOut]
    total: int
    page: int
    page_size: int


class IterationOut(BaseModel):
    iteration_number: int
    plan: Optional[Dict[str, Any]] = None
    report: Optional[str] = None
    verdict: Optional[Dict[str, Any]] = None
    trace: Optional[Any] = None
    accepted: Optional[bool] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class RunDetailOut(RunOut):
    iterations: List[IterationOut]
    events_count: int


class EventOut(BaseModel):
    id: int
    run_id: str
    type: str
    ts: float
    payload: Dict[str, Any]

    model_config = {"from_attributes": True}


class RunUpdatesOut(BaseModel):
    status: str
    events: list[EventOut]


# --- org / members ------------------------------------------------------------
class OrgOut(BaseModel):
    id: str
    name: str
    rate_limit_per_min: int
    max_concurrent_runs: int
    created_at: datetime

    model_config = {"from_attributes": True}


class OrgUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    rate_limit_per_min: Optional[int] = Field(default=None, ge=1, le=10000)
    max_concurrent_runs: Optional[int] = Field(default=None, ge=1, le=100)


class MemberRoleUpdate(BaseModel):
    role: str = Field(pattern="^(admin|member)$")


class InviteCreateRequest(BaseModel):
    role: str = Field(default="member", pattern="^(admin|member)$")


class InviteOut(BaseModel):
    id: str
    code: str
    role: str
    created_at: datetime
    expires_at: datetime
    used_at: Optional[datetime]

    model_config = {"from_attributes": True}


class OrgDetailOut(OrgOut):
    members: List[UserOut]


# --- api keys -----------------------------------------------------------------
class ApiKeyCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=120)


class ApiKeyCreatedOut(BaseModel):
    id: str
    name: str
    prefix: str
    key: str  # plaintext, shown exactly once


class ApiKeyOut(BaseModel):
    id: str
    name: str
    prefix: str
    role: str
    created_at: datetime
    last_used_at: Optional[datetime]
    revoked_at: Optional[datetime]

    model_config = {"from_attributes": True}


# --- usage --------------------------------------------------------------------
class UsageSummaryOut(BaseModel):
    days: int
    total_runs: int
    total_tokens: int
    tokens_in: int
    tokens_out: int
    total_cost: float
    runs_passed: int
    per_day: List[Dict[str, Any]]
    per_model: List[Dict[str, Any]]
    per_status: List[Dict[str, Any]]
