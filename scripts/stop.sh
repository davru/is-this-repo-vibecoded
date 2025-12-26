#!/bin/bash

# Get the project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "🛑 Stopping servers..."
echo ""

# Kill backend (port 8000)
if lsof -i:8000 > /dev/null 2>&1; then
    echo "Stopping backend server (port 8000)..."
    lsof -ti:8000 | xargs kill -9 2>/dev/null
    echo "✓ Backend stopped"
else
    echo "○ Backend not running"
fi

# Kill frontend (port 5173)
if lsof -i:5173 > /dev/null 2>&1; then
    echo "Stopping frontend server (port 5173)..."
    lsof -ti:5173 | xargs kill -9 2>/dev/null
    echo "✓ Frontend stopped"
else
    echo "○ Frontend not running"
fi

# Kill any tmux sessions
if tmux has-session -t vibecoded 2>/dev/null; then
    echo "Stopping tmux session..."
    tmux kill-session -t vibecoded
    echo "✓ Tmux session stopped"
fi

echo ""
echo "✅ All servers stopped"
