# Vercel Deployment Guide

## Setup Steps

### 1. Install Vercel CLI (if not already installed)
```bash
npm i -g vercel
```

### 2. Configure Environment Variables

#### Frontend (.env.local for local dev)
Already created at `frontend/.env.local`:
```
VITE_API_URL=http://localhost:8000
```

#### Backend (.env for both local and Vercel)
Copy `backend/.env.example` to `backend/.env`:
```bash
cp backend/.env.example backend/.env
```

Then add your GitHub token:
```
GITHUB_TOKEN=your_github_personal_access_token_here
```

### 3. Test Locally with Vercel Dev

```bash
vercel dev
```

This will:
- Start the Vite dev server for the frontend
- Run the Python backend as a serverless function
- Simulate the Vercel production environment

### 4. Deploy to Vercel

#### First-time deployment:
```bash
vercel
```

Follow the prompts to:
- Link to your Vercel account
- Set up the project
- Choose project name

#### Production deployment:
```bash
vercel --prod
```

### 5. Set Environment Variables in Vercel Dashboard

After deployment, add your GitHub token in the Vercel dashboard:

1. Go to your project settings
2. Navigate to "Environment Variables"
3. Add: `GITHUB_TOKEN` with your GitHub personal access token
4. Redeploy for changes to take effect

## Architecture

- **Frontend**: React + Vite (built to `frontend/dist`)
- **Backend**: FastAPI running as Vercel serverless function (`api/index.py`)
- **Routing**: `/api/*` routes to Python backend, everything else to React frontend

## Configuration Files

- `vercel.json` - Main Vercel configuration
- `.vercelignore` - Files to exclude from deployment
- `api/index.py` - Serverless function entry point
- `frontend/.env.local` - Local development API URL
- `backend/.env` - GitHub token (not committed)

## Important Notes

1. The frontend uses `VITE_API_URL` environment variable
   - In production: defaults to `/api` (Vercel routing)
   - In local dev: set to `http://localhost:8000`

2. CORS is configured to accept:
   - Local development: `localhost:5173`, `localhost:3000`
   - Production: `*.vercel.app` domains

3. Serverless function timeout is set to 60 seconds (Vercel Pro tier)
   - Free tier has 10 second limit
   - May need to optimize if analysis takes too long

4. Bundle size limit: 250MB uncompressed
   - `.vercelignore` excludes unnecessary files to stay under limit
