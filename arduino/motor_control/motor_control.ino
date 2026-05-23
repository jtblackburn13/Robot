/*
 * Robot Motor Control Firmware
 * 
 * Controls 2 DC motors via PWM pins on Arduino Uno
 * Receives commands via serial (USB) from Raspberry Pi
 * 
 * Motor 1: PWM on pin 9, Direction on pin 8
 * Motor 2: PWM on pin 10, Direction on pin 5
 * 
 * Serial Commands:
 *   F<speed> - Forward (0-255)
 *   B<speed> - Backward (0-255)
 *   L<speed> - Left (0-255)
 *   R<speed> - Right (0-255)
 *   S            - Stop
 *   T<l>,<r>     - Tank drive (signed PWM per motor, e.g. T150,-100)
 *   ?            - Get status
 */

// Motor A (L298N: ENA, IN1, IN2)
#define MOTOR1_PWM 9      // ENA — PWM speed
#define MOTOR1_IN1 8      // IN1
#define MOTOR1_IN2 7      // IN2

// Motor B (L298N: ENB, IN3, IN4)
#define MOTOR2_PWM 10     // ENB — PWM speed
#define MOTOR2_IN1 5      // IN3
#define MOTOR2_IN2 4      // IN4

// Direction values
#define FORWARD 1
#define BACKWARD -1
#define STOP 0

// Status variables
int currentSpeed = 0;
String currentDirection = "STOPPED";

void setup() {
  // Initialize serial communication (9600 baud)
  Serial.begin(9600);
  
  // Configure motor pins as outputs
  pinMode(MOTOR1_PWM, OUTPUT);
  pinMode(MOTOR1_IN1, OUTPUT);
  pinMode(MOTOR1_IN2, OUTPUT);
  pinMode(MOTOR2_PWM, OUTPUT);
  pinMode(MOTOR2_IN1, OUTPUT);
  pinMode(MOTOR2_IN2, OUTPUT);
  
  // Start with motors stopped
  stopMotors();
  
  Serial.println("Robot Motor Control Ready");
  Serial.println("Send commands: F<0-255>, B<0-255>, L<0-255>, R<0-255>, S, ?");
}

void loop() {
  // Check for incoming serial data
  if (Serial.available() > 0) {
    String command = Serial.readStringUntil('\n');
    command.trim();
    
    if (command.length() > 0) {
      processCommand(command);
    }
  }
}

/**
 * Process incoming serial commands
 */
void processCommand(String cmd) {
  char action = cmd.charAt(0);
  
  switch (action) {
    case 'F':  // Forward
      {
        int speed = extractSpeed(cmd);
        moveForward(speed);
        Serial.print("OK FORWARD ");
        Serial.println(speed);
      }
      break;
      
    case 'B':  // Backward
      {
        int speed = extractSpeed(cmd);
        moveBackward(speed);
        Serial.print("OK BACKWARD ");
        Serial.println(speed);
      }
      break;
      
    case 'L':  // Left (Motor 1 forward, Motor 2 stop/backward)
      {
        int speed = extractSpeed(cmd);
        turnLeft(speed);
        Serial.print("OK LEFT ");
        Serial.println(speed);
      }
      break;
      
    case 'R':  // Right (Motor 1 stop/backward, Motor 2 forward)
      {
        int speed = extractSpeed(cmd);
        turnRight(speed);
        Serial.print("OK RIGHT ");
        Serial.println(speed);
      }
      break;
      
    case 'S':  // Stop
      stopMotors();
      Serial.println("OK STOPPED");
      break;

    case 'T':  // Tank drive: T<left>,<right>
      {
        int commaIdx = cmd.indexOf(',');
        if (commaIdx < 2) {
          Serial.println("ERROR Tank command requires T<left>,<right>");
          break;
        }
        int leftSpeed = cmd.substring(1, commaIdx).toInt();
        int rightSpeed = cmd.substring(commaIdx + 1).toInt();
        tankDrive(leftSpeed, rightSpeed);
        Serial.print("OK TANK L:");
        Serial.print(leftSpeed);
        Serial.print(" R:");
        Serial.println(rightSpeed);
      }
      break;

    case '?':  // Status
      printStatus();
      break;
      
    default:
      Serial.print("ERROR Unknown command: ");
      Serial.println(cmd);
  }
}

