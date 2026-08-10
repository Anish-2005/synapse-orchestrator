"""
Firebase ID-token verification without the admin SDK / service account.

Firebase mints signed JWTs for signed-in users; their public keys are served
from Google's metadata endpoint keyed by the token's `kid` header. We verify
signature (RS256), audience (project id) and issuer, then treat the email as
the canonical user identity. Public keys are cached per the endpoint's
Cache-Control max-age.
"""
from __future__ import annotations

import logging
import time
from typing import Any, Dict, Optional

import httpx
import jwt
from cryptography import x509
from cryptography.hazmat.primitives import serialization

log = logging.getLogger("synapse.firebase")

CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com"
DEFAULT_CACHE_MAX_AGE = 3600

_certs: Dict[str, Any] = {"fetched_at": 0.0, "certs": {}}


def _fetch_certs() -> Dict[str, str]:
    now = time.time()
    if now - _certs["fetched_at"] < DEFAULT_CACHE_MAX_AGE:
        return _certs["certs"]

    resp = httpx.get(CERTS_URL, timeout=10)
    resp.raise_for_status()
    certs: Dict[str, str] = resp.json()

    max_age = DEFAULT_CACHE_MAX_AGE
    for part in resp.headers.get("Cache-Control", "").split(","):
        part = part.strip()
        if part.startswith("max-age="):
            try:
                max_age = int(part.split("=", 1)[1])
            except ValueError:
                pass

    _certs["certs"] = certs
    _certs["fetched_at"] = now
    return certs


def _cert_to_public_key_pem(cert: str) -> str:
    cert_obj = x509.load_pem_x509_certificate(cert.encode("utf-8"))
    return cert_obj.public_key().public_bytes(
        serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo
    ).decode("utf-8")


def verify_id_token(id_token: str, project_id: str) -> Optional[Dict[str, Any]]:
    """
    Verify a Firebase ID token and return its claims (or None).

    Requires the project id (the same value shown in the Firebase console /
    web config), so it can check audience + issuer.
    """
    try:
        header = jwt.get_unverified_header(id_token)
        kid = header.get("kid")
        if not kid:
            return None

        certs = _fetch_certs()
        cert = certs.get(kid)
        if not cert:
            log.warning("firebase cert not found for kid", extra={"kid": kid})
            return None

        claims = jwt.decode(
            id_token,
            key=_cert_to_public_key_pem(cert),
            algorithms=["RS256"],
            audience=project_id,
            issuer=f"https://securetoken.google.com/{project_id}",
            options={"verify_aud": True, "verify_iss": True, "verify_exp": True},
        )
        if not claims.get("uid"):
            return None
        return claims
    except jwt.PyJWTError as exc:
        log.warning("firebase token verification failed", extra={"error": str(exc)})
        return None
    except Exception as exc:  # noqa: BLE001
        log.warning("firebase verification error", extra={"error": str(exc)})
        return None
