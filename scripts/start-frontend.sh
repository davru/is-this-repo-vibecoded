#!/bin/bash

# Get the project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "⚛️  Starting Frontend Server..."
cd "$PROJECT_ROOT/frontend"

# Start frontend
npm run dev
