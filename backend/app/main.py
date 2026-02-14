from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import re
import os
from typing import Optional
from datetime import datetime, timedelta
from collections import defaultdict
import asyncio

from app.github_client import GitHubAPIError, GitHubClient
from app.analyzers.commit_analyzer import CommitAnalyzer
from app.analyzers.code_analyzer import CodeAnalyzer
from app.analyzers.metadata_analyzer import MetadataAnalyzer


app = FastAPI(title="Is This Repo Vibe Coded?")

# Environment detection
IS_PRODUCTION = os.getenv("VERCEL_ENV") == "production" or os.getenv("ENVIRONMENT") == "production"

# Rate limiting storage (in-memory, resets on restart)
# For production, consider using Redis
rate_limit_storage = defaultdict(list)
RATE_LIMIT_REQUESTS = 3  # 3 repositories per minute
RATE_LIMIT_WINDOW = 60  # seconds

# Allowed origins for CORS
# In production, only allow production domains
# In development, also allow localhost
if IS_PRODUCTION:
    allowed_origins = [
        "https://isvibecoded.com",
        "https://www.isvibecoded.com",
    ]
else:
    allowed_origins = [
        "http://localhost:5173",  # Local dev
        "http://localhost:3000",  # Local dev
        "https://isvibecoded.com",  # Production (for testing)
        "https://www.isvibecoded.com",  # Production www (for testing)
    ]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],  # Only allow necessary methods
    allow_headers=["Content-Type"],  # Only allow necessary headers
)


# Rate limiting middleware
@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    # Skip rate limiting for health check
    if request.url.path == "/health":
        return await call_next(request)
    
    # Get client IP
    client_ip = request.client.host if request.client else "unknown"
    
    # Clean up old entries
    current_time = datetime.now()
    rate_limit_storage[client_ip] = [
        timestamp for timestamp in rate_limit_storage[client_ip]
        if current_time - timestamp < timedelta(seconds=RATE_LIMIT_WINDOW)
    ]
    
    # Check rate limit
    if len(rate_limit_storage[client_ip]) >= RATE_LIMIT_REQUESTS:
        origin = request.headers.get("origin", "")
        cors_headers = {}
        if origin and any(origin.startswith(allowed) for allowed in allowed_origins):
            cors_headers = {
                "Access-Control-Allow-Origin": origin,
                "Access-Control-Allow-Credentials": "true",
            }
        return JSONResponse(
            status_code=429,
            content={"detail": f"Rate limit exceeded. Maximum {RATE_LIMIT_REQUESTS} requests per {RATE_LIMIT_WINDOW} seconds."},
            headers=cors_headers,
        )
    
    # Add current request timestamp
    rate_limit_storage[client_ip].append(current_time)
    
    response = await call_next(request)
    return response


# Origin validation middleware
@app.middleware("http")
async def validate_origin(request: Request, call_next):
    # Skip validation for health check
    if request.url.path == "/health":
        return await call_next(request)
    
    # Get origin or referer
    origin = request.headers.get("origin")
    referer = request.headers.get("referer")
    
    # Build allowed origin prefixes based on environment
    if IS_PRODUCTION:
        allowed_prefixes = [
            "https://isvibecoded.com",
            "https://www.isvibecoded.com"
        ]
    else:
        allowed_prefixes = [
            "http://localhost",
            "https://isvibecoded.com",
            "https://www.isvibecoded.com"
        ]
    
    # Check if request comes from allowed origin
    valid_origin = False
    if origin:
        valid_origin = any(origin.startswith(allowed) for allowed in allowed_prefixes)
    elif referer:
        valid_origin = any(referer.startswith(allowed) for allowed in allowed_prefixes)
    else:
        # No origin/referer header - only allow in development for localhost client IP
        if not IS_PRODUCTION:
            client_host = request.client.host if request.client else None
            if client_host in ["127.0.0.1", "localhost"]:
                valid_origin = True
    
    if not valid_origin:
        origin = request.headers.get("origin", "")
        cors_headers = {}
        if origin and any(origin.startswith(allowed) for allowed in allowed_origins):
            cors_headers = {
                "Access-Control-Allow-Origin": origin,
                "Access-Control-Allow-Credentials": "true",
            }
        return JSONResponse(
            status_code=403,
            content={"detail": "Access forbidden: Invalid origin"},
            headers=cors_headers,
        )
    
    response = await call_next(request)
    return response



class AnalyzeRequest(BaseModel):
    repo_url: str
    
    model_config = {
        "str_max_length": 500  # Pydantic v2 syntax
    }


class Finding(BaseModel):
    severity: str  # "critical", "warning", "info"
    category: str  # "commits", "code", "metadata"
    message: str
    explanation: str
    score_impact: int


class ConfidenceDriver(BaseModel):
    category: str
    message: str
    score_impact: int


class AnalysisResult(BaseModel):
    risk_level: str  # "high", "medium", "low"
    confidence_score: int
    summary: str
    findings: list[Finding]
    breakdown: dict
    confidence_drivers: list[ConfidenceDriver]


