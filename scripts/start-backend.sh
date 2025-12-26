#!/bin/bash

# Get the project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "🐍 Starting Backend Server..."
cd "$PROJECT_ROOT/backend"

# Activate virtual environment
source venv/bin/activate

# Start backend
uvicorn app.main:app --reload --port 8000
