"""
Full-stack API tests: auth, runs, events, streaming (WebSocket), org scoping,
API keys, cancellation. Runs completely offline:
  - mock LLM mode (no GROQ_API_KEY)
  - SQLite in-memory database (no Postgres)
  - inline job dispatch (no Redis / Celery)
"""
import json
import os
import sys
import time

os.environ["GROQ_API_KEY"] = ""
os.environ["REDIS_URL"] = ""
os.environ["JOB_DISPATCH"] = "inline"
os.environ["JWT_SECRET"] = "test-secret"
os.environ["FRONTEND_URL"] = "http://localhost:5173"
os.environ["FIREBASE_PROJECT_ID"] = ""
os.environ["DATABASE_URL"] = "sqlite://"  # pure in-memory SQLite

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from synapse_api.database import Base, get_db, init_db, reset_engine, reset_sessionmaker
from synapse_api.main import app
from synapse_api.settings import get_settings, reset_settings


@pytest.fixture()
def client(tmp_path):
    """Each test gets a fresh SQLite database with WAL mode."""
    db_file = tmp_path / "test.db"
    db_url = f"sqlite:///{db_file.as_posix()}"
    os.environ["DATABASE_URL"] = db_url

    reset_settings()
    reset_engine()
    reset_sessionmaker()

    # Create tables
    init_db()

    def override_get_db():
        import synapse_api.database as _db_mod
        db = _db_mod.SessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as c:
        yield c

    # Teardown
    app.dependency_overrides.clear()
    reset_engine()
    reset_sessionmaker()
    reset_settings()


def _wait_terminal(client, run_id, headers, timeout=15.0):
    deadline = time.time() + timeout
    while time.time() < deadline:
        detail = client.get(f"/api/v1/runs/{run_id}", headers=headers).json()
        if detail["status"] in ("completed", "failed", "cancelled"):
            return detail
        time.sleep(0.1)
    raise AssertionError(f"run {run_id} did not reach a terminal state in {timeout}s")


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_dispatch_failure_releases_the_run_slot(client, monkeypatch):
    from synapse_api.routers import runs

    signup = client.post("/api/v1/auth/signup", json={
        "email": "dispatch@example.com", "name": "Dispatch", "password": "long-test-password",
    })
    headers = _auth_headers(signup.json()["access_token"])

    def unavailable(_run_id):
        raise ConnectionError("Test queue is offline")

    monkeypatch.setattr(runs, "dispatch_run", unavailable)
    response = client.post("/api/v1/runs", headers=headers, json={"task": "Check queue failure recovery"})
    assert response.status_code == 503
    history = client.get("/api/v1/runs", headers=headers).json()["runs"]
    assert len(history) == 1 and history[0]["status"] == "failed" and history[0]["finished_at"]


def test_health():
    with TestClient(app) as c:
        assert c.get("/health").json()["status"] == "ok"
        ready = c.get("/ready")
        assert ready.status_code == 200
        assert ready.json()["checks"]["db"] == "ok"


def test_signup_login_me(client):
    r = client.post("/api/v1/auth/signup", json={
        "email": "admin@acme.io", "name": "Ada", "password": "supersecret123", "org_name": "Acme"
    })
    assert r.status_code == 201, r.text
    token = r.json()["access_token"]
    assert token

    me = client.get("/api/v1/auth/me", headers=_auth_headers(token))
    assert me.json()["email"] == "admin@acme.io"
    assert me.json()["role"] == "admin"

    login = client.post("/api/v1/auth/login", json={"email": "admin@acme.io", "password": "supersecret123"})
    assert login.status_code == 200

    bad = client.post("/api/v1/auth/login", json={"email": "admin@acme.io", "password": "wrongpassword"})
    assert bad.status_code == 401

    noauth = client.get("/api/v1/auth/me")
    assert noauth.status_code == 401


