from pathlib import Path
for fp in ["api/routers/org.py", "api/routers/api_keys.py"]:
    p = Path(fp)
    s = p.read_text(encoding="utf-8")
    s = s.replace("datetime.now(timezone.utc)", "utcnow()")
    p.write_text(s, encoding="utf-8")
print("ok")
