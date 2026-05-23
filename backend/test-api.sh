#!/bin/bash

##############################################################################
# Backend Testing Script
# 
# Tests the Express API endpoints without a physical Arduino
# Useful for development and debugging
#
# Usage: bash test-api.sh [PORT]
##############################################################################

PORT="${1:-3000}"
BASE_URL="http://localhost:$PORT"

echo "=========================================="
echo "Robot Backend - API Test Suite"
echo "=========================================="
echo "Testing: $BASE_URL"
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Test counter
TESTS=0
PASSED=0
FAILED=0

# Test function
test_endpoint() {
  local method=$1
  local endpoint=$2
  local description=$3
  local data=$4
  
  TESTS=$((TESTS + 1))
  
  echo -n "[$TESTS] $description... "
  
  if [ "$method" = "GET" ]; then
    response=$(curl -s "$BASE_URL$endpoint")
  else
    if [ -z "$data" ]; then
      response=$(curl -s -X $method "$BASE_URL$endpoint")
    else
      response=$(curl -s -X $method "$BASE_URL$endpoint" \
        -H "Content-Type: application/json" \
        -d "$data")
    fi
  fi
  
  # Check if response contains "success"
  if echo "$response" | grep -q '"success"'; then
    # Extract success value
    success=$(echo "$response" | grep -o '"success":\s*\(true\|false\)' | grep -o '\(true\|false\)')
    
    if [ "$success" = "true" ]; then
      echo -e "${GREEN}✓ PASS${NC}"
      PASSED=$((PASSED + 1))
    else
      echo -e "${RED}✗ FAIL${NC}"
      FAILED=$((FAILED + 1))
      echo "  Response: $(echo "$response" | head -c 100)..."
    fi
  else
    echo -e "${RED}✗ ERROR${NC}"
    FAILED=$((FAILED + 1))
    echo "  Response: $(echo "$response" | head -c 100)..."
  fi
}

# Run tests
echo -e "${YELLOW}Running tests...${NC}\n"

test_endpoint "GET" "/api/health" "Health check"
test_endpoint "GET" "/api/status" "Get motor status"
test_endpoint "POST" "/api/motor/forward?speed=200" "Move forward"
test_endpoint "POST" "/api/motor/backward?speed=150" "Move backward"
test_endpoint "POST" "/api/motor/left?speed=180" "Turn left"
test_endpoint "POST" "/api/motor/right?speed=180" "Turn right"
test_endpoint "POST" "/api/motor/stop" "Stop motors"
test_endpoint "POST" "/api/motor/speed" "Set speed (JSON)" '{"speed": 200, "direction": "forward"}'

# Summary
echo ""
echo "=========================================="
echo "Test Results"
echo "=========================================="
echo -e "Total:  $TESTS"
echo -e "Passed: ${GREEN}$PASSED${NC}"
echo -e "Failed: ${RED}$FAILED${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
  echo -e "${GREEN}✓ All tests passed!${NC}"
  exit 0
else
  echo -e "${RED}✗ Some tests failed.${NC}"
  echo ""
  echo "Troubleshooting:"
  echo "  1. Is the server running? npm start"
  echo "  2. Is Arduino connected? arduino-cli board list"
  echo "  3. Check server logs for errors"
  exit 1
fi
