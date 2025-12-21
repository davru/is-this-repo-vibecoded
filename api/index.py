import sys
import os

# Add the backend directory to Python path so imports work
backend_path = os.path.join(os.path.dirname(__file__), '..', 'backend')
sys.path.insert(0, backend_path)

from app.main import app

# Vercel expects either 'app' or 'handler'
# FastAPI app can be used directly