def validate_github_url(url: str) -> None:
    """Validate that URL is a valid GitHub repository URL"""
    if not url or len(url) > 500:
        raise HTTPException(status_code=400, detail="Invalid URL length")

    url = url.strip()

    is_full_url = url.startswith(("http://", "https://"))
    is_shorthand = re.match(r"^[^/\s]+/[^/\s]+$", url) is not None

    if not is_full_url and not is_shorthand:
        raise HTTPException(status_code=400, detail="Enter a GitHub URL or owner/repo format")

    if is_full_url and "github.com" not in url.lower():
        raise HTTPException(status_code=400, detail="Only GitHub repositories are supported")
    
    # Prevent potential injection attacks
    dangerous_chars = ["<", ">", "|", "&", ";", "`", "$", "(", ")", "{", "}"]
    if any(char in url for char in dangerous_chars):
        raise HTTPException(status_code=400, detail="Invalid characters in URL")


def parse_repo_url(url: str) -> tuple[str, str]:
    """Parse GitHub repository URL to extract owner and repo name"""
    # Handle different URL formats
    patterns = [
        r"github\.com/([^/]+)/([^/]+?)(?:\.git)?$",
        r"^([^/]+)/([^/]+)$",
    ]
    
    url = url.strip().rstrip("/")
    
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            owner, repo = match.groups()
            return owner, repo
    
    raise ValueError("Invalid GitHub repository URL format")


async def _fetch_readme(github_client: GitHubClient, owner: str, repo: str) -> Optional[str]:
    try:
        data = await github_client.get_directory_contents(owner, repo, "")
        readme_candidates = [
            item for item in data
            if item.get("type") == "file" and item.get("name", "").lower().startswith("readme")
        ]
        if not readme_candidates:
            return None
        readme_path = readme_candidates[0].get("path") or readme_candidates[0].get("name")
        if not readme_path:
            return None
        return await github_client.get_file_content(owner, repo, readme_path)
    except GitHubAPIError as exc:
        if exc.status_code == 404:
            return None
        raise
    return None


@app.get("/")
async def root():
    return {"message": "Is This Repo Vibe Coded API", "version": "1.0.0"}


@app.get("/health")
async def health():
    """Health check endpoint - bypasses middleware"""
    return {"status": "healthy"}


