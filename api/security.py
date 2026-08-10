"""Password hashing, JWT issuance/validation, and API key generation.

Passwords: PBKDF2-SHA256 via stdlib (bcrypt 4+/5 broke passlib, and this keeps
the dependency surface small). API keys are stored hashed (SHA-256) at rest and
shown in plaintext exactly once at creation.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

import jwt

from .settings import get_settings

_PBKDF2_ITERATIONS = 260_000
API_KEY_PREFIX = "syn_live_"


# --- passwords --------------------------------------------------------------
def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, _PBKDF2_ITERATIONS)
    return "$".join(
        [
            "pbkdf2_sha256",
            str(_PBKDF2_ITERATIONS),
            base64.b64encode(salt).decode(),
            base64.b64encode(digest).decode(),
        ]
    )


def verify_password(password: str, stored: str) -> bool:
    try:
        _, iterations_s, salt_b64, hash_b64 = stored.split("$")
        salt = base64.b64decode(salt_b64)
        expected = base64.b64decode(hash_b64)
        digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, int(iterations_s))
        return hmac.compare_digest(digest, expected)
    except (ValueError, TypeError):
        return False


# --- JWT --------------------------------------------------------------------
def create_access_token(user_id: str, org_id: str, role: str, email: str) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "org_id": org_id,
        "role": role,
        "email": email,
        "iat": now,
        "exp": now + timedelta(minutes=settings.access_token_expire_minutes),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    settings = get_settings()
    try:
        return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    except jwt.PyJWTError:
        return None


# --- API keys ---------------------------------------------------------------
def generate_api_key() -> str:
    return API_KEY_PREFIX + secrets.token_urlsafe(40)


def hash_api_key(key: str) -> str:
    return hashlib.sha256(key.encode()).hexdigest()


def api_key_prefix(key: str) -> str:
    # keep only the first 12 chars for display, e.g. syn_live_Ab12Cd34...
    return key[: len(API_KEY_PREFIX) + 8]


def verify_api_key(key: str, stored_hash: str) -> bool:
    return hmac.compare_digest(hash_api_key(key), stored_hash)


# --- misc --------------------------------------------------------------------
def random_invite_code() -> str:
    return secrets.token_urlsafe(12).replace("-", "").replace("_", "")
