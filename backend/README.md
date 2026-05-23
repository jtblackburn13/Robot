# Robot Backend - Express Server

Node.js/Express server that communicates with Arduino via USB serial and provides REST API for motor control.

## Architecture

```
┌─────────────────────────┐
│   React Frontend UI     │
│   (http://localhost)    │
└────────────┬────────────┘
             │
    ┌────────▼────────┐
    │  Express Server │
    │  :3000          │
    └────────┬────────┘
             │
    ┌────────▼──────────────┐
    │  Arduino Serial (USB) │
    │  /dev/ttyACM0 :9600   │
    └────────┬──────────────┘
             │
    ┌────────▼────────────┐
    │   Arduino Uno       │
    │   L298N + Motors    │
    └─────────────────────┘

    Plus: /api/stream pulls MJPEG frames directly from
    /dev/video0 (USB webcam) via spawned ffmpeg.
```

## Project Structure

```
backend/
├── server.js           # Main Express app
├── arduino.js          # Serial communication module
├── package.json        # Dependencies
├── .env.example        # Environment variables template
├── .env                # (create from .env.example)
├── node_modules/       # Dependencies (after npm install)
└── public/             # React build output (from frontend build)
```

## Installation

### 1. Install Dependencies

```bash
cd Robot/backend
npm install
```

