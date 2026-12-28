"""Export previous BECOME SQLite state without modifying the original database."""
import json, sqlite3, sys
from pathlib import Path
if len(sys.argv)!=3:
    raise SystemExit("Usage: python3 scripts/export-v1.py /path/to/become/backend/become.db workspace-v1.json")
source=Path(sys.argv[1]).resolve()
if not source.is_file(): raise SystemExit("Database not found")
with sqlite3.connect(source.as_uri()+"?mode=ro",uri=True) as connection:
    row=connection.execute("SELECT data FROM state WHERE id=1").fetchone()
if not row: raise SystemExit("No saved data")
Path(sys.argv[2]).write_text(json.dumps(json.loads(row[0]),indent=2),encoding="utf-8")
print("Exported:",sys.argv[2])
