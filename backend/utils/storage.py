# backend/utils/storage.py
import json
from pathlib import Path
from threading import Lock

DATA_FILE = Path(__file__).resolve().parents[1] / "data" / "keystrokes.json"
_LOCK = Lock()

def _ensure_file():
    if not DATA_FILE.exists():
        DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
        DATA_FILE.write_text("[]", encoding="utf-8")

def append_keystroke(entry: dict):
    """
    Append a keystroke entry (dict) to the JSON array in backend/data/keystrokes.json
    Uses a lock to avoid race conditions.
    """
    _ensure_file()
    with _LOCK:
        try:
            with DATA_FILE.open("r+", encoding="utf-8") as f:
                data = json.load(f)
                if not isinstance(data, list):
                    data = []
                data.append(entry)
                f.seek(0)
                json.dump(data, f, indent=2)
                f.truncate()
        except json.JSONDecodeError:
            # if file corrupted or empty, rewrite
            with DATA_FILE.open("w", encoding="utf-8") as f:
                json.dump([entry], f, indent=2)

def read_all():
    _ensure_file()
    with DATA_FILE.open("r", encoding="utf-8") as f:
        try:
            data = json.load(f)
            return data if isinstance(data, list) else []
        except json.JSONDecodeError:
            return []

def clear_all():
    """
    Overwrite the keystrokes file with an empty array.
    """
    _ensure_file()
    with _LOCK:
        with DATA_FILE.open("w", encoding="utf-8") as f:
            json.dump([], f, indent=2)
