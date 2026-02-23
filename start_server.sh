#!/bin/bash
# Task Timeline Planner - Web Server Startup Script
# ================================================

# Configuration
APP_NAME="task-timeline-planner"
PORT=5050
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PID_FILE="${SCRIPT_DIR}/.server.pid"
LOG_FILE="${SCRIPT_DIR}/server.log"

cd "$SCRIPT_DIR"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo ""
echo -e "${BLUE}=============================================="
echo "   Task Timeline Planner - Web Server"
echo -e "==============================================${NC}"
echo ""

# Function to kill existing process
kill_existing() {
    # Method 1: Use PID file
    if [ -f "$PID_FILE" ]; then
        OLD_PID=$(cat "$PID_FILE")
        if ps -p "$OLD_PID" > /dev/null 2>&1; then
            echo -e "${YELLOW}Stopping existing server (PID: $OLD_PID)...${NC}"
            kill "$OLD_PID" 2>/dev/null
            sleep 1
            # Force kill if still running
            if ps -p "$OLD_PID" > /dev/null 2>&1; then
                kill -9 "$OLD_PID" 2>/dev/null
            fi
        fi
        rm -f "$PID_FILE"
    fi
    
    # Method 2: Kill any process using our port
    EXISTING_PID=$(lsof -ti:$PORT 2>/dev/null)
    if [ -n "$EXISTING_PID" ]; then
        echo -e "${YELLOW}Killing process using port $PORT (PID: $EXISTING_PID)...${NC}"
        kill $EXISTING_PID 2>/dev/null
        sleep 1
        # Force kill if still running
        if lsof -ti:$PORT > /dev/null 2>&1; then
            kill -9 $(lsof -ti:$PORT) 2>/dev/null
        fi
    fi
    
    # Method 3: Kill by script name pattern (backup)
    pkill -f "python.*${SCRIPT_DIR}/app.py" 2>/dev/null
    
    sleep 1
}

# Kill existing processes first
kill_existing

# Check if port is now free
if lsof -ti:$PORT > /dev/null 2>&1; then
    echo -e "${RED}Error: Port $PORT is still in use!${NC}"
    echo "Process using port $PORT:"
    lsof -i:$PORT
    exit 1
fi

# Check Python
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}Error: Python 3 is required but not installed.${NC}"
    exit 1
fi

# Create virtual environment if not exists
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install dependencies
echo "Checking dependencies..."
pip install -q -r requirements.txt

# Get local IP
LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null)
if [ -z "$LOCAL_IP" ]; then
    LOCAL_IP=$(ipconfig getifaddr en1 2>/dev/null)
fi
if [ -z "$LOCAL_IP" ]; then
    LOCAL_IP=$(ifconfig | grep "inet " | grep -v 127.0.0.1 | head -1 | awk '{print $2}')
fi
LOCAL_IP=${LOCAL_IP:-"YOUR_MAC_IP"}

echo ""
echo -e "${GREEN}Starting server on port $PORT...${NC}"
echo ""
echo "   Access from any device on your network:"
echo "   ----------------------------------------"
echo -e "   ${GREEN}Mac:${NC}        http://localhost:$PORT"
echo -e "   ${GREEN}iPhone:${NC}     http://${LOCAL_IP}:$PORT"
echo -e "   ${GREEN}iPad:${NC}       http://${LOCAL_IP}:$PORT"
echo ""
echo -e "   ${YELLOW}Press Ctrl+C to stop the server${NC}"
echo ""
echo -e "${BLUE}==============================================${NC}"
echo ""

# Start server and save PID
python3 app.py &
SERVER_PID=$!
echo $SERVER_PID > "$PID_FILE"

# Wait for server to start
sleep 2

# Check if server started successfully
if ps -p $SERVER_PID > /dev/null 2>&1; then
    echo -e "${GREEN}Server started successfully (PID: $SERVER_PID)${NC}"
    echo ""
    
    # Handle Ctrl+C gracefully
    trap "echo ''; echo -e '${YELLOW}Shutting down server...${NC}'; kill $SERVER_PID 2>/dev/null; rm -f '$PID_FILE'; echo -e '${GREEN}Server stopped.${NC}'; exit 0" INT TERM
    
    # Wait for server process
    wait $SERVER_PID
else
    echo -e "${RED}Failed to start server!${NC}"
    rm -f "$PID_FILE"
    exit 1
fi