def test_run_lifecycle_emits_events_and_persists(client):
    token = client.post("/api/v1/auth/signup", json={
        "email": "ada@run.io", "name": "Ada", "password": "supersecret123", "org_name": "RunCo"
    }).json()["access_token"]
    h = _auth_headers(token)

    r = client.post("/api/v1/runs", json={"task": "Should we expand into the EU market?", "max_iterations": 3}, headers=h)
    assert r.status_code == 201, r.text
    run_id = r.json()["run_id"]

    # wait for completion (mock run is fast)
    detail = None
    for _ in range(100):
        detail = client.get(f"/api/v1/runs/{run_id}", headers=h).json()
        if detail["status"] in ("completed", "failed", "cancelled"):
            break
        time.sleep(0.1)
    assert detail["status"] == "completed", detail
    assert detail["passed"] is True
    assert detail["iterations_completed"] == 2  # reject then accept
    assert len(detail["iterations"]) == 2
    assert detail["iterations"][0]["plan"]["agents"]

    # full event stream persisted for replay
    events = client.get(f"/api/v1/runs/{run_id}/events", headers=h).json()
    types = [e["type"] for e in events]
    assert "run.started" in types
    assert "plan.generated" in types
    assert "agent.started" in types
    assert "agent.finished" in types
    assert "synthesis.completed" in types
    assert "critic.verdict" in types
    assert "iteration.completed" in types
    assert "run.rearchitecting" in types
    assert "run.completed" in types

    updates = client.get(f"/api/v1/runs/{run_id}/updates", params={"after_id": events[-2]["id"]}, headers=h)
    assert updates.status_code == 200
    assert updates.json()["status"] == "completed"
    assert updates.json()["events"][0]["id"] == events[-1]["id"]

    # run list
    lst = client.get("/api/v1/runs", headers=h).json()
    assert lst["total"] == 1
    assert lst["runs"][0]["id"] == run_id


def test_websocket_stream_delivers_live_events(client):
    token = client.post("/api/v1/auth/signup", json={
        "email": "ws@live.io", "name": "WS", "password": "supersecret123", "org_name": "LiveCo"
    }).json()["access_token"]
    h = _auth_headers(token)

    r = client.post("/api/v1/runs", json={"task": "Should we expand into the EU market?", "max_iterations": 3}, headers=h)
    run_id = r.json()["run_id"]
    stream = f"/api/v1/runs/{run_id}/stream"
    cookie_headers = {"cookie": f"synapse_token={token}"}

    with pytest.raises(WebSocketDisconnect):
        with client.websocket_connect(stream, headers={**cookie_headers, "origin": "https://other.example"}):
            pass

    received = []
    with client.websocket_connect(stream, headers={**cookie_headers, "origin": get_settings().frontend_url}) as ws:
        for _ in range(200):
            try:
                msg = json.loads(ws.receive_text())
            except Exception:
                break  # server closed the connection
            received.append(msg["type"])
            if msg["type"] == "run.stream_end":
                break

    assert "run.started" in received
    assert "plan.generated" in received
    assert "run.completed" in received
    # every event delivered in stream appears in DB replay too
    db_events = client.get(f"/api/v1/runs/{run_id}/events", headers=h).json()
    assert {e["type"] for e in db_events}.issubset(set(received))


def test_org_isolation_between_tenants(client):
    t1 = client.post("/api/v1/auth/signup", json={
        "email": "orga@iso.io", "name": "A", "password": "supersecret123", "org_name": "OrgA"
    }).json()["access_token"]
    t2 = client.post("/api/v1/auth/signup", json={
        "email": "orgb@iso.io", "name": "B", "password": "supersecret123", "org_name": "OrgB"
    }).json()["access_token"]

    r1 = client.post("/api/v1/runs", json={"task": "Should we expand into the EU market?", "max_iterations": 3}, headers=_auth_headers(t1))
    run_id = r1.json()["run_id"]

    # org B cannot see org A's run
    assert client.get(f"/api/v1/runs/{run_id}", headers=_auth_headers(t2)).status_code == 404
    assert client.get("/api/v1/runs", headers=_auth_headers(t2)).json()["total"] == 0
    assert client.delete(f"/api/v1/runs/{run_id}", headers=_auth_headers(t2)).status_code == 404

    _wait_terminal(client, run_id, _auth_headers(t1))


def test_api_key_auth_and_revocation(client):
    token = client.post("/api/v1/auth/signup", json={
        "email": "key@co.io", "name": "Key", "password": "supersecret123", "org_name": "KeyCo"
    }).json()["access_token"]
    h = _auth_headers(token)

    created = client.post("/api/v1/api-keys", json={"name": "ci"}, headers=h)
    assert created.status_code == 201
    key = created.json()["key"]
    assert key.startswith("syn_live_")

    # api key works as a principal
    r = client.post("/api/v1/runs", json={"task": "Should we expand into the EU market?", "max_iterations": 3},
                    headers={"Authorization": f"Bearer {key}"})
    assert r.status_code == 201
    _wait_terminal(client, r.json()["run_id"], {"Authorization": f"Bearer {key}"})

    # revoke, then it must fail
    key_id = created.json()["id"]
    assert client.delete(f"/api/v1/api-keys/{key_id}", headers=h).status_code == 204
    assert client.get("/api/v1/runs", headers={"Authorization": f"Bearer {key}"}).status_code == 401


