#!/bin/bash

##############################################################################
# Arduino Upload Script
#
# Compiles and uploads motor_control.ino to Arduino Uno
#
# Usage: bash upload-arduino.sh [PORT]
# Example: bash upload-arduino.sh /dev/ttyUSB0
#
# If PORT is not provided, script will attempt to auto-detect
##############################################################################

set -e

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

SKETCH="arduino/motor_control"
FQBN="arduino:avr:uno"

echo "=========================================="
echo "Arduino Motor Control - Upload Script"
echo "=========================================="
echo ""

# Check if sketch exists
if [ ! -e "$SKETCH" ]; then
    echo -e "${RED}✗ Error: $SKETCH not found!${NC}"
    echo "Run this script from the Robot directory."
    exit 1
fi

echo -e "${GREEN}✓ Found sketch: $SKETCH${NC}"
echo ""

# Determine port
PORT="$1"
if [ -z "$PORT" ]; then
    echo -e "${YELLOW}[1/3] Auto-detecting Arduino port...${NC}"
    PORT=$(arduino-cli board list | grep -oP '/dev/tty\S+' | head -1)
    
    if [ -z "$PORT" ]; then
        echo -e "${RED}✗ No Arduino detected!${NC}"
        echo "Please:"
        echo "  1. Connect Arduino Uno via USB"
        echo "  2. Run: bash upload-arduino.sh"
        echo ""
        echo "Or specify port manually:"
        echo "  bash upload-arduino.sh /dev/ttyUSB0"
        exit 1
    fi
fi

echo -e "${GREEN}✓ Using port: $PORT${NC}"
echo ""

# Step 2: Compile sketch
echo -e "${YELLOW}[2/3] Compiling sketch...${NC}"
arduino-cli compile --fqbn $FQBN "$SKETCH"
echo -e "${GREEN}✓ Compilation successful${NC}"
echo ""

# Step 3: Upload
echo -e "${YELLOW}[3/3] Uploading to Arduino...${NC}"
arduino-cli upload -p "$PORT" --fqbn $FQBN "$SKETCH"
echo ""

echo "=========================================="
echo -e "${GREEN}✓ Upload Complete!${NC}"
echo "=========================================="
echo ""
echo "Next steps:"
echo "  1. Connect Arduino to Raspberry Pi via USB (if not already)"
echo "  2. Run the backend server: cd Robot/backend && npm start"
echo "  3. Access the UI in your browser"
echo ""
