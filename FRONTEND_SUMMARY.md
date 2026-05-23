# Frontend Summary

React + Vite UI. Full-screen webcam stream as the background, with a translucent draggable joystick overlay in the bottom-right corner.

## Components

| File | Purpose |
|---|---|
| `src/App.jsx` | Layout, joystick → tank-drive math, REST calls |
| `src/components/Joystick.jsx` | Touch/mouse joystick widget (Pointer Events) |
| `src/components/VideoStream.jsx` | `<img src="/api/stream">` with reconnect fallback |
| `vite.config.js` | Dev proxy: `/api/*` → `http://localhost:3000` |

## UI Layout

```
┌─────────────────────────────────────────┐
│                                         │
│         WEBCAM STREAM (background)      │
│         object-fit: contain             │
│                                         │
│                                         │
│                                         │
│                              ┌──────┐   │
│                              │  o   │   │ ← joystick
│                              │      │   │   (translucent
│                              └──────┘   │    overlay)
└─────────────────────────────────────────┘
```

No header, footer, or status panel — the video is the entire background, joystick floats on top.

## Joystick → Tank Drive Math

The joystick reports `(normX, normY)` in `[-1, 1]`, where `+y` is up (forward) and `+x` is right.

```js
let left  = normY + normX
let right = normY - normX
const mag = Math.max(|left|, |right|)
if (mag > 1) { left /= mag; right /= mag }
POST /api/motor/tank?left=<left*255>&right=<right*255>
```

This gives natural differential drive:
- Stick up → both motors forward
- Stick down → both motors backward
- Stick right → pivot in place (left motor forward, right motor backward)
- Stick up-right → arcing turn (left full, right reduced)

Updates throttled to ~20 Hz in the joystick (`SEND_INTERVAL_MS = 50`), plus an in-flight guard in `App.jsx` so the backend doesn't get a queue of stale commands.

## Video Stream

`<img src="/api/stream?t=<cacheKey>">` consumes the backend's `multipart/x-mixed-replace` MJPEG stream. The cache-busting query param lets the user "Reconnect" cleanly. Unmount clears `img.src` to close the multipart connection.

## Styling

- Joystick uses `backdrop-filter: blur(4px)` for a frosted-glass effect over the video — graceful degrade to translucent on browsers without backdrop-filter support
- Joystick knob is bright white (85% opacity) so it stays visible against any video content
- Full viewport layout: `html`, `body`, `#root` all 100% × 100%, no scrolling

## Development

```bash
cd Robot/frontend
npm run dev
# Vite on http://localhost:5173 (proxies /api → :3000)
```

## Production Build

```bash
npm run build
cp -r dist/* ../backend/public/
# Then visit http://<rpi-ip>:3000
```

## Browser Support

- Pointer Events: Chromium 55+, Firefox 59+, Safari 13+
- `backdrop-filter`: Chromium 76+, Safari 9+, Firefox 103+
- MJPEG multipart in `<img>`: all evergreen browsers, mobile Safari, mobile Chrome
