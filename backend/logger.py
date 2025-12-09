# backend/logger.py
"""
Safe stub: demonstrates how to send a keystroke event to the local backend.
This file is intentionally NOT a global key-capture script.

To simulate keystrokes programmatically:
python backend/logger.py

If you later want to add pynput-based capture, we'll add an explicit 'consent' mode and
clear instructions (and include it only after you confirm).
"""
import time
import socketio
import os

SIO = socketio.Client()

BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:5000")

def on_connect():
    print("Connected to backend:", BACKEND_URL)

def on_disconnect():
    print("Disconnected from backend")

def main():
    SIO.on("connect", lambda: on_connect())
    SIO.on("disconnect", lambda: on_disconnect())
    SIO.connect(BACKEND_URL)

    try:
        # simulate a few keystrokes
        for ch in ["h", "e", "l", "l", "o", " ", "1", "2", "3"]:
            event = {"key": ch, "timestamp": time.time(), "meta": {"source": "simulated"}}
            SIO.emit("keystroke", event)
            print("Sent:", event)
            time.sleep(0.4)
    finally:
        SIO.disconnect()

if __name__ == "__main__":
    main()
