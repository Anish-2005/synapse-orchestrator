"""API key management (admin). Keys are hashed at rest; plaintext shown once."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from ..cache import _api_key, store
from ..deps import Principal, require_admin
from ..schemas import ApiKeyCreateRequest, ApiKeyCreatedOut, ApiKeyOut
from ..security import api_key_prefix, generate_api_key, hash_api_key
from ..timeutil import utcnow

router = APIRouter(prefix="/api/v1/api-keys", tags=["api-keys"])


@router.get("", response_model=list[ApiKeyOut])
def list_api_keys(principal: Principal = Depends(require_admin)):
    return [ApiKeyOut.model_validate(r) for r in store.list_api_keys(principal.org_id)]


@router.post("", response_model=ApiKeyCreatedOut, status_code=status.HTTP_201_CREATED)
def create_api_key(
    req: ApiKeyCreateRequest,
    principal: Principal = Depends(require_admin),
):
    key = generate_api_key()
    row = store.save_api_key(
        _api_key(principal.org_id, req.name, hash_api_key(key), api_key_prefix(key))
    )
    return ApiKeyCreatedOut(
        id=row.id, name=row.name, prefix=row.prefix, key=key  # plaintext, only ever returned once
    )


@router.delete("/{key_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_api_key(key_id: str, principal: Principal = Depends(require_admin)):
    row = store.get_api_key_by_id(key_id)
    if row is None or row.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="API key not found")
    row.revoked_at = utcnow()
    store.save_api_key(row)
