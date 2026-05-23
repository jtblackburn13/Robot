# Robot Frontend - React UI

React + Vite UI for driving the robot. Full-screen webcam stream with a translucent joystick overlay.

## UI

- **Background**: live MJPEG webcam feed (`<img src="/api/stream">`), letterboxed (`object-fit: contain`)
- **Foreground**: translucent joystick fixed to the bottom-right corner. Drag = drive. Release = stop.
- Mouse + touch supported via the Pointer Events API.

## Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── Joystick.jsx         # Touch/mouse joystick widget
│   │   ├── Joystick.css
│   │   ├── VideoStream.jsx      # MJPEG <img> with reconnect fallback
│   │   └── VideoStream.css
│   ├── App.jsx                  # Layout + tank-drive math + API calls
│   ├── App.css
│   ├── main.jsx                 # Entry point
│   └── index.css
├── index.html
├── vite.config.js               # Dev proxy: /api → http://localhost:3000
└── package.json
```

## Components

### Joystick

Translucent draggable knob inside a circular pad. Captures pointer (mouse or touch), reports the knob's position (x, y) normalized to `[-1, 1]` via callbacks.

**Props:**
- `onMove(normX, normY)` — fired during drag, throttled to ~20 Hz (50 ms)
- `onStop()` — fired on pointer up / cancel / leave; the knob also snaps back to center
- `size` — pad diameter in pixels (default `260`; the layout passes `130`)

The Y axis is flipped so "up" = positive (forward).

### VideoStream

Renders `<img src="/api/stream?t=<cachekey>">`. On error, shows a "Stream unavailable" fallback with a "Reconnect" button (regenerates the cache-busting key). On unmount, clears `src` to force the browser to close the multipart connection.

## App.jsx — Differential Drive Math

The joystick reports `(normX, normY) ∈ [-1, 1]`. We translate to left/right wheel speeds:

```js
let left  = normY + normX   // forward + right-turn contribution
let right = normY - normX
const mag = Math.max(|left|, |right|)
if (mag > 1) {              // renormalize so neither exceeds ±1
  left  /= mag
  right /= mag
}
const leftPwm  = Math.round(left * 255)
const rightPwm = Math.round(right * 255)
```

Then `POST /api/motor/tank?left=…&right=…`. An in-flight flag drops overlapping sends so the API can't get backed up.

## Development

```bash
cd Robot/frontend
npm run dev
# Vite dev server on http://localhost:5173
# /api/* is proxied to http://localhost:3000 (backend)
```

Backend must be running for the joystick / status / stream to work — see `Robot/backend/README.md`.

Vite hot-reloads on file edits.

## Building for Production

```bash
npm run build
# Outputs to dist/
```

To serve the built UI from the backend instead of Vite:

```bash
cp -r dist/* ../backend/public/
# Then visit http://<rpi-ip>:3000
```

## API Endpoints Used

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/motor/tank?left=…&right=…` | POST | Joystick drag updates |
| `/api/motor/stop` | POST | Joystick release |
| `/api/stream` | GET | MJPEG webcam feed |

The legacy `/api/motor/{forward,backward,left,right,speed}` endpoints still exist server-side but aren't used by the joystick UI.

## Browser Support

- Pointer Events: Chromium 55+, Firefox 59+, Safari 13+
- `backdrop-filter` (used for the joystick's glass effect): Chromium 76+, Safari 9+, Firefox 103+
- MJPEG `multipart/x-mixed-replace` in `<img>`: all evergreen browsers, mobile Safari, mobile Chrome

## Troubleshooting

**Joystick doesn't move anything**
- Confirm the backend is up: `curl http://localhost:3000/api/health`
- Open DevTools → Network and check the `/api/motor/tank?…` requests for a 2xx response

**Stream shows "Stream unavailable"**
- Only one `/api/stream` consumer is allowed at a time (the V4L2 device only opens for one reader). Close any other tabs / connections, then click "Reconnect"
- Check the backend logs for ffmpeg errors

**No video on phone but joystick works**
- Some routers block device-to-device traffic on the guest SSID — connect both devices to the main SSID
- Verify the phone can reach the backend: `http://<rpi-ip>:3000/api/health` in mobile browser
