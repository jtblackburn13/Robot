/**
 * Serial Communication Module
 * Handles connection and communication with Arduino via USB serial
 */

const SerialPort = require('serialport').SerialPort;
const { ReadlineParser } = require('@serialport/parser-readline');

class ArduinoSerial {
  constructor(port = '/dev/ttyUSB0', baudRate = 9600) {
    this.port = port;
    this.baudRate = baudRate;
    this.serialPort = null;
    this.parser = null;
    this.isConnected = false;
    this.commandQueue = [];
    this.lastStatus = {
      direction: 'STOPPED',
      speed: 0,
      connected: false
    };
  }

  /**
   * Connect to Arduino
   */
  async connect() {
    return new Promise((resolve, reject) => {
      try {
        this.serialPort = new SerialPort({
          path: this.port,
          baudRate: this.baudRate,
          autoOpen: false
        });

        this.parser = this.serialPort.pipe(new ReadlineParser({ delimiter: '\n' }));

        this.serialPort.on('open', () => {
          console.log(`✓ Connected to Arduino on ${this.port}`);
          this.isConnected = true;
          this.lastStatus.connected = true;
          // Request initial status
          this.sendCommand('?');
          resolve();
        });

        this.serialPort.on('error', (error) => {
          console.error(`✗ Serial port error: ${error.message}`);
          this.isConnected = false;
          this.lastStatus.connected = false;
          reject(error);
        });

        this.parser.on('data', (data) => {
          this.handleResponse(data);
        });

        this.serialPort.open((err) => {
          if (err) reject(err);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Disconnect from Arduino
   */
  disconnect() {
    if (this.serialPort && this.serialPort.isOpen) {
      this.serialPort.close();
      this.isConnected = false;
      this.lastStatus.connected = false;
      console.log('Disconnected from Arduino');
    }
  }

  /**
   * Send command to Arduino
   */
  sendCommand(command) {
    return new Promise((resolve, reject) => {
      if (!this.isConnected) {
        reject(new Error('Arduino not connected'));
        return;
      }

      try {
        this.serialPort.write(`${command}\n`, (err) => {
          if (err) {
            console.error(`✗ Write error: ${err.message}`);
            reject(err);
          } else {
            console.log(`→ Sent: ${command}`);
            resolve();
          }
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Handle responses from Arduino
   */
  handleResponse(data) {
    console.log(`← Received: ${data}`);

    // Parse status responses
    if (data.startsWith('STATUS')) {
      const match = data.match(/Direction: (\w+) Speed: (\d+)/);
      if (match) {
        this.lastStatus.direction = match[1];
        this.lastStatus.speed = parseInt(match[2]);
      }
    }
  }

  /**
   * Motor control commands
   */
  async moveForward(speed = 200) {
    return this.sendCommand(`F${Math.min(255, Math.max(0, speed))}`);
  }

  async moveBackward(speed = 200) {
    return this.sendCommand(`B${Math.min(255, Math.max(0, speed))}`);
  }

  async turnLeft(speed = 180) {
    return this.sendCommand(`L${Math.min(255, Math.max(0, speed))}`);
  }

  async turnRight(speed = 180) {
    return this.sendCommand(`R${Math.min(255, Math.max(0, speed))}`);
  }

  async stop() {
    return this.sendCommand('S');
  }

  async tankDrive(left, right) {
    const l = Math.max(-255, Math.min(255, Math.round(left)));
    const r = Math.max(-255, Math.min(255, Math.round(right)));
    return this.sendCommand(`T${l},${r}`);
  }

  async getStatus() {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.parser.off('data', handler);
        reject(new Error('Status request timeout'));
      }, 1000);

      const handler = (data) => {
        if (data.startsWith('STATUS')) {
          clearTimeout(timeout);
          this.parser.off('data', handler);
          resolve(this.lastStatus);
        }
      };

      this.parser.on('data', handler);
      this.sendCommand('?').catch((err) => {
        clearTimeout(timeout);
        this.parser.off('data', handler);
        reject(err);
      });
    });
  }

  /**
   * Get connection status
   */
  getConnectionStatus() {
    return {
      connected: this.isConnected,
      port: this.port,
      baudRate: this.baudRate,
      lastStatus: this.lastStatus
    };
  }
}

module.exports = ArduinoSerial;
