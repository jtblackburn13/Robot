# Arduino Motor Control Firmware

This directory contains the firmware for controlling 2 DC motors on an Arduino Uno via serial commands from the Raspberry Pi.

## Hardware Configuration

Designed for an **L298N dual H-bridge motor driver**. Each motor uses three control pins: one PWM (speed) plus two direction pins that together encode forward/backward/brake.

### Motor A (Left side)
- **ENA (PWM speed):** Arduino pin 9
- **IN1:** Arduino pin 8
- **IN2:** Arduino pin 7

### Motor B (Right side)
- **ENB (PWM speed):** Arduino pin 10
- **IN3:** Arduino pin 5
- **IN4:** Arduino pin 4

### Direction encoding (per motor)
| IN1/IN3 | IN2/IN4 | Behavior |
|---------|---------|----------|
| HIGH    | LOW     | Forward  |
| LOW     | HIGH    | Backward |
| LOW     | LOW     | Stop (coast) |

### Wiring

```
Arduino Pin 9  → L298N ENA   (Motor A speed)
Arduino Pin 8  → L298N IN1   (Motor A dir bit 1)
Arduino Pin 7  → L298N IN2   (Motor A dir bit 2)
Arduino Pin 5  → L298N IN3   (Motor B dir bit 1)
Arduino Pin 4  → L298N IN4   (Motor B dir bit 2)
Arduino Pin 10 → L298N ENB   (Motor B speed)
Arduino GND    → L298N GND   (common ground — required)

L298N +12V     → Battery +   (motor supply, 7–12V)
L298N GND      → Battery −   (also tied to Arduino GND)
L298N OUT1/2   → Motor A terminals
L298N OUT3/4   → Motor B terminals
```

### L298N jumper notes
- **ENA / ENB jumpers:** remove these — they tie the enable pins to +5V (always full speed) and prevent the Arduino's PWM from controlling speed.
- **5V regulator jumper:** leave installed if motor supply is ≤12V (the board outputs a regulated 5V you can optionally use to power the Arduino). Remove if motor supply >12V.
- **If a motor spins the wrong direction,** swap that motor's two wires at OUT1/OUT2 (or OUT3/OUT4) — easier than fighting it in code.

## Serial Protocol

The Arduino listens on **9600 baud** for commands.

### Command Format
All commands are single character followed by optional speed value (0-255):

| Command | Format    | Description                  | Example |
|---------|-----------|------------------------------|---------|
| Forward | `F<spd>`  | Move forward at speed        | `F200`  |
| Backward| `B<spd>`  | Move backward at speed       | `B150`  |
| Left    | `L<spd>`  | Turn left at speed           | `L180`  |
| Right   | `R<spd>`  | Turn right at speed          | `R180`  |
| Stop    | `S`       | Stop all motors              | `S`     |
| Status  | `?`       | Print current status         | `?`     |

### Response Format
The Arduino sends responses back via serial:

```
OK FORWARD 200      # Command accepted
OK BACKWARD 150
OK LEFT 180
OK RIGHT 180
OK STOPPED
STATUS Direction: FORWARD Speed: 200
ERROR Unknown command: X
```

## Setup Instructions

### 1. Compile and Upload from Raspberry Pi

```bash
# Setup Arduino CLI (one time)
bash setup-arduino.sh

# Connect Arduino via USB to RPi, then upload:
bash upload-arduino.sh
```

The script will auto-detect the USB port, compile, and upload.

### 2. Manual Upload (if auto-detect fails)

```bash
# List available ports
arduino-cli board list

# Upload to specific port
bash upload-arduino.sh /dev/ttyUSB0
```

### 3. Upload from Mac (alternative)

```bash
# Copy sketch folder to your Mac
scp -r pi@<rpi-ip>:~/Robot/arduino/motor_control .

# Upload using Arduino IDE or arduino-cli locally
arduino-cli compile --fqbn arduino:avr:uno motor_control
arduino-cli upload -p /dev/cu.usbserial-XXXXX --fqbn arduino:avr:uno motor_control
```

## Testing the Firmware

### Via Serial Monitor (Arduino IDE)
1. Connect Arduino to USB
2. Open Arduino IDE → Tools → Serial Monitor
3. Set baud rate to **9600**
4. Send commands: `F200`, `B150`, `S`, `?`

### Via RPi Terminal (after backend setup)
```bash
# Send command and read response (Arduino Uno typically appears as /dev/ttyACM0)
echo "F200" > /dev/ttyACM0
cat /dev/ttyACM0
```

## Troubleshooting

### Upload fails: "Device not found"
- Ensure Arduino is connected via USB
- Check: `arduino-cli board list`
- May need to add dialout permission: `sudo usermod -a -G dialout $USER`

### Arduino not responding to commands
- Check serial port: `ls -l /dev/tty*`
- Verify baud rate (should be 9600)
- Check motor driver connections
- Run status command: send `?`

### Motors not turning
- Check motor driver power supply (battery connected to L298N +12V/GND)
- Confirm Arduino GND is tied to L298N GND (common ground required)
- Confirm the ENA/ENB jumpers on the L298N are **removed** (otherwise PWM is bypassed)
- Verify PWM pins (9, 10) output voltage with a multimeter while a command is active
- Test direction pins (8, 7, 5, 4) with a multimeter — they should toggle HIGH/LOW per the encoding table above
- Check motor connections at OUT1/2 and OUT3/4

### One motor spins the wrong way
- Swap that motor's two wires at the L298N's OUT terminals (OUT1↔OUT2 or OUT3↔OUT4)

## Code Structure

### Main Functions
- `processCommand()` - Parse and execute incoming commands
- `moveForward()` / `moveBackward()` - Control both motors
- `turnLeft()` / `turnRight()` - Differential motor control
- `setMotor()` - Low-level PWM + direction control
- `printStatus()` - Report current motor state

### Pin Configuration
- ENA/ENB use `analogWrite()` for speed (0-255)
- IN1/IN2/IN3/IN4 use `digitalWrite()` to encode direction via H-bridge (see table above)

## Next Steps

1. Backend reads/writes to `/dev/ttyACM0` at 9600 baud (override with `ARDUINO_PORT` env var)
2. React UI sends commands via REST API
3. Backend translates API calls to serial commands

See `../backend/README.md` for backend integration.
