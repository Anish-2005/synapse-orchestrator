"""API key management (admin). Keys are hashed at rest; plaintext shown once."""
from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import Principal, require_admin
from ..models import ApiKey
from ..schemas import ApiKeyCreateRequest, ApiKeyCreatedOut, ApiKeyOut
from ..security import api_key_prefix, generate_api_key, hash_api_key
from ..timeutil import utcnow

router = APIRouter(prefix="/api/v1/api-keys", tags=["api-keys"])


@router.get("", response_model=list[ApiKeyOut])
def list_api_keys(principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.execute(
        select(ApiKey).where(ApiKey.org_id == principal.org_id).order_by(ApiKey.created_at.desc())
    ).scalars().all()
    return [ApiKeyOut.model_validate(r) for r in rows]


@router.post("", response_model=ApiKeyCreatedOut, status_code=status.HTTP_201_CREATED)
def create_api_key(
    req: ApiKeyCreateRequest,
    principal: Principal = Depends(require_admin),
    db: Session = Depends(get_db),
):
    key = generate_api_key()
    row = ApiKey(
        org_id=principal.org_id,
        name=req.name,
        key_hash=hash_api_key(key),
        prefix=api_key_prefix(key),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return ApiKeyCreatedOut(
        id=row.id, name=row.name, prefix=row.prefix, key=key  # plaintext, only ever returned once
    )


@router.delete("/{key_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_api_key(key_id: str, principal: Principal = Depends(require_admin), db: Session = Depends(get_db)):
    row = db.get(ApiKey, key_id)
    if row is None or row.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="API key not found")
    row.revoked_at = utcnow()
    db.commit()