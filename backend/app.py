# backend/app.py
"""
Flask backend with Socket.IO for KeyGuard demo.
This backend accepts real-time 'keystroke' events from a connected frontend
and stores them locally in backend/data/keystrokes.json using utils.storage.
It also exposes:
 - GET /api/keystrokes  -> return stored keystrokes
 - POST /api/clear      -> clear stored keystrokes (broadcasts to clients)
"""

from flask import Flask, jsonify, send_from_directory, request
from flask_socketio import SocketIO, emit
from flask_cors import CORS
from pathlib import Path
from dotenv import load_dotenv
import os
from utils.storage import append_keystroke, read_all, clear_all

# Load .env if exists (for future config)
load_dotenv()

APP = Flask(__name__, static_folder="../frontend/dist", static_url_path="/")
APP.config["SECRET_KEY"] = os.getenv("FLASK_SECRET", "change-me-for-prod")

# Allow CORS on API endpoints for frontend dev server
CORS(APP, resources={r"/api/*": {"origins": "*"}})

# use eventlet for development; install eventlet in requirements if not installed
SOCKETIO = SocketIO(APP, cors_allowed_origins="*", async_mode="eventlet")

@APP.route("/api/keystrokes", methods=["GET"])
def get_keystrokes():
    """Return all stored keystroke entries (local file)."""
    data = read_all()
    return jsonify(data)

@APP.route("/api/clear", methods=["POST"])
def api_clear():
    """
    Clear stored keystrokes. This resets the JSON file and broadcasts
    a 'cleared' event to connected Socket.IO clients so they can reset UI.
    """
    clear_all()
    # broadcast a clear event to all connected clients
    SOCKETIO.emit("cleared", {"msg": "keystrokes_cleared"}, broadcast=True)
    return jsonify({"status": "cleared"})

# Basic health route
@APP.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})

# Serve frontend (optional) if built into frontend/dist
@APP.route("/", defaults={"path": ""})
@APP.route("/<path:path>")
def serve_frontend(path):
    # If frontend build exists, serve it; otherwise return a helpful message.
    dist = Path(__file__).resolve().parents[1].parent / "frontend" / "dist"
    if dist.exists():
        if path and (dist / path).exists():
            return send_from_directory(str(dist), path)
        return send_from_directory(str(dist), "index.html")
    return jsonify({"message": "Frontend not built. Run frontend dev server or build it."})

@SOCKETIO.on("connect")
def handle_connect():
    print("Client connected")
    emit("server_message", {"msg": "Connected to KeyGuard backend"})

@SOCKETIO.on("disconnect")
def handle_disconnect():
    print("Client disconnected")

@SOCKETIO.on("keystroke")
def handle_keystroke(data):
    """
    Expected data dict example:
    {
      "key": "a",
      "timestamp": 1690000000.123,
      "meta": {"window": "Demo - not real"}
    }
    """
    # sanitize / minimal validation
    if not isinstance(data, dict) or "key" not in data:
        emit("server_error", {"msg": "invalid keystroke payload"})
        return

    # Append to local storage (visible and local only)
    entry = {
        "key": str(data.get("key")),
        "timestamp": data.get("timestamp"),
        "meta": data.get("meta", {})
    }
    append_keystroke(entry)

    # Broadcast to all clients (so "live dashboard" updates)
    emit("keystroke_broadcast", entry, broadcast=True)

if __name__ == "__main__":
    # For dev: use socketio.run, port 5000
    SOCKETIO.run(APP, host="0.0.0.0", port=5000, debug=True)
