# KeyGuard — Ethical Keylogging Awareness Simulator

KeyGuard is a real-time cybersecurity dashboard that demonstrates how attackers can capture keystrokes, reconstruct typed text, detect sensitive information, and analyze typing behavior — all within a secure, ethical environment.

This project is designed for cybersecurity awareness, ethical hacking demonstrations, and educational purposes. It does not perform any hidden or malicious operations.

---

## Features

### 1. Real-Time Keystroke Streaming
Keystrokes appear instantly using WebSockets (Flask-SocketIO).  
Displays a scrollable real-time keystream with timestamps.

### 2. Hacker View (Live Reconstruction)
Simulates what an attacker would see:
- Builds words naturally  
- Handles backspace, enter, and spacing  
- Shows raw reconstructed text exactly as typed  

### 3. Sensitive Data Detection
Automatically detects patterns such as:
- Email addresses  
- Phone numbers  
- Credit-card-like sequences  
- OTP codes  
- Password-related keywords  
- Repeated numeric patterns  

Alerts appear in real-time within the dashboard.

### 4. Analytics Panel
Provides typing data such as:
- Top keys pressed  
- Key frequency bar chart  
- Total keys logged  
- Unique keys typed  

### 5. Data Controls
- Export Logs: Downloads keystrokes as JSON  
- Clear Logs: Wipes backend file and resets frontend instantly  

### 6. Modern Hacker-Themed UI
Built using TailwindCSS with a clean grid layout and terminal-style theme.

---

## Tech Stack

### Frontend
- React (with Vite)
- TailwindCSS
- Socket.IO Client

### Backend
- Python Flask
- Flask-SocketIO
- Eventlet
- Flask-CORS
- Local JSON storage

### Additional Concepts
- Regex-based sensitive data detection  
- Real-time WebSocket communication  
- Secure local-only logging  

---

## Project Structure
```bash
KeyGuard/
│
├── backend/
│ ├── app.py
│ ├── logger.py
│ ├── requirements.txt
│ ├── utils/
│ │ └── storage.py
│ └── data/
│ └── keystrokes.json
│
├── frontend/
│ ├── index.html
│ ├── package.json
│ ├── tailwind.config.js
│ ├── postcss.config.js
│ ├── src/
│ │ ├── App.jsx
│ │ ├── main.jsx
│ │ └── index.css
│ └── public/
│
└── README.md
```
---

## Installation and Setup

### 1. Backend Setup
```bash
cd backend
python -m venv venv
```

### 2. Activate virtual environment
Windows:
```
.\venv\Scripts\Activate.ps1
```
macOS/Linux:
```
source venv/bin/activate
```
```
pip install -r requirements.txt
python app.py
```
Backend will run at:
```
http://localhost:5000
```

### 3. Frontend Setup
```
cd frontend
npm install
npm run dev
```
Frontend will run at:
```
http://localhost:5173
```

### 4. Run the Keystroke Simulator
```
cd backend
source venv/bin/activate
python logger.py
```
This triggers:
1. Live keystream updates
2. Hacker View reconstruction
3. Sensitive data alerts
4. Analytics updates

---

## Ethical Disclaimer

KeyGuard is an educational cybersecurity tool intended solely for awareness training, demonstrations, and academic learning.

This project:
1. Does not run in the background
2. Does not hide its activity
3. Does not transmit data externally
4. Does not operate as malware

It:
1. Logs data only while the UI is open
2. Stores logs locally
3. Requires explicit user interaction
4. Displays all captured input in plain view
5. Use responsibly and ethically.

---