def test_input_validation_and_concurrency_cap(client):
    token = client.post("/api/v1/auth/signup", json={
        "email": "v@val.io", "name": "V", "password": "supersecret123", "org_name": "ValCo"
    }).json()["access_token"]
    h = _auth_headers(token)

    # too-short task
    assert client.post("/api/v1/runs", json={"task": "hi", "max_iterations": 3}, headers=h).status_code == 422
    # iteration cap
    assert client.post("/api/v1/runs", json={"task": "A valid task description here", "max_iterations": 99}, headers=h).status_code == 422

    # concurrent cap via org settings: set to 1, launch one, a second must 429
    assert client.patch("/api/v1/org", json={"max_concurrent_runs": 1}, headers=h).status_code == 200

    r1 = client.post("/api/v1/runs", json={"task": "First long-running style task for cap test", "max_iterations": 3}, headers=h)
    assert r1.status_code == 201

    r2 = client.post("/api/v1/runs", json={"task": "Second task should hit the concurrency cap", "max_iterations": 3}, headers=h)
    assert r2.status_code == 429, r2.text

    _wait_terminal(client, r1.json()["run_id"], h)


def test_cancel_run(client):
    token = client.post("/api/v1/auth/signup", json={
        "email": "c@cancel.io", "name": "C", "password": "supersecret123", "org_name": "CancelCo"
    }).json()["access_token"]
    h = _auth_headers(token)

    # first create a run and let it finish so we can verify cancel-after-completion is rejected
    r = client.post("/api/v1/runs", json={"task": "Should we expand into the EU market?", "max_iterations": 3}, headers=h)
    run_id = r.json()["run_id"]
    for _ in range(100):
        detail = client.get(f"/api/v1/runs/{run_id}", headers=h).json()
        if detail["status"] in ("completed", "failed", "cancelled"):
            break
        time.sleep(0.1)
    assert client.delete(f"/api/v1/runs/{run_id}", headers=h).status_code == 409  # already terminal

    # cancel a queued run immediately
    r2 = client.post("/api/v1/runs", json={"task": "Should we expand into the EU market?", "max_iterations": 3}, headers=h)
    run2 = r2.json()["run_id"]
    c = client.delete(f"/api/v1/runs/{run2}", headers=h)
    assert c.status_code == 202
    detail2 = client.get(f"/api/v1/runs/{run2}", headers=h).json()
    assert detail2["status"] == "cancelled"
    # let the worker finalize (set finished_at) so no thread leaks into the next test
    deadline = time.time() + 5.0
    while time.time() < deadline:
        detail2 = client.get(f"/api/v1/runs/{run2}", headers=h).json()
        if detail2.get("finished_at"):
            break
        time.sleep(0.1)
    assert detail2.get("finished_at")


def test_org_invite_flow(client):
    admin = client.post("/api/v1/auth/signup", json={
        "email": "boss@team.io", "name": "Boss", "password": "supersecret123", "org_name": "TeamCo"
    }).json()["access_token"]
    h = _auth_headers(admin)

    invite = client.post("/api/v1/org/invites", json={"role": "member"}, headers=h)
    assert invite.status_code == 201
    code = invite.json()["code"]

    member = client.post("/api/v1/auth/signup/invite", json={
        "code": code, "email": "dev@team.io", "name": "Dev", "password": "supersecret123"
    })
    assert member.status_code == 201
    member_token = member.json()["access_token"]

    # member cannot admin
    assert client.get("/api/v1/org", headers=_auth_headers(member_token)).status_code == 403
    # but can submit runs
    r = client.post("/api/v1/runs", json={"task": "Should we expand into the EU market?", "max_iterations": 3},
                    headers=_auth_headers(member_token))
    assert r.status_code == 201
    _wait_terminal(client, r.json()["run_id"], _auth_headers(member_token))


def test_firebase_auth_disabled_when_not_configured(client):
    # FIREBASE_PROJECT_ID is unset in the test env, so the exchange endpoint
    # must refuse cleanly instead of attempting verification.
    r = client.post("/api/v1/auth/firebase", json={"id_token": "x" * 40})
    assert r.status_code == 503


@pytest.mark.parametrize(("provider", "verified", "expected_status"), [
    ("google.com", True, 201),
    ("google.com", False, 403),
    ("password", False, 201),
    ("anonymous", False, 403),
])
def test_firebase_sign_in_providers(client, monkeypatch, provider, verified, expected_status):
    from synapse_api.routers import auth

    monkeypatch.setattr(get_settings(), "firebase_project_id", "test-project")
    claims = {
        "email": "firebase@example.com", "email_verified": verified,
        "firebase": {"sign_in_provider": provider},
    }
    monkeypatch.setattr(auth, "verify_id_token", lambda *_: (claims, None))
    response = client.post("/api/v1/auth/firebase", json={"id_token": "x" * 40})
    assert response.status_code == expected_status
    if expected_status == 201:
        session = client.get("/api/v1/auth/me", headers=_auth_headers(response.json()["access_token"]))
        assert session.status_code == 200
        assert session.json()["email"] == claims["email"]


