#!/bin/bash

# Colors for output
BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Get the project root directory
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo -e "${BLUE}Setting up Is This Repo Vibe Coded?${NC}\n"

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "Python 3 is not installed. Please install Python 3.8 or higher."
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Node.js is not installed. Please install Node.js 18 or higher."
    exit 1
fi

# Setup backend
echo -e "${BLUE}[BACKEND]${NC} Setting up Python backend..."
cd "$PROJECT_ROOT/backend"

if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

echo "Activating virtual environment and installing dependencies..."
source venv/bin/activate

# Upgrade pip first
echo "Upgrading pip..."
pip install --upgrade pip

echo "Installing Python dependencies..."
pip install -r requirements.txt

if [ $? -ne 0 ]; then
    echo -e "${YELLOW}Warning: Some packages failed to install.${NC}"
    echo -e "This might be due to Python 3.13 compatibility issues."
    echo -e "Try using Python 3.11 or 3.12 instead, or install packages individually."
    exit 1
fi

# Create .env if it doesn't exist
if [ ! -f ".env" ]; then
    echo "Creating .env file from template..."
    cp .env.example .env
    echo -e "${YELLOW}Note: Add your GitHub token to backend/.env for higher API rate limits${NC}"
fi

cd "$PROJECT_ROOT"

# Setup frontend
echo -e "\n${GREEN}[FRONTEND]${NC} Setting up React frontend..."
cd "$PROJECT_ROOT/frontend"

echo "Installing npm dependencies..."
npm install

cd "$PROJECT_ROOT"

echo -e "\n${GREEN}✓ Setup complete!${NC}"
echo ""
echo "Run './dev' to start the application"
echo ""
echo -e "${YELLOW}Don't forget to add your GitHub token to backend/.env${NC}"