/**
 * Extract speed value from command (e.g., "F200" -> 200)
 */
int extractSpeed(String cmd) {
  if (cmd.length() > 1) {
    String speedStr = cmd.substring(1);
    int speed = speedStr.toInt();
    // Clamp to valid PWM range (0-255)
    return constrain(speed, 0, 255);
  }
  return 128;  // Default to half speed
}

/**
 * Move both motors forward at specified speed
 */
void moveForward(int speed) {
  setMotor1(FORWARD, speed);
  setMotor2(FORWARD, speed);
  currentSpeed = speed;
  currentDirection = "FORWARD";
}

/**
 * Move both motors backward at specified speed
 */
void moveBackward(int speed) {
  setMotor1(BACKWARD, speed);
  setMotor2(BACKWARD, speed);
  currentSpeed = speed;
  currentDirection = "BACKWARD";
}

/**
 * Turn left: Motor 1 forward, Motor 2 reduced/stopped
 */
void turnLeft(int speed) {
  setMotor1(FORWARD, speed);
  setMotor2(FORWARD, speed / 2);  // Slower on right side
  currentSpeed = speed;
  currentDirection = "LEFT";
}

/**
 * Turn right: Motor 2 forward, Motor 1 reduced/stopped
 */
void turnRight(int speed) {
  setMotor1(FORWARD, speed / 2);  // Slower on left side
  setMotor2(FORWARD, speed);
  currentSpeed = speed;
  currentDirection = "RIGHT";
}

/**
 * Tank drive: independent signed speed per motor (-255..255)
 * Positive = forward, negative = backward, 0 = stop
 */
void tankDrive(int leftSpeed, int rightSpeed) {
  leftSpeed = constrain(leftSpeed, -255, 255);
  rightSpeed = constrain(rightSpeed, -255, 255);

  if (leftSpeed > 0)       setMotor1(FORWARD, leftSpeed);
  else if (leftSpeed < 0)  setMotor1(BACKWARD, -leftSpeed);
  else                     setMotor1(STOP, 0);

  if (rightSpeed > 0)      setMotor2(FORWARD, rightSpeed);
  else if (rightSpeed < 0) setMotor2(BACKWARD, -rightSpeed);
  else                     setMotor2(STOP, 0);

  currentSpeed = max(abs(leftSpeed), abs(rightSpeed));
  if (leftSpeed == 0 && rightSpeed == 0)         currentDirection = "STOPPED";
  else if (leftSpeed == rightSpeed && leftSpeed > 0)  currentDirection = "FORWARD";
  else if (leftSpeed == rightSpeed && leftSpeed < 0)  currentDirection = "BACKWARD";
  else if (leftSpeed == -rightSpeed && leftSpeed < 0) currentDirection = "LEFT";
  else if (leftSpeed == -rightSpeed && leftSpeed > 0) currentDirection = "RIGHT";
  else                                                currentDirection = "MOVING";
}

/**
 * Stop all motors
 */
void stopMotors() {
  setMotor1(STOP, 0);
  setMotor2(STOP, 0);
  currentSpeed = 0;
  currentDirection = "STOPPED";
}

/**
 * Control individual motor
 */
void setMotor(int pwmPin, int in1Pin, int in2Pin, int direction, int speed) {
  if (direction == FORWARD) {
    digitalWrite(in1Pin, HIGH);
    digitalWrite(in2Pin, LOW);
  } else if (direction == BACKWARD) {
    digitalWrite(in1Pin, LOW);
    digitalWrite(in2Pin, HIGH);
  } else {
    digitalWrite(in1Pin, LOW);
    digitalWrite(in2Pin, LOW);
  }
  analogWrite(pwmPin, speed);
}

void setMotor1(int direction, int speed) {
  setMotor(MOTOR1_PWM, MOTOR1_IN1, MOTOR1_IN2, direction, speed);
}

void setMotor2(int direction, int speed) {
  setMotor(MOTOR2_PWM, MOTOR2_IN1, MOTOR2_IN2, direction, speed);
}

/**
 * Print current status
 */
void printStatus() {
  Serial.print("STATUS Direction: ");
  Serial.print(currentDirection);
  Serial.print(" Speed: ");
  Serial.println(currentSpeed);
}
