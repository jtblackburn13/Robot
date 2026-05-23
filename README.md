# Robot Control Project - Quick Start Guide

## TL;DR - Complete Setup

Run these on your fresh Raspberry Pi:

```bash
# 1. System dependencies (Node.js, build tools, Arduino CLI)
bash setup-rpi.sh

# 2. Configure Arduino CLI and install Uno core
bash setup-arduino.sh

# 3. Arduino firmware (needs Arduino connected via USB)
bash upload-arduino.sh

# 4. Backend (Node.js/Express)
bash setup-backend.sh

# 5. Frontend (React/Vite)
bash setup-frontend.sh
```

---

## Detailed Setup Steps

### Step 1: System Dependencies (Raspberry Pi Only)

```bash
bash setup-rpi.sh
```

This installs:
- Node.js 20 LTS + npm
- Build tools (for native modules)
- USB/Serial libraries (for Arduino communication)
- **Arduino CLI** (for uploading sketches)
- Adds your user to the `dialout` group for serial port access

**Note:** After this step, log out and back in for group permissions to take effect.

**Optional:** To also install Arduino IDE:
```bash
bash setup-rpi.sh --with-arduino
```

---

### Step 2: Arduino Setup & Configuration

```bash
bash setup-arduino.sh
```

This:
- Initializes Arduino CLI configuration
- Installs Arduino AVR core (for Uno)
- Auto-detects connected boards

**Note:** Connect Arduino Uno via USB to RPi before running.

---

### Step 3: Upload Arduino Firmware

```bash
bash upload-arduino.sh
```

This:
- Auto-detects Arduino port
- Compiles `motor_control.ino`
- Uploads firmware to Arduino

See `arduino/README.md` for manual upload instructions.

---

### Step 4: Backend Setup

From the project root directory:

```bash
bash setup-backend.sh
```

This creates `Robot/backend/` and installs:
- `express` - Web framework
- `serialport` - Arduino USB communication
- `socket.io` - Real-time updates
- `dotenv` - Environment variables
- `cors` - CORS support
- `nodemon` (dev) - Auto-restart on file changes

**Installation time:** 2-5 minutes (serialport builds native C++ code)

---

### Step 5: Frontend Setup

From the project root directory:

```bash
bash setup-frontend.sh
```

This creates `Robot/frontend/` and installs:
- React 19
- Vite (build tool)

---

## Directory Structure After Setup

```
Robot/
├── setup-rpi.sh                       # System dependencies
├── setup-arduino.sh                   # Arduino CLI setup
├── upload-arduino.sh                  # Upload firmware script
├── setup-backend.sh                   # Backend npm setup
├── setup-frontend.sh                  # Frontend npm setup
├── README.md                          # This file
├── arduino/
│   ├── motor_control/
│   │   └── motor_control.ino          # Arduino firmware (L298N H-bridge)
│   └── README.md                      # Arduino wiring + protocol docs
├── backend/
│   ├── server.js                      # Express server, motor + stream APIs
│   ├── arduino.js                     # Serial communication module
│   ├── package.json
│   └── node_modules/
└── frontend/
    ├── src/
    │   ├── App.jsx                    # Top-level layout
    │   └── components/
    │       ├── Joystick.jsx           # Touch/mouse joystick overlay
    │       └── VideoStream.jsx        # MJPEG webcam feed
    ├── vite.config.js                 # Proxies /api → backend
    └── package.json
```

---

## Current State

- ✅ Arduino firmware drives an L298N H-bridge (6 control pins) and accepts tank-drive commands
- ✅ Backend Express server exposes motor REST API + MJPEG webcam stream
- ✅ React frontend with full-screen video background and translucent joystick overlay
- ✅ End-to-end driving over the LAN (works from a phone on the same Wi-Fi)

## Hardware Required

- Raspberry Pi 5 (or 4) running Raspberry Pi OS
- Arduino Uno (or compatible) — appears as `/dev/ttyACM0`
- L298N dual H-bridge motor driver
- 2× DC motors + battery for motor power
- USB UVC webcam (any standard MJPEG-capable cam) — appears as `/dev/video0`

---

## Running on Boot (systemd)

The robot's backend is configured as a **systemd user service** so it starts automatically when the Pi boots — no SSH login required. The frontend is built once and served by the backend on port 3000 (so there's only one service, not two).

### One-time setup

The setup is already done on this Pi, but to replicate on a fresh Pi:

```bash
# 1. Build frontend and copy into backend/public/
cd /home/pi/Robot/frontend
npm run build
cp -r dist/* ../backend/public/

# 2. Install the service unit
mkdir -p ~/.config/systemd/user
cp /home/pi/Robot/robot.service ~/.config/systemd/user/   # (or write your own — see template below)

# 3. Enable user lingering so services run at boot without login
loginctl enable-linger

# 4. Enable + start the service
systemctl --user daemon-reload
systemctl --user enable robot.service
systemctl --user start robot.service
```

Access the UI from anywhere on the LAN at `http://<rpi-ip>:3000/`.

### Day-to-day commands

```bash
# View live logs
journalctl --user -u robot -f

# Restart (after code changes)
systemctl --user restart robot

# Stop (e.g. for manual development)
systemctl --user stop robot

# Check status
systemctl --user status robot

# Disable autostart (keeps the service file)
systemctl --user disable robot
```

### When you change frontend code

Production mode means no HMR — rebuild and restart:

```bash
cd /home/pi/Robot/frontend && npm run build && cp -r dist/* ../backend/public/
systemctl --user restart robot
```

### When you want HMR back for active development

```bash
systemctl --user stop robot      # free port 3000
cd /home/pi/Robot/backend && npm start   # in one terminal
cd /home/pi/Robot/frontend && npm run dev   # in another
# When done:
systemctl --user start robot     # back to the production build
```

### Service unit reference

The unit file lives at `~/.config/systemd/user/robot.service`:

```ini
[Unit]
Description=Robot Control Server (Express + Arduino + Webcam)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=/home/pi/Robot/backend
Environment=ARDUINO_PORT=/dev/ttyACM0
Environment=PORT=3000
Environment=VIDEO_DEVICE=/dev/video0
Environment=VIDEO_SIZE=640x480
Environment=VIDEO_FRAMERATE=15
ExecStart=/usr/bin/npm start
Restart=on-failure
RestartSec=5

[Install]
WantedBy=default.target
```

Edit the `Environment=` lines to change any of the runtime env vars; `systemctl --user daemon-reload && systemctl --user restart robot` to apply.

---

## Troubleshooting

### `serialport` installation fails
- Ensure `build-essential` and `python3` are installed
- Check `libusb-1.0-0-dev` and `libudev-dev` are installed
- Try installing again: `npm install serialport`

### Serial port permission denied
- Ensure your user is in the `dialout` group: `groups`
- If not, run: `sudo usermod -a -G dialout $USER` and log out/in

### Out of disk space
- Ensure ~500MB free before npm install
- Check: `df -h`

---

## System Requirements

- **Raspberry Pi 5** with fresh OS
- **256MB+ RAM** (recommended 512MB+)
- **500MB+ free disk space** for node_modules
- **USB connection to Arduino Uno**

---

## Support Scripts

All scripts have helpful output and error checking. Run with `-h` or `--help` for details (if implemented).

```bash
bash setup-rpi.sh --help
```

---

**Ready to build!** 🚀
