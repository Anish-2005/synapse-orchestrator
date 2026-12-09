"""The FastAPI entry point for the root Next.js project on Vercel."""
from __future__ import annotations

import hmac
import re
from typing import Annotated

from pydantic import BaseModel, StringConstraints
from starlette.responses import JSONResponse
from starlette.types import Receive, Scope, Send

from synapse_api.main import create_app
from synapse_api.settings import get_settings

backend = create_app()


class RunJob(BaseModel):
    run_id: Annotated[str, StringConstraints(pattern=r"^[0-9a-f]{32}$")]


@backend.post("/internal/execute-run", status_code=204, include_in_schema=False)
def execute_run(job: RunJob) -> None:
    from synapse_api.workers.tasks import run_orchestration

    run_orchestration(job.run_id)


async def app(scope: Scope, receive: Receive, send: Send) -> None:
    if scope["type"] == "lifespan":
        await backend(scope, receive, send)
        return
    if scope["type"] == "websocket":
        await send({"type": "websocket.close", "code": 1008})
        return

    headers = dict(scope["headers"])
    path = headers.get(b"x-synapse-backend-path", b"")
    signature = headers.get(b"x-synapse-backend-signature", b"")
    signed_request = b"\n".join([
        b"synapse-backend-v1", scope["method"].encode("ascii"), path, scope["query_string"],
    ])
    expected = hmac.new(
        get_settings().jwt_secret.encode("utf-8"), signed_request, "sha256",
    ).hexdigest().encode("ascii")
    valid_path = path in {b"/health", b"/ready", b"/internal/execute-run"} or re.fullmatch(
        rb"/api/v1(?:/[a-zA-Z0-9_-]+)+", path,
    )
    if not valid_path or not hmac.compare_digest(signature, expected):
        await JSONResponse({"detail": "Not found"}, status_code=404)(scope, receive, send)
        return

    await backend({**scope, "path": path.decode("ascii"), "raw_path": path}, receive, send)
