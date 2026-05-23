/**
 * Robot Control Server
 * 
 * Express server that:
 * - Connects to Arduino via USB serial
 * - Provides REST API for motor control
 * - Serves React frontend
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const { spawn } = require('child_process');
require('dotenv').config();

const ArduinoSerial = require('./arduino');

const VIDEO_DEVICE = process.env.VIDEO_DEVICE || '/dev/video0';
const VIDEO_SIZE = process.env.VIDEO_SIZE || '640x480';
const VIDEO_FRAMERATE = process.env.VIDEO_FRAMERATE || '15';

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;
const ARDUINO_PORT = process.env.ARDUINO_PORT || '/dev/ttyUSB0';

// Initialize Arduino serial connection
let arduino = null;

// ============================================================================
// MIDDLEWARE
// ============================================================================

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Send standardized API response
 */
function sendResponse(res, success, message, data = {}) {
  res.json({
    success,
    message,
    timestamp: new Date().toISOString(),
    ...data
  });
}

/**
 * Error handler middleware
 */
function handleError(res, error) {
  console.error(`Error: ${error.message}`);
  sendResponse(res, false, error.message, { error: error.message });
}

// ============================================================================
// HEALTH & STATUS ROUTES
// ============================================================================

/**
 * GET /api/health - Server health check
 */
app.get('/api/health', (req, res) => {
  const status = arduino ? arduino.getConnectionStatus() : { connected: false };
  sendResponse(res, true, 'Server is running', { status });
});

/**
 * GET /api/status - Get current robot/motor status
 */
app.get('/api/status', async (req, res) => {
  try {
    if (!arduino || !arduino.isConnected) {
      return sendResponse(res, false, 'Arduino not connected');
    }

    const status = await arduino.getStatus();
    sendResponse(res, true, 'Status retrieved', { motor: status });
  } catch (error) {
    handleError(res, error);
  }
});

// ============================================================================
// MOTOR CONTROL ROUTES
// ============================================================================

/**
 * POST /api/motor/forward - Move forward
 * Query params: speed (0-255, default 200)
 */
