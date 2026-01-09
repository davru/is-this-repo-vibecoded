# Is This Repo Vibe Coded?

A web application that analyzes GitHub repositories to detect AI-generated code patterns using multiple heuristic signals.

## Features

- **Multi-signal Analysis**: Combines commit patterns, code quality metrics, and repository metadata
- **GitHub API Integration**: Analyzes repositories without cloning
- **Real-time Results**: Get instant analysis with detailed breakdowns
- **Clean UI**: Minimal, modern interface built with React and TailwindCSS

## Architecture

### Backend (Python + FastAPI)
- FastAPI for high-performance async API
- Multiple specialized analyzers:
  - **Commit Analyzer**: Detects unusual commit patterns, generic messages, and rapid sequences
  - **Code Analyzer**: Identifies AI markers, file structure patterns, and README characteristics
  - **Metadata Analyzer**: Examines repository metadata for suspicious patterns
- GitHub API client for data fetching

### Frontend (React + Vite)
- React 18 with Vite for fast development
- TailwindCSS for styling
- Clean, responsive UI

## Project Structure

```
is-this-repo-vibecoded/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI application
│   │   ├── github_client.py        # GitHub API client
│   │   └── analyzers/
│   │       ├── commit_analyzer.py  # Commit pattern analysis
│   │       ├── code_analyzer.py    # Code quality analysis
│   │       └── metadata_analyzer.py # Metadata analysis
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── App.jsx                 # Main app component
    │   ├── components/
    │   │   └── AnalysisResults.jsx # Results display
    │   └── main.jsx
    ├── package.json
    └── vite.config.js
```

## Setup Instructions

### Prerequisites

- Python 3.8+
- Node.js 18+
- GitHub Personal Access Token (optional, but recommended for higher rate limits)

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Create a `.env` file (optional):
```bash
cp .env.example .env
```

5. Add your GitHub token to `.env` (optional):
```
GITHUB_TOKEN=your_github_personal_access_token_here
```

6. Run the backend:
```bash
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

## Usage

1. Start both the backend and frontend servers
2. Open `http://localhost:5173` in your browser
3. Enter a GitHub repository URL (e.g., `facebook/react` or `https://github.com/facebook/react`)
4. Click "Analyze" to see the results

## How It Works

The analyzer uses multiple signals to determine if a repository shows patterns typical of AI-generated code:

### Commit Patterns (35% weight)
- Large commits with many file changes
- Generic commit messages
- Rapid commit sequences
- Repetitive message patterns

### Code Quality (35% weight)
- Common AI-generated file names
- Standardized directory structure
- README characteristics (generic, placeholders, unusual length)
- Boilerplate file ratios

### Metadata (30% weight)
- Rapid repository population
- No community engagement
- Single contributor
- Missing description
- Repository size

A weighted score is calculated, and repositories scoring 50% or higher are flagged as "possibly vibe coded."

## API Endpoints

- `GET /` - API information
- `POST /analyze` - Analyze a repository
  - Request body: `{"repo_url": "owner/repo"}`
  - Response: Analysis results with confidence score and signals
- `GET /health` - Health check

## Limitations

- Uses heuristics, not definitive detection
- GitHub API rate limits (5,000/hour authenticated, 60/hour unauthenticated)
- Cannot deeply analyze all code files
- Results should be interpreted with context

## Future Enhancements

- Result caching
- More sophisticated pattern detection
- Integration with AI APIs for content analysis
- Historical tracking of repositories
- Export analysis reports

## License

MIT
