#!/bin/bash

# Get the project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "Opening separate terminal windows..."

# For macOS
if [[ "$OSTYPE" == "darwin"* ]]; then
    # Open backend in new Terminal window
    osascript -e 'tell app "Terminal"
        do script "cd \"'"$PROJECT_ROOT"'\" && ./scripts/start-backend.sh"
    end tell'
    
    sleep 1
    
    # Open frontend in new Terminal window  
    osascript -e 'tell app "Terminal"
        do script "cd \"'"$PROJECT_ROOT"'\" && ./scripts/start-frontend.sh"
    end tell'
    
    echo "✅ Opened both servers in separate Terminal windows"
    echo "Check your Terminal windows to see the servers running"
    echo ""
    echo "App will be available at: http://localhost:5173"
else
    # For Linux with gnome-terminal
    if command -v gnome-terminal &> /dev/null; then
        gnome-terminal -- bash -c "cd '$PROJECT_ROOT' && ./scripts/start-backend.sh; exec bash"
        gnome-terminal -- bash -c "cd '$PROJECT_ROOT' && ./scripts/start-frontend.sh; exec bash"
        echo "✅ Opened both servers in separate windows"
        echo ""
        echo "App will be available at: http://localhost:5173"
    else
        echo "❌ Could not detect terminal emulator."
        echo "Please run manually in separate terminals:"
        echo "  Terminal 1: ./scripts/start-backend.sh"
        echo "  Terminal 2: ./scripts/start-frontend.sh"
        exit 1
    fi
fi
