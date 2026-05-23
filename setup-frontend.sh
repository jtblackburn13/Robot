#!/bin/bash

##############################################################################
# Robot Frontend - React/Vite Setup Script
#
# Sets up the React frontend with Vite build tool
#
# Usage: bash setup-frontend.sh
##############################################################################

set -e

echo "=========================================="
echo "Robot Frontend Setup"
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

# Create frontend directory if it doesn't exist
if [ ! -d "Robot/frontend" ]; then
    mkdir -p Robot/frontend
    echo -e "${GREEN}✓ Created Robot/frontend directory${NC}"
fi

echo ""
echo -e "${YELLOW}Creating React app with Vite...${NC}"
cd Robot/frontend

# Initialize Vite React project (non-interactive)
if [ ! -f "package.json" ]; then
    npm create vite@latest . -- --template react
    echo -e "${GREEN}✓ Vite React project created${NC}"
fi

echo ""
echo -e "${YELLOW}Installing frontend dependencies...${NC}"
npm install

# Install additional dependencies
npm install axios

echo ""
echo -e "${GREEN}✓ Frontend setup complete!${NC}"
echo ""
echo "Dependencies installed:"
npm list --depth=0
echo ""
echo "Available commands:"
echo "  npm run dev      - Start development server"
echo "  npm run build    - Build for production"
echo "  npm run preview  - Preview production build"
