import os, sys, json, time
os.environ["GROQ_API_KEY"] = ""
os.environ["REDIS_URL"] = ""
os.environ["JOB_DISPATCH"] = "inline"
os.environ["DATABASE_URL"] = "sqlite:///./test_ws.db"
os.environ["JWT_SECRET"] = "test-secret"
os.environ["FRONTEND_URL"] = "http://localhost:5173"
sys.path.insert(0, ".")
from fastapi.testclient import TestClient
from api.main import app
from api.database import Base, get_engine

engine = get_engine()
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

with TestClient(app) as c:
    token = c.post("/api/v1/auth/signup", json={"email":"ws@live.io","name":"WS","password":"supersecret123","org_name":"LiveCo"}).json()["access_token"]
    h = {"Authorization": f"Bearer {token}"}
    r = c.post("/api/v1/runs", json={"task":"Should we expand into the EU market?","max_iterations":3}, headers=h)
    run_id = r.json()["run_id"]
    print("run_id:", run_id, flush=True)
    import threading
    print("threads:", [t.name for t in threading.enumerate()], flush=True)
    with c.websocket_connect(f"/api/v1/runs/{run_id}/stream?token={token}") as ws:
        for i in range(50):
            msg = json.loads(ws.receive_text())
            print("got:", msg["type"], msg.get("id"), flush=True)
            if msg["type"] == "run.stream_end":
                print("STREAM END", flush=True); break
        else:
            print("NO END, closing", flush=True)
print("done", flush=True)
