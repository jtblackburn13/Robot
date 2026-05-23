# Robot Project - Quick Reference

## Project Structure

```
Robot/
├── 📋 README.md                   # Main guide
├── 🛠️  Setup Scripts
│   ├── setup-rpi.sh              # System dependencies (Node, Arduino CLI)
│   ├── setup-arduino.sh          # Arduino CLI configuration
│   ├── upload-arduino.sh         # Firmware upload script
│   ├── setup-backend.sh          # Backend dependencies
│   └── setup-frontend.sh         # Frontend dependencies
├── 🤖 arduino/
│   ├── motor_control/
│   │   └── motor_control.ino     # Arduino firmware (L298N H-bridge)
│   └── README.md                 # Arduino wiring + protocol docs
├── 🚀 backend/
│   ├── server.js                 # Express + motor REST + MJPEG stream
│   ├── arduino.js                # Serial communication module
│   ├── package.json              # Node.js dependencies
│   └── node_modules/
└── 💻 frontend/
    ├── src/                      # React app
    │   ├── App.jsx               # Layout
    │   └── components/           # Joystick + VideoStream
    ├── vite.config.js            # /api proxy → backend
    ├── package.json              # React dependencies
    └── node_modules/
```

## Complete Setup Sequence

### On Raspberry Pi

```bash
# 1️⃣ System setup (run once)
bash setup-rpi.sh
# Log out and back in to activate dialout group

# 2️⃣ Arduino CLI setup
bash setup-arduino.sh

# 3️⃣ Upload firmware to Arduino (USB connected)
bash upload-arduino.sh

# 4️⃣ Backend setup
bash setup-backend.sh

# 5️⃣ Frontend setup
bash setup-frontend.sh
```

**Total time:** ~10-15 minutes (mostly npm installs)

---

## Development Workflow

### Run Backend Server
```bash
cd Robot/backend
ARDUINO_PORT=/dev/ttyACM0 npm start
# Listens on http://localhost:3000
# Connects to Arduino at /dev/ttyACM0 (Arduino Uno default)
# Webcam stream: /api/stream (defaults to /dev/video0)
```

### Run Frontend Dev Server
```bash
cd Robot/frontend
npm run dev
# Listens on http://localhost:5173
# Proxy to backend at http://localhost:3000
```

### Access UI
Open browser: `http://localhost:5173` (dev) or `http://<rpi-ip>:3000` (production)

---

## Arduino Commands

### Serial Protocol (9600 baud)
Send commands to `/dev/ttyACM0`:

```
F<speed>          → Forward (e.g. F200)
B<speed>          → Backward (e.g. B150)
L<speed>          → Turn left
R<speed>          → Turn right
S                 → Stop
T<left>,<right>   → Tank drive: signed PWM per motor (e.g. T150,-100)
?                 → Get status
```

### Motor Control Pins (L298N H-bridge)
```
Motor A (Left):   ENA=9,  IN1=8, IN2=7
Motor B (Right):  ENB=10, IN3=5, IN4=4
```
Plus common ground (Arduino GND ↔ L298N GND). See [arduino/README.md](arduino/README.md) for full wiring.

---

## Backend API

```
GET  /api/health                              # Server + Arduino connection state
GET  /api/status                              # Current motor direction/speed
POST /api/motor/forward?speed=200
POST /api/motor/backward?speed=150
POST /api/motor/left?speed=180
POST /api/motor/right?speed=180
POST /api/motor/stop
POST /api/motor/tank?left=200&right=-150      # Signed PWM per motor (joystick uses this)
GET  /api/stream                              # MJPEG webcam (one viewer at a time)
```

---

## Troubleshooting

### Arduino upload fails
```bash
# Check USB detection
arduino-cli board list

# Verify permissions
groups | grep dialout

# If missing:
sudo usermod -a -G dialout $USER
# (log out and back in)
```

### Serial port issues
```bash
# List all serial devices
ls -la /dev/tty*

# Check permissions on the Arduino device (Uno = ttyACM0)
ls -la /dev/ttyACM0
```

### npm install issues
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## Files Created

| File | Status | Purpose |
|------|--------|---------|
| setup-rpi.sh | ✅ Ready | Install system deps + Arduino CLI |
| setup-arduino.sh | ✅ Ready | Configure Arduino CLI |
| upload-arduino.sh | ✅ Ready | Compile & upload firmware |
| setup-backend.sh | ✅ Ready | Install Express dependencies |
| setup-frontend.sh | ✅ Ready | Install React dependencies |
| motor_control.ino | ✅ Ready | Arduino firmware (full featured) |
| README.md | ✅ Ready | Main documentation |
| arduino/README.md | ✅ Ready | Arduino-specific docs |

---

## Status

### Phase 1 — Driving
- [x] Setup scripts for RPi system & dependencies
- [x] L298N H-bridge motor control firmware with tank-drive command
- [x] Express backend with REST API + serial communication
- [x] React UI: full-screen video background + translucent joystick overlay
- [x] End-to-end driving over LAN (phone/desktop)

### Phase 2 — Vision
- [x] USB webcam streaming to UI (MJPEG pass-through)
- [ ] Object detection with an ML model
- [ ] Autonomous / vision-guided behaviors