app.post('/api/motor/forward', async (req, res) => {
  try {
    if (!arduino || !arduino.isConnected) {
      return sendResponse(res, false, 'Arduino not connected');
    }

    const speed = parseInt(req.query.speed) || 200;
    await arduino.moveForward(speed);
    const status = await arduino.getStatus();
    sendResponse(res, true, `Moving forward at speed ${speed}`, { motor: status });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/motor/backward - Move backward
 * Query params: speed (0-255, default 200)
 */
app.post('/api/motor/backward', async (req, res) => {
  try {
    if (!arduino || !arduino.isConnected) {
      return sendResponse(res, false, 'Arduino not connected');
    }

    const speed = parseInt(req.query.speed) || 200;
    await arduino.moveBackward(speed);
    const status = await arduino.getStatus();
    sendResponse(res, true, `Moving backward at speed ${speed}`, { motor: status });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/motor/left - Turn left
 * Query params: speed (0-255, default 180)
 */
app.post('/api/motor/left', async (req, res) => {
  try {
    if (!arduino || !arduino.isConnected) {
      return sendResponse(res, false, 'Arduino not connected');
    }

    const speed = parseInt(req.query.speed) || 180;
    await arduino.turnLeft(speed);
    const status = await arduino.getStatus();
    sendResponse(res, true, `Turning left at speed ${speed}`, { motor: status });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/motor/right - Turn right
 * Query params: speed (0-255, default 180)
 */
app.post('/api/motor/right', async (req, res) => {
  try {
    if (!arduino || !arduino.isConnected) {
      return sendResponse(res, false, 'Arduino not connected');
    }

    const speed = parseInt(req.query.speed) || 180;
    await arduino.turnRight(speed);
    const status = await arduino.getStatus();
    sendResponse(res, true, `Turning right at speed ${speed}`, { motor: status });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/motor/stop - Stop all motors
 */
app.post('/api/motor/stop', async (req, res) => {
  try {
    if (!arduino || !arduino.isConnected) {
      return sendResponse(res, false, 'Arduino not connected');
    }

    await arduino.stop();
    const status = await arduino.getStatus();
    sendResponse(res, true, 'Motors stopped', { motor: status });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/motor/tank - Independent per-motor signed PWM
 * Query params: left (-255..255), right (-255..255)
 */
app.post('/api/motor/tank', async (req, res) => {
  try {
    if (!arduino || !arduino.isConnected) {
      return sendResponse(res, false, 'Arduino not connected');
    }

    const left = parseInt(req.query.left);
    const right = parseInt(req.query.right);
    if (isNaN(left) || isNaN(right)) {
      return sendResponse(res, false, 'left and right query params required (-255..255)');
    }

    await arduino.tankDrive(left, right);
    sendResponse(res, true, `Tank L=${left} R=${right}`);
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * POST /api/motor/speed - Set motor speed for all motors
 * Body: { speed: 0-255 }
 */
app.post('/api/motor/speed', async (req, res) => {
  try {
    if (!arduino || !arduino.isConnected) {
      return sendResponse(res, false, 'Arduino not connected');
    }

    const { speed, direction = 'forward' } = req.body;
    
    if (speed === undefined) {
      return sendResponse(res, false, 'Speed parameter required');
    }

    let command;
    switch (direction.toLowerCase()) {
      case 'backward':
        command = arduino.moveBackward(speed);
        break;
      case 'left':
        command = arduino.turnLeft(speed);
        break;
      case 'right':
        command = arduino.turnRight(speed);
        break;
      default:
        command = arduino.moveForward(speed);
    }

    await command;
    const status = await arduino.getStatus();
    sendResponse(res, true, `Set speed to ${speed} (${direction})`, { motor: status });
  } catch (error) {
    handleError(res, error);
  }
});

// ============================================================================
// VIDEO STREAMING (MJPEG passthrough from USB webcam)
// ============================================================================

/**
 * GET /api/stream - MJPEG video stream from the USB webcam.
 *
 * Spawns ffmpeg per request (passthrough, no transcoding) and emits
 * multipart/x-mixed-replace JPEG frames that an <img> tag can render.
 * Only one viewer at a time (the V4L2 device allows a single reader).
 */
app.get('/api/stream', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'multipart/x-mixed-replace; boundary=frame',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    Pragma: 'no-cache',
    Connection: 'close',
  });

  const ffmpeg = spawn('ffmpeg', [
    '-f', 'v4l2',
    '-input_format', 'mjpeg',
    '-video_size', VIDEO_SIZE,
    '-framerate', VIDEO_FRAMERATE,
    '-i', VIDEO_DEVICE,
    '-c:v', 'copy',
    '-f', 'mjpeg',
    '-',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const SOI = Buffer.from([0xff, 0xd8]);
  const EOI = Buffer.from([0xff, 0xd9]);
  let buffer = Buffer.alloc(0);

  ffmpeg.stdout.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (true) {
      const start = buffer.indexOf(SOI);
      if (start < 0) {
        buffer = Buffer.alloc(0);
        break;
      }
      const end = buffer.indexOf(EOI, start + 2);
      if (end < 0) {
        if (start > 0) buffer = buffer.slice(start);
        break;
      }
      const frame = buffer.slice(start, end + 2);
      buffer = buffer.slice(end + 2);

      if (res.writableEnded) break;
      res.write(`--frame\r\nContent-Type: image/jpeg\r\nContent-Length: ${frame.length}\r\n\r\n`);
      res.write(frame);
      res.write('\r\n');
    }
  });

  ffmpeg.stderr.on('data', (data) => {
    const msg = data.toString();
    if (/error|Error|failed|No such/i.test(msg)) {
      console.error('[ffmpeg]', msg.trim());
    }
  });

  const cleanup = () => {
    if (!ffmpeg.killed) ffmpeg.kill('SIGKILL');
  };
  req.on('close', cleanup);
  req.on('error', cleanup);
  ffmpeg.on('exit', () => {
    try { res.end(); } catch (e) { /* response already closed */ }
  });
});

// ============================================================================
// SERVE REACT FRONTEND
// ============================================================================

/**
 * Serve React build files from public directory
 */
app.use(express.static(path.join(__dirname, 'public')));

/**
 * Fallback to index.html for React Router
 */
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ============================================================================
// ERROR HANDLING
// ============================================================================

/**
 * 404 handler
 */
app.use((req, res) => {
  sendResponse(res, false, 'Route not found', { path: req.path });
});

/**
 * Global error handler
 */
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  sendResponse(res, false, 'Internal server error', { error: err.message });
});

// ============================================================================
// SERVER STARTUP
// ============================================================================

/**
 * Initialize server and Arduino connection
 */
async function start() {
  try {
    // Connect to Arduino
    console.log(`\n🤖 Robot Control Server Starting...`);
    console.log(`Connecting to Arduino on ${ARDUINO_PORT}...\n`);
    
    arduino = new ArduinoSerial(ARDUINO_PORT);
    await arduino.connect();

    // Start Express server
    app.listen(PORT, () => {
      console.log(`✓ Server running on http://localhost:${PORT}`);
      console.log(`✓ API docs: http://localhost:${PORT}/api/docs`);
      console.log('\n📡 Motor Control API Ready:');
      console.log('  POST /api/motor/forward?speed=200');
      console.log('  POST /api/motor/backward?speed=200');
      console.log('  POST /api/motor/left?speed=180');
      console.log('  POST /api/motor/right?speed=180');
      console.log('  POST /api/motor/stop');
      console.log('  GET  /api/status');
      console.log('  GET  /api/health\n');
    });
  } catch (error) {
    console.error(`✗ Failed to start server: ${error.message}`);
    console.error('\nTroubleshooting:');
    console.error('  1. Ensure Arduino Uno is connected via USB');
    console.error('  2. Check port: arduino-cli board list');
    console.error('  3. Set ARDUINO_PORT: export ARDUINO_PORT=/dev/ttyUSB0');
    console.error('  4. Verify firmware uploaded: bash upload-arduino.sh\n');
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\nShutting down gracefully...');
  if (arduino) {
    arduino.disconnect();
  }
  process.exit(0);
});

// Start the server
start();
