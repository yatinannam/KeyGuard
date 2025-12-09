import React, { useEffect, useState, useRef } from "react";
import { io } from "socket.io-client";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

export default function App() {
  const [socketStatus, setSocketStatus] = useState("Disconnected");
  const [keystrokes, setKeystrokes] = useState([]);
  const [hackerText, setHackerText] = useState("");
  const [alerts, setAlerts] = useState([]); // sensitive detection alerts
  const [freqMap, setFreqMap] = useState({}); // key -> count
  const [totalKeys, setTotalKeys] = useState(0);

  const hackerRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    const s = io(BACKEND_URL, { transports: ["websocket", "polling"] });
    socketRef.current = s;

    s.on("connect", () => setSocketStatus("Connected"));
    s.on("disconnect", () => setSocketStatus("Disconnected"));

    s.on("keystroke_broadcast", (entry) => {
      // update stream
      setKeystrokes((prev) => [entry, ...prev].slice(0, 500));
      processKeystroke(entry.key);
    });

    s.on("cleared", () => {
      // server cleared storage
      resetAll();
    });

    return () => s.disconnect();
  }, []);

  // process a single keystroke: update hacker text, frequency, and detection
  const processKeystroke = (key) => {
    // update frequency map
    setFreqMap((prev) => {
      const k = String(key);
      const next = { ...prev, [k]: (prev[k] || 0) + 1 };
      setTotalKeys((t) => t + 1);
      return next;
    });

    // update hacker text
    setHackerText((prev) => {
      let next = prev;
      if (key === "Backspace") {
        next = prev.slice(0, -1);
      } else if (key === "Enter") {
        next = prev + "\n";
      } else if (key === "Space" || key === " ") {
        next = prev + " ";
      } else {
        next = prev + key;
      }

      // after updating hacker text, run detection on the updated chunk
      runDetections(next);

      // auto-scroll after DOM update
      setTimeout(() => {
        if (hackerRef.current) {
          hackerRef.current.scrollTop = hackerRef.current.scrollHeight;
        }
      }, 0);

      return next;
    });
  };

  // detection helpers
  const runDetections = (text) => {
    const newAlerts = [];

    // simple email detection
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/gi;
    const emails = text.match(emailRegex);
    if (emails && emails.length) {
      emails.forEach((e) =>
        newAlerts.push({ type: "email", text: `Email detected: ${e}` })
      );
    }

    // credit card like (16 digits in a row or groups separated by spaces/dashes)
    const ccRegex = /(?:\d[ -]*?){13,19}/g; // permissive: will match many numeric sequences
    const ccMatches = text.match(ccRegex);
    if (ccMatches) {
      // filter likely short numbers like phone, try stricter length counts
      ccMatches.forEach((m) => {
        const digits = m.replace(/\D/g, "");
        if (digits.length >= 15 && digits.length <= 19) {
          newAlerts.push({ type: "credit-card", text: `Possible credit-card: ${maskDigits(digits)}` });
        }
      });
    }

    // phone detection (10 digit common)
    const phoneRegex = /(?:\+?\d{1,3}[-.\s]?)?(?:\d[-.\s]?){9,12}\d/g;
    const phoneMatches = text.match(phoneRegex);
    if (phoneMatches) {
      phoneMatches.forEach((m) => {
        const digits = m.replace(/\D/g, "");
        if (digits.length >= 9 && digits.length <= 12) {
          newAlerts.push({ type: "phone", text: `Phone-like sequence: ${maskDigits(digits)}` });
        }
      });
    }

    // OTP-like sequences (4-6 digits)
    const otpRegex = /\b\d{4,6}\b/g;
    const otpMatches = text.match(otpRegex);
    if (otpMatches) {
      otpMatches.forEach((m) => {
        newAlerts.push({ type: "otp", text: `OTP-like sequence: ${m}` });
      });
    }

    // password-like keywords
    const pwdKeywords = ["password", "pwd", "pass", "login", "pin", "cvv"];
    const lower = text.toLowerCase();
    pwdKeywords.forEach((kw) => {
      if (lower.includes(kw)) {
        newAlerts.push({ type: "keyword", text: `Keyword captured: ${kw}` });
      }
    });

    // repeated patterns (e.g., 111111, 121212)
    const repeatRegex = /(\d+)\1{1,}/g;
    const repMatches = text.match(repeatRegex);
    if (repMatches) {
      repMatches.forEach((m) => {
        newAlerts.push({ type: "repeat", text: `Repeated pattern: ${m}` });
      });
    }

    // deduplicate alerts by text (simple)
    const deduped = [];
    const seen = new Set();
    newAlerts.forEach((a) => {
      if (!seen.has(a.text)) {
        deduped.push(a);
        seen.add(a.text);
      }
    });

    setAlerts(deduped.slice(0, 8)); // keep the most recent up to 8
  };

  const maskDigits = (s) => {
    if (s.length <= 4) return s;
    const keep = 4;
    const masked = "*".repeat(Math.max(0, s.length - keep)) + s.slice(-keep);
    return masked;
  };

  // Clear frontend state and request backend to clear
  const handleClearLogs = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/clear`, { method: "POST" });
      if (res.ok) {
        resetAll();
      } else {
        alert("Failed to clear logs on server.");
      }
    } catch (err) {
      console.error(err);
      alert("Error clearing logs. See console.");
    }
  };

  const resetAll = () => {
    setKeystrokes([]);
    setHackerText("");
    setAlerts([]);
    setFreqMap({});
    setTotalKeys(0);
  };

  // Export logs: fetch logs and download as JSON file
  const handleExport = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/keystrokes`);
      if (!res.ok) throw new Error("Failed to fetch logs");
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `keyguard-keystrokes-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert("Error exporting logs.");
    }
  };

  // derive analytics: top N keys
  const getTopKeys = (n = 10) => {
    const entries = Object.entries(freqMap);
    entries.sort((a, b) => b[1] - a[1]);
    return entries.slice(0, n);
  };

  const topKeys = getTopKeys(12);
  const maxCount = topKeys.length ? topKeys[0][1] : 1;

  return (
    <div className="min-h-screen bg-black text-green-400 font-mono">
      {/* NAVBAR */}
      <header className="p-4 border-b border-green-600 flex justify-between items-center">
        <h1 className="text-2xl font-bold tracking-widest">KEYGUARD DASHBOARD</h1>

        <div className="flex items-center gap-3">
          <div
            className={`px-3 py-1 rounded-lg text-sm ${
              socketStatus === "Connected" ? "bg-green-600 text-black" : "bg-red-600 text-white"
            }`}
          >
            {socketStatus}
          </div>

          <button
            onClick={handleExport}
            className="px-3 py-1 bg-slate-800 border border-green-700 rounded hover:bg-slate-700"
          >
            Export Logs
          </button>

          <button
            onClick={handleClearLogs}
            className="px-3 py-1 bg-red-700 text-black rounded hover:bg-red-600"
          >
            Clear Logs
          </button>
        </div>
      </header>

      {/* GRID LAYOUT */}
      <div className="grid grid-cols-3 gap-4 p-4">
        {/* LEFT: Live Keystream */}
        <div className="bg-zinc-900 border border-green-700 rounded-xl p-4">
          <h2 className="text-xl font-bold mb-3 text-green-300">Live Keystrokes</h2>
          <div className="h-[60vh] overflow-auto space-y-1">
            {keystrokes.length === 0 && <p className="text-sm text-green-600">Waiting for keystrokes...</p>}
            {keystrokes.map((k, i) => (
              <div key={i} className="p-2 bg-black border border-green-700 rounded flex justify-between">
                <span className="text-lg">{k.key}</span>
                <span className="text-xs text-green-600">{new Date(k.timestamp * 1000).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* CENTER: Hacker View + Alerts */}
        <div className="bg-zinc-900 border border-green-700 rounded-xl p-4 flex flex-col">
          <h2 className="text-xl font-bold mb-3 text-green-300">Hacker View (Attacker Output)</h2>

          <div
            ref={hackerRef}
            className="h-[50vh] p-4 bg-black border border-green-700 rounded overflow-auto whitespace-pre-wrap text-green-400 mb-4"
          >
            {hackerText.length === 0 ? <span className="opacity-50">Waiting for keystrokes...</span> : hackerText}
          </div>

          <div className="mb-2">
            <h3 className="text-sm text-green-300 font-semibold mb-2">Sensitive Alerts</h3>
            <div className="space-y-2">
              {alerts.length === 0 && <div className="text-green-500 opacity-70">No sensitive patterns detected.</div>}
              {alerts.map((a, i) => (
                <div key={i} className="p-2 rounded bg-orange-700/10 border border-orange-600 text-orange-300">
                  <strong className="mr-2">⚠</strong>
                  {a.text}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-auto text-xs text-green-600 opacity-80">
            <div>Total keys captured: <strong className="text-green-300">{totalKeys}</strong></div>
            <div className="mt-1">Recent alerts are shown above. This is an educational demo only.</div>
          </div>
        </div>

        {/* RIGHT: Analytics */}
        <div className="bg-zinc-900 border border-green-700 rounded-xl p-4">
          <h2 className="text-xl font-bold mb-3 text-green-300">Analytics</h2>

          <div className="h-[60vh] bg-black border border-green-700 rounded p-3 overflow-auto">
            <div className="mb-4">
              <h4 className="text-sm text-green-300 mb-2">Top Keys</h4>
              <div className="space-y-2">
                {topKeys.length === 0 && <div className="text-green-500">No data yet.</div>}
                {topKeys.map(([k, count], idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="w-16 text-sm text-green-200">{String(k)}</div>
                    <div className="flex-1 bg-zinc-800 rounded h-5 overflow-hidden">
                      <div
                        style={{ width: `${Math.max(3, (count / Math.max(1, maxCount)) * 100)}%` }}
                        className="h-5 bg-green-600"
                        title={`${count}`}
                      />
                    </div>
                    <div className="w-10 text-right text-sm text-green-200">{count}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <h4 className="text-sm text-green-300 mb-2">Quick Stats</h4>
              <div className="text-sm text-green-200">
                <div>Unique keys: <strong>{Object.keys(freqMap).length}</strong></div>
                <div>Total keys: <strong>{totalKeys}</strong></div>
              </div>
            </div>

            <div className="mt-6">
              <h4 className="text-sm text-green-300 mb-2">Notes</h4>
              <p className="text-xs text-green-500">Analytics are updated live from the keystroke stream. This demo stores logs locally on the server.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