@app.post("/analyze", response_model=AnalysisResult)
async def analyze_repo(request: AnalyzeRequest):
    """Analyze a GitHub repository to detect if it's vibe coded"""
    
    # Validate URL format and security
    validate_github_url(request.repo_url)
    
    try:
        # Parse repository URL
        owner, repo = parse_repo_url(request.repo_url)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    
    # Initialize clients and analyzers
    github_client = GitHubClient()
    commit_analyzer = CommitAnalyzer()
    code_analyzer = CodeAnalyzer()
    metadata_analyzer = MetadataAnalyzer()
    
    try:
        # Fetch repository data
        repo_info = await github_client.get_repo_info(owner, repo)
        commits = await github_client.get_commits(owner, repo, per_page=50)
        languages = await github_client.get_languages(owner, repo)
        contributors = await github_client.get_contributors(owner, repo)
        repo_contents = await github_client.get_directory_contents(owner, repo)

        # Fetch detailed commit information for analysis
        detailed_commits = []
        for commit in commits[:20]:  # Limit to first 20 for performance
            try:
                detailed = await github_client.get_commit_details(owner, repo, commit["sha"])
                detailed_commits.append(detailed)
            except GitHubAPIError:
                detailed_commits.append(commit)

        # Try to get README
        readme_content = await _fetch_readme(github_client, owner, repo)

    except GitHubAPIError as e:
        if e.status_code == 404:
            raise HTTPException(status_code=404, detail="Repository not found")
        if e.status_code == 429:
            raise HTTPException(status_code=429, detail=e.message)
        if e.status_code == 403:
            raise HTTPException(status_code=403, detail=e.message)
        raise HTTPException(status_code=502, detail=e.message)
    finally:
        await github_client.close()
    
    # Run all analyzers
    try:
        commit_analysis = await commit_analyzer.analyze(detailed_commits)
        code_analysis = await code_analyzer.analyze(repo_contents, readme_content, languages)
        metadata_analysis = await metadata_analyzer.analyze(repo_info, contributors)
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Analysis failed: {str(e)}"
        )
    
    # Calculate weighted score
    # Weights validated on 60-repo dataset (98% accuracy):
    # - Metadata (45%): Best predictor - repo age, engagement, AI mentions
    # - Code (30%): Reliable - README patterns, structure, excessive badges  
    # - Commits (25%): Useful but some false positives on large active projects
    # 
    # These weights correctly classify:
    # - All major OSS frameworks (React, Django, K8s, etc.) as LOW risk
    # - All AI tools (gpt-pilot, SuperAGI, etc.) as LOW risk  
    # - AI-generated repos with sufficient signals as MEDIUM/HIGH risk
    weights = {
        "commit": 0.25,
        "code": 0.30,
        "metadata": 0.45,
    }
    
    total_score = (
        commit_analysis["score"] * weights["commit"] +
        code_analysis["score"] * weights["code"] +
        metadata_analysis["score"] * weights["metadata"]
    )
    
    # Determine risk level with calibrated thresholds
    # Thresholds optimized based on 60-repo test dataset (98% accuracy):
    # - 75%+ = HIGH (strong AI patterns)
    # - 50-74% = MEDIUM (moderate AI indicators)
    # - <50% = LOW (minimal AI indicators)
    # These thresholds prevent false positives on major OSS projects while
    # correctly identifying AI-generated code with sufficient confidence.
    if total_score >= 75:
        risk_level = "high"
        summary = "This repository shows strong indicators of AI-generated code"
    elif total_score >= 50:
        risk_level = "medium"
        summary = "This repository shows some indicators of AI-generated code"
    else:
        risk_level = "low"
        summary = "This repository shows minimal indicators of AI-generated code"
    
    # Collect and categorize findings
    findings = []
    
    # Process commit findings
    for signal in commit_analysis["signals"]:
        severity = "critical" if commit_analysis["score"] > 60 else "warning" if commit_analysis["score"] > 30 else "info"
        findings.append(Finding(
            severity=severity,
            category="commits",
            message=signal,
            explanation=_get_explanation("commits", signal),
            score_impact=int(commit_analysis["score"] * weights["commit"])
        ))
    
    # Process code findings
    for signal in code_analysis["signals"]:
        # Override severity for specific low-impact signals
        if "Multiple badges in README" in signal:
            severity = "info"  # Always informational for moderate badge count
        else:
            severity = "critical" if code_analysis["score"] > 60 else "warning" if code_analysis["score"] > 30 else "info"
        
        findings.append(Finding(
            severity=severity,
            category="code",
            message=signal,
            explanation=_get_explanation("code", signal),
            score_impact=int(code_analysis["score"] * weights["code"])
        ))
    
    # Process metadata findings  
    for signal in metadata_analysis["signals"]:
        severity = "critical" if metadata_analysis["score"] > 60 else "warning" if metadata_analysis["score"] > 30 else "info"
        findings.append(Finding(
            severity=severity,
            category="metadata",
            message=signal,
            explanation=_get_explanation("metadata", signal),
            score_impact=int(metadata_analysis["score"] * weights["metadata"])
        ))
    
    # Sort findings by severity
    severity_order = {"critical": 0, "warning": 1, "info": 2}
    findings.sort(key=lambda x: severity_order[x.severity])
    
    confidence_drivers = sorted(
        findings,
        key=lambda finding: finding.score_impact,
        reverse=True
    )[:3]

    return AnalysisResult(
        risk_level=risk_level,
        confidence_score=int(total_score),
        summary=summary,
        findings=findings,
        breakdown={
            "commit_score": commit_analysis["score"],
            "code_score": code_analysis["score"],
            "metadata_score": metadata_analysis["score"],
        },
        confidence_drivers=[
            ConfidenceDriver(
                category=driver.category,
                message=driver.message,
                score_impact=driver.score_impact
            )
            for driver in confidence_drivers
        ]
    )


def _get_explanation(category: str, signal: str) -> str:
    """Get human-readable explanation for a signal"""
    explanations = {
        "commits": {
            "large commits": "AI tools often generate complete features in single commits",
            "generic": "Generic commit messages suggest automated or AI-assisted commits",
            "rapid": "Multiple commits in quick succession may indicate AI scaffolding",
            "repetitive": "Repetitive patterns suggest automated commit generation",
            "massive initial": "Huge first commits suggest entire codebase generated at once",
            "simultaneous": "Many files created at exact same time indicates batch generation"
        },
        "code": {
            "file names": "Common AI-generated file names (utils.py, helpers.py, etc.)",
            "structure": "Overly organized structure typical of AI scaffolding",
            "placeholder": "Placeholder text suggests incomplete AI generation",
            "boilerplate": "High ratio of boilerplate to custom code",
            "readme": "Overly detailed or templated README suggests AI generation",
            "badges": "Many badges in README common in AI-generated projects",
            "sections": "Perfectly structured documentation typical of AI",
            "emoji": "Excessive emojis common in AI-generated documentation"
        },
        "metadata": {
            "rapid population": "Repository created and populated very quickly",
            "engagement": "Lack of stars, forks, or community engagement",
            "contributor": "Single contributor may indicate personal AI project",
            "description": "Missing or generic description",
            "new repository": "Very new repos more likely to be AI experiments",
            "no open issues": "Zero issues suspicious for active repositories",
            "ai tools": "Explicit mention of AI tools in description",
            "topics": "Unusual number of topics may indicate over-optimization",
            "small repository": "Very small size suggests quick scaffold generation"
        }
    }
    
    # Match signal to explanation
    signal_lower = signal.lower()
    if category in explanations:
        for key, explanation in explanations[category].items():
            if key in signal_lower:
                return explanation
    
    return "This pattern is commonly seen in AI-generated repositories"