This installs:
- **express** - Web framework
- **serialport** - Arduino serial communication
- **cors** - CORS support
- **dotenv** - Environment variables
- **socket.io** - Real-time communication
- **nodemon** (dev) - Auto-restart on changes

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` if needed (defaults should work):
```
ARDUINO_PORT=/dev/ttyACM0
PORT=3000
```

## Running the Server

### Development (with auto-restart)

```bash
npm run dev
```

### Production

```bash
npm start
```

## API Endpoints

All endpoints return JSON in this format:
```json
{
  "success": true/false,
  "message": "Description",
  "timestamp": "2024-05-23T13:55:45Z",
  "motor": { "direction": "FORWARD", "speed": 200 },
  "status": { ... }
}
```

### Health & Status

#### `GET /api/health`
Check server and Arduino connection status.

**Response:**
```json
{
  "success": true,
  "message": "Server is running",
  "status": {
    "connected": true,
    "port": "/dev/ttyACM0",
    "baudRate": 9600,
    "lastStatus": {
      "direction": "STOPPED",
      "speed": 0,
      "connected": true
    }
  }
}
```

#### `GET /api/status`
Get current motor status (direction, speed).

**Response:**
```json
{
  "success": true,
  "message": "Status retrieved",
  "motor": {
    "direction": "FORWARD",
    "speed": 200,
    "connected": true
  }
}
```

### Motor Control

All motor control endpoints accept an optional `speed` query parameter (0-255).

#### `POST /api/motor/forward`
Move forward.

**Query Parameters:**
- `speed` (optional, default: 200) - Speed 0-255

**Example:** `POST /api/motor/forward?speed=200`

**Response:**
```json
{
  "success": true,
  "message": "Moving forward at speed 200",
  "motor": { "direction": "FORWARD", "speed": 200 }
}
```

#### `POST /api/motor/backward`
Move backward.

**Query Parameters:**
- `speed` (optional, default: 200) - Speed 0-255

**Example:** `POST /api/motor/backward?speed=150`

#### `POST /api/motor/left`
Turn left.

**Query Parameters:**
- `speed` (optional, default: 180) - Speed 0-255

**Example:** `POST /api/motor/left?speed=180`

#### `POST /api/motor/right`
Turn right.

**Query Parameters:**
- `speed` (optional, default: 180) - Speed 0-255

**Example:** `POST /api/motor/right?speed=180`

#### `POST /api/motor/stop`
Stop all motors immediately.

**Example:** `POST /api/motor/stop`

**Response:**
```json
{
  "success": true,
  "message": "Motors stopped",
  "motor": { "direction": "STOPPED", "speed": 0 }
}
```

#### `POST /api/motor/tank`
Independent signed PWM per motor — used by the joystick. Both motors take a value from `-255` (full reverse) to `255` (full forward).

**Query Parameters:**
- `left` (required) — Left motor PWM, signed (-255..255)
- `right` (required) — Right motor PWM, signed (-255..255)

**Examples:**
- `POST /api/motor/tank?left=200&right=200` — forward, full speed
- `POST /api/motor/tank?left=-150&right=150` — pivot in place to the left
- `POST /api/motor/tank?left=200&right=100` — arcing turn

### Video Streaming

#### `GET /api/stream`
MJPEG video stream from the USB webcam. The server spawns ffmpeg per connection and pipes pass-through MJPEG frames as `multipart/x-mixed-replace`. Render directly in the browser with `<img src="/api/stream">`.

**Limitations:**
- One viewer at a time (the V4L2 device only allows a single reader)
- Resolution and framerate are whatever the camera natively supports; configurable via env vars (see below)

### Motor Speed (legacy)

#### `POST /api/motor/speed`
Set motor speed and direction via JSON body.

**Request Body:**
```json
{
  "speed": 200,
  "direction": "forward"  // "forward", "backward", "left", "right"
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/motor/speed \
  -H "Content-Type: application/json" \
  -d '{"speed": 200, "direction": "forward"}'
```

## Testing

### Test Server Health

```bash
curl http://localhost:3000/api/health
```

### Test Motor Control (with running server)

```bash
# Move forward
curl -X POST http://localhost:3000/api/motor/forward?speed=200

# Get status
curl http://localhost:3000/api/status

# Stop
curl -X POST http://localhost:3000/api/motor/stop
```

### Using HTTPie (easier syntax)

```bash
# Move forward
http POST localhost:3000/api/motor/forward speed==200

# Turn left
http POST localhost:3000/api/motor/left speed==180

# Stop
http POST localhost:3000/api/motor/stop
```

## Serial Communication

The server communicates with Arduino at **9600 baud** using a simple protocol:

### Commands Sent to Arduino
```
F<speed>          → Forward (F200)
B<speed>          → Backward (B150)
L<speed>          → Turn left (L180)
R<speed>          → Turn right (R180)
S                 → Stop
T<left>,<right>   → Tank drive, signed PWM per motor (T150,-100)
?                 → Get status
```

### Responses from Arduino
```
OK FORWARD 200
OK BACKWARD 150
OK LEFT 180
OK RIGHT 180
OK STOPPED
OK TANK L:150 R:-100
STATUS Direction: FORWARD Speed: 200
ERROR Unknown command: X
```

The `arduino.js` module handles all serial communication and automatically parses responses.

## Troubleshooting

### "Arduino not connected" Error

**Check USB connection:**
```bash
arduino-cli board list
```

**Check port:**
```bash
ls -la /dev/tty*
```

**Verify firmware:**
```bash
bash ../upload-arduino.sh
```

**Set correct port (if different):**
```bash
export ARDUINO_PORT=/dev/ttyUSB1
npm start
```

### "Cannot find module 'serialport'"

Reinstall dependencies:
```bash
rm -rf node_modules package-lock.json
npm install
```

### Serial port permission denied

Add user to dialout group (already done by setup-rpi.sh, but if needed):
```bash
sudo usermod -a -G dialout $USER
# Log out and back in
```

### Connection drops after startup

- Check USB cable quality
- Verify Arduino has power
- Check Arduino IDE Serial Monitor at 9600 baud
- May need to reset Arduino: press reset button

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| ARDUINO_PORT | `/dev/ttyACM0` | Serial port for the Arduino |
| PORT | `3000` | HTTP server port |
| VIDEO_DEVICE | `/dev/video0` | V4L2 device for `/api/stream` |
| VIDEO_SIZE | `640x480` | Webcam capture resolution (must be a mode the camera supports) |
| VIDEO_FRAMERATE | `15` | Webcam framerate |

**Override at runtime:**
```bash
PORT=8080 ARDUINO_PORT=/dev/ttyACM1 VIDEO_SIZE=800x600 npm start
```

## Dependencies

System dependencies (besides Node):
- **ffmpeg** — used by `/api/stream` to read from the V4L2 device
- **v4l2** drivers (kernel) — typically present out of the box on Raspberry Pi OS

NPM dependencies are installed via `setup-backend.sh` / `npm install`.

---

See main README.md for full project documentation.