def test_usage_summary(client):
    token = client.post("/api/v1/auth/signup", json={
        "email": "u@usage.io", "name": "U", "password": "supersecret123", "org_name": "UsageCo"
    }).json()["access_token"]
    h = _auth_headers(token)
    client.post("/api/v1/runs", json={"task": "Should we expand into the EU market?", "max_iterations": 3}, headers=h)
    for _ in range(100):
        s = client.get("/api/v1/usage/summary", headers=h).json()
        if s["total_runs"] == 1 and s["runs_passed"] == 1:
            break
        time.sleep(0.1)
    summary = client.get("/api/v1/usage/summary", headers=h).json()
    assert summary["total_runs"] == 1
    assert summary["runs_passed"] == 1
    assert summary["per_day"] and summary["per_day"][0]["runs"] == 1
    assert any(m["model"] == "mock" for m in summary["per_model"])


def test_usage_summary_exceeds_twenty_runs(client):
    """Inject 25 completed runs directly via SQLAlchemy and verify usage aggregation."""
    from synapse_api.models import Run
    from synapse_api.timeutil import utcnow
    import synapse_api.database as _db_mod

    token = client.post("/api/v1/auth/signup", json={
        "email": "bulk@usage.io", "name": "Bulk", "password": "supersecret123", "org_name": "BulkCo"
    }).json()["access_token"]
    h = _auth_headers(token)

    me = client.get("/api/v1/auth/me", headers=h).json()
    org_id = client.get("/api/v1/org", headers=h).json()["id"]

    # Inject 25 completed runs directly into the DB
    db = _db_mod.SessionLocal()
    try:
        for i in range(25):
            run = Run(
                org_id=org_id,
                user_id=me["id"],
                task=f"Bulk task {i}",
                max_iterations=1,
                status="completed",
                passed=True,
                total_tokens=1000,
                tokens_in=700,
                tokens_out=300,
                total_cost=0.05,
                model="llama-3.3-70b-versatile",
                created_at=utcnow(),
            )
            db.add(run)
        db.commit()
    finally:
        db.close()

    summary = client.get("/api/v1/usage/summary", headers=h).json()
    assert summary["total_runs"] == 25, f"Expected 25 runs aggregated, got {summary['total_runs']}"
    assert summary["runs_passed"] == 25
    assert summary["total_tokens"] == 25000
    assert round(summary["total_cost"], 2) == 1.25


def test_list_runs_search_filter(client):
    token = client.post("/api/v1/auth/signup", json={
        "email": "searcher@acme.io", "name": "Searcher", "password": "supersecret123", "org_name": "SearchCo"
    }).json()["access_token"]
    h = _auth_headers(token)

    # Create distinct runs
    client.post("/api/v1/runs", json={"task": "Design EU market expansion", "max_iterations": 1}, headers=h)
    client.post("/api/v1/runs", json={"task": "Audit pricing model 2026", "max_iterations": 1}, headers=h)
    client.post("/api/v1/runs", json={"task": "Design legacy monolith migration", "max_iterations": 1}, headers=h)

    # Search for "design"
    r = client.get("/api/v1/runs?search=design", headers=h).json()
    assert r["total"] == 2
    assert all("design" in run["task"].lower() for run in r["runs"])

    # Search for "pricing"
    r2 = client.get("/api/v1/runs?search=pricing", headers=h).json()
    assert r2["total"] == 1
    assert "pricing" in r2["runs"][0]["task"].lower()

    # Search with no matches
    r3 = client.get("/api/v1/runs?search=nonexistent_xyz", headers=h).json()
    assert r3["total"] == 0
    assert len(r3["runs"]) == 0


def test_export_run_trace(client):
    token = client.post("/api/v1/auth/signup", json={
        "email": "exporter@acme.io", "name": "Exporter", "password": "supersecret123", "org_name": "ExportCo"
    }).json()["access_token"]
    h = _auth_headers(token)

    r = client.post("/api/v1/runs", json={"task": "Exportable test task", "max_iterations": 1}, headers=h)
    run_id = r.json()["run_id"]
    _wait_terminal(client, run_id, h)

    res = client.get(f"/api/v1/runs/{run_id}/export", headers=h)
    assert res.status_code == 200
    assert "application/json" in res.headers["content-type"]
    assert f"synapse-run-{run_id}.json" in res.headers.get("content-disposition", "")
    data = res.json()
    assert "run" in data
    assert data["run"]["id"] == run_id
    assert "iterations" in data
    assert "events" in data
