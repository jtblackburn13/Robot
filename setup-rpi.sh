#!/bin/bash

##############################################################################
# Raspberry Pi 5 Robot Project - System Setup Script
# 
# This script installs all system-level dependencies needed for the robot
# control project (Node.js, build tools, USB/serial libraries, etc.)
#
# Usage: bash setup-rpi.sh [--with-arduino]
#   --with-arduino : Also install Arduino IDE
##############################################################################

set -e  # Exit on any error

echo "=========================================="
echo "Raspberry Pi 5 Robot Project - Setup"
echo "=========================================="
echo ""

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running on Raspberry Pi
if ! grep -q "Raspberry Pi" /proc/device-tree/model 2>/dev/null; then
    echo -e "${YELLOW}Warning: This doesn't appear to be a Raspberry Pi${NC}"
    echo "Continuing anyway..."
fi

# Parse command line arguments
INSTALL_ARDUINO=0
if [[ "$1" == "--with-arduino" ]]; then
    INSTALL_ARDUINO=1
    echo -e "${GREEN}Arduino IDE will be installed${NC}"
fi
echo ""

# Step 1: Update package manager
echo -e "${YELLOW}[1/5] Updating package manager...${NC}"
sudo apt update
sudo apt upgrade -y
echo -e "${GREEN}✓ Package manager updated${NC}"
echo ""

# Step 2: Install Node.js 20 LTS
echo -e "${YELLOW}[2/5] Installing Node.js 20 LTS...${NC}"
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt install -y nodejs
    echo -e "${GREEN}✓ Node.js installed: $(node --version)${NC}"
else
    echo -e "${GREEN}✓ Node.js already installed: $(node --version)${NC}"
fi
echo -e "${GREEN}✓ npm version: $(npm --version)${NC}"
echo ""

# Step 3: Install build tools
echo -e "${YELLOW}[3/5] Installing build tools (build-essential, python3, git)...${NC}"
sudo apt install -y build-essential python3 git
echo -e "${GREEN}✓ Build tools installed${NC}"
echo ""

# Step 4: Install USB/Serial libraries
echo -e "${YELLOW}[4/5] Installing USB/Serial development libraries...${NC}"
sudo apt install -y libusb-1.0-0-dev libudev-dev
echo -e "${GREEN}✓ USB/Serial libraries installed${NC}"
echo ""

# Step 5: Install Arduino CLI (for uploading code via SSH)
echo -e "${YELLOW}[5/6] Installing Arduino CLI...${NC}"
if ! command -v arduino-cli &> /dev/null; then
    curl -fsSL https://raw.githubusercontent.com/arduino/arduino-cli/master/install.sh | sh
    # Move to PATH
    sudo mv ~/bin/arduino-cli /usr/local/bin/
    echo -e "${GREEN}✓ Arduino CLI installed: $(arduino-cli version)${NC}"
else
    echo -e "${GREEN}✓ Arduino CLI already installed: $(arduino-cli version)${NC}"
fi
echo ""

# Step 6: Optional Arduino IDE (GUI)
if [ $INSTALL_ARDUINO -eq 1 ]; then
    echo -e "${YELLOW}[6/6] Installing Arduino IDE...${NC}"
    sudo apt install -y arduino
    echo -e "${GREEN}✓ Arduino IDE installed${NC}"
else
    echo -e "${YELLOW}[6/6] Skipping Arduino IDE (use --with-arduino to install)${NC}"
fi
echo ""

# Step 7: Add user to dialout group (for serial port access)
echo -e "${YELLOW}[EXTRA] Adding user to dialout group for serial port access...${NC}"
sudo usermod -a -G dialout $USER
echo -e "${GREEN}✓ User added to dialout group${NC}"
echo -e "${YELLOW}   Note: You must log out and back in for group changes to take effect${NC}"
echo ""

echo "=========================================="
echo -e "${GREEN}✓ Setup Complete!${NC}"
echo "=========================================="
echo ""
echo "Summary:"
echo "  - Node.js $(node --version)"
echo "  - npm $(npm --version)"
echo "  - Build tools: build-essential, python3, git"
echo "  - USB/Serial libraries: libusb-1.0-0-dev, libudev-dev"
echo "  - Arduino CLI: $(arduino-cli version)"
if [ $INSTALL_ARDUINO -eq 1 ]; then
    echo "  - Arduino IDE installed"
fi
echo ""
echo "Next steps:"
echo "  1. Log out and back in to activate dialout group permissions"
echo "  2. Run: ./setup-backend.sh"
echo "  3. Run: ./setup-frontend.sh"
echo ""
