#!/bin/bash

##############################################################################
# Arduino Setup - Configure Arduino CLI and core libraries
#
# This script configures Arduino CLI for the Uno board
# Run after system setup (setup-rpi.sh)
#
# Usage: bash setup-arduino.sh
##############################################################################

set -e

echo "=========================================="
echo "Arduino Setup & Configuration"
echo "=========================================="
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Check if arduino-cli is installed
if ! command -v arduino-cli &> /dev/null; then
    echo -e "${RED}✗ Arduino CLI not found!${NC}"
    echo "Please run: bash setup-rpi.sh"
    exit 1
fi

echo -e "${GREEN}✓ Arduino CLI found: $(arduino-cli version)${NC}"
echo ""

# Step 1: Initialize Arduino CLI config
echo -e "${YELLOW}[1/3] Initializing Arduino CLI configuration...${NC}"
arduino-cli config init --overwrite
echo -e "${GREEN}✓ Config initialized${NC}"
echo ""

# Step 2: Install Arduino AVR core (for Uno)
echo -e "${YELLOW}[2/3] Installing Arduino AVR core (Uno)...${NC}"
echo "This may take a minute..."
arduino-cli core install arduino:avr
echo -e "${GREEN}✓ Arduino AVR core installed${NC}"
echo ""

# Step 3: List available boards
echo -e "${YELLOW}[3/3] Detecting connected boards...${NC}"
echo "Connect your Arduino Uno via USB and try again if no boards appear."
echo ""
arduino-cli board list
echo ""

echo "=========================================="
echo -e "${GREEN}✓ Arduino Setup Complete!${NC}"
echo "=========================================="
echo ""
echo "To upload motor_control.ino:"
echo "  1. Connect Arduino Uno via USB to Raspberry Pi"
echo "  2. Run: bash upload-arduino.sh"
echo ""
