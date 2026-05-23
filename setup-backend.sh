#!/bin/bash

##############################################################################
# Robot Backend - Node.js Setup Script
#
# Sets up the Express backend with all necessary npm dependencies
#
# Usage: bash setup-backend.sh
##############################################################################

set -e

echo "=========================================="
echo "Robot Backend Setup"
echo "=========================================="
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check if we're in the Robot directory
if [ ! -d "Robot" ]; then
    echo "This script must be run from the parent directory of Robot/"
    exit 1
fi

# Create backend directory if it doesn't exist
if [ ! -d "Robot/backend" ]; then
    mkdir -p Robot/backend
    echo -e "${GREEN}✓ Created Robot/backend directory${NC}"
fi

cd Robot/backend

# Initialize npm project if needed
if [ ! -f "package.json" ]; then
    echo -e "${YELLOW}Initializing Node.js project...${NC}"
    npm init -y
    echo -e "${GREEN}✓ package.json created${NC}"
fi

echo ""
echo -e "${YELLOW}Installing backend dependencies...${NC}"
echo "This may take a few minutes (serialport needs to compile)..."
echo ""

# Install production dependencies
npm install express serialport socket.io dotenv cors

# Install dev dependencies
npm install --save-dev nodemon

echo ""
echo -e "${GREEN}✓ Backend setup complete!${NC}"
echo ""
echo "Dependencies installed:"
npm list --depth=0
echo ""
echo "Next: Run 'npm start' to launch the server"
