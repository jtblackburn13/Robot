# Backend Summary

Express server on the Raspberry Pi that bridges the React UI to the Arduino motor controller and exposes the USB webcam stream.

## Architecture

```
React UI (http://<rpi>:5173 dev, :3000 prod)
        │
        ▼
Express on :3000
        │
        ├── /api/motor/* ───► ArduinoSerial (arduino.js)
        │                            │
        │                            ▼
        │                     /dev/ttyACM0 @ 9600 baud
        │                            │
        │                            ▼
        │                     Arduino Uno → L298N → motors
        │
        └── /api/stream ────► spawn('ffmpeg', ['-f', 'v4l2', '-i', '/dev/video0', ...])
                                     │
                                     ▼
                              MJPEG passthrough → multipart/x-mixed-replace
```

## Files

| File | Purpose |
|---|---|
| `server.js` | Express app, REST endpoints, MJPEG stream endpoint, static file serving |
| `arduino.js` | ArduinoSerial class — opens the serial port, sends commands, parses responses, async `getStatus()` that waits for the actual STATUS line |
| `.env.example` | Template for env var overrides |
| `test-api.sh` | Curl-based smoke script |

## Endpoints

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/health` | GET | Server + Arduino connection state |
| `/api/status` | GET | Current motor direction/speed |
| `/api/motor/forward` | POST | High-level command, `?speed=` query |
| `/api/motor/backward` | POST | High-level command |
| `/api/motor/left` | POST | Arcing turn (one motor half speed) |
| `/api/motor/right` | POST | Arcing turn |
| `/api/motor/stop` | POST | Stop both motors |
| `/api/motor/tank` | POST | Signed PWM per motor, `?left=&right=`, used by joystick |
| `/api/motor/speed` | POST | Legacy: speed + direction via JSON body |
| `/api/stream` | GET | MJPEG webcam feed (one viewer at a time) |

## Serial Protocol

Commands sent over USB at 9600 baud to the Arduino:

```
F<speed>          Forward
B<speed>          Backward
L<speed>          Turn left (one motor at half speed)
R<speed>          Turn right
S                 Stop
T<left>,<right>   Tank drive — signed PWM per motor
?                 Request status
```

Arduino responds with `OK <COMMAND> ...` for each command and `STATUS Direction: <X> Speed: <Y>` when queried.

## Env Vars

| Var | Default | Notes |
|---|---|---|
| `ARDUINO_PORT` | `/dev/ttyACM0` | Arduino Uno typically appears here, not ttyUSB0 |
| `PORT` | `3000` | HTTP server |
| `VIDEO_DEVICE` | `/dev/video0` | V4L2 source for `/api/stream` |
| `VIDEO_SIZE` | `640x480` | Must match a camera-supported mode |
| `VIDEO_FRAMERATE` | `15` | |

## System Dependencies

- Node 20+ (installed by `setup-rpi.sh`)
- `ffmpeg` (used by the stream endpoint)
- User must be in the `dialout` group for serial port access

## Known Limitations

- **Single webcam viewer** — `/dev/video0` only accepts one reader; second `<img src="/api/stream">` will fail until the first disconnects.
- **`/api/motor/speed`** is the original endpoint — kept for backward compatibility, but the joystick uses `/api/motor/tank`.
