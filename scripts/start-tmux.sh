#!/bin/bash

# Get the project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# Check if tmux is installed
if ! command -v tmux &> /dev/null; then
    echo "❌ tmux is not installed."
    echo ""
    echo "To install tmux:"
    echo "  macOS: brew install tmux"
    echo "  Ubuntu/Debian: sudo apt-get install tmux"
    echo "  Fedora: sudo dnf install tmux"
    echo ""
    exit 1
fi

SESSION_NAME="vibecoded"

# Kill existing session if it exists
tmux kill-session -t $SESSION_NAME 2>/dev/null

echo "Starting Is This Repo Vibe Coded in tmux..."
echo ""
echo "Controls:"
echo "  - Switch panes: Ctrl+b then arrow keys"
echo "  - Scroll in pane: Ctrl+b then [ (press q to exit scroll mode)"
echo "  - Detach session: Ctrl+b then d"
echo "  - Kill session: Ctrl+b then : then type 'kill-session'"
echo ""
echo "Starting in 2 seconds..."
sleep 2

# Create a new tmux session
tmux new-session -d -s $SESSION_NAME

# Split the window horizontally
tmux split-window -h -t $SESSION_NAME

# Run backend in left pane
tmux send-keys -t $SESSION_NAME:0.0 "cd '$PROJECT_ROOT' && ./scripts/start-backend.sh" C-m

# Run frontend in right pane
tmux send-keys -t $SESSION_NAME:0.1 "cd '$PROJECT_ROOT' && ./scripts/start-frontend.sh" C-m

# Attach to the session
tmux attach-session -t $SESSION_NAME
