from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import re
from typing import Optional

from app.github_client import GitHubClient
from app.analyzers.commit_analyzer import CommitAnalyzer
from app.analyzers.code_analyzer import CodeAnalyzer
from app.analyzers.metadata_analyzer import MetadataAnalyzer


app = FastAPI(title="Is This Repo Vibe Coded?")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AnalyzeRequest(BaseModel):
    repo_url: str


class AnalysisResult(BaseModel):
    is_vibe_coded: bool
    confidence: int
    breakdown: dict
    signals: list[str]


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


@app.get("/")
async def root():
    return {"message": "Is This Repo Vibe Coded API", "version": "1.0.0"}


@app.post("/analyze", response_model=AnalysisResult)
async def analyze_repo(request: AnalyzeRequest):
    """Analyze a GitHub repository to detect if it's vibe coded"""
    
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
            except:
                detailed_commits.append(commit)
        
        # Try to get README
        readme_content = None
        for readme_name in ["README.md", "README.MD", "readme.md", "README"]:
            readme_content = await github_client.get_file_content(owner, repo, readme_name)
            if readme_content:
                break
        
    except Exception as e:
        raise HTTPException(
            status_code=404, 
            detail=f"Failed to fetch repository data: {str(e)}"
        )
    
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
    weights = {
        "commit": 0.35,
        "code": 0.35,
        "metadata": 0.30,
    }
    
    total_score = (
        commit_analysis["score"] * weights["commit"] +
        code_analysis["score"] * weights["code"] +
        metadata_analysis["score"] * weights["metadata"]
    )
    
    # Determine if vibe coded (threshold: 50%)
    is_vibe_coded = total_score >= 50
    
    # Collect all signals
    all_signals = []
    all_signals.extend([f"[Commits] {s}" for s in commit_analysis["signals"]])
    all_signals.extend([f"[Code] {s}" for s in code_analysis["signals"]])
    all_signals.extend([f"[Metadata] {s}" for s in metadata_analysis["signals"]])
    
    return AnalysisResult(
        is_vibe_coded=is_vibe_coded,
        confidence=int(total_score),
        breakdown={
            "commit_score": commit_analysis["score"],
            "code_score": code_analysis["score"],
            "metadata_score": metadata_analysis["score"],
            "details": {
                "commits": commit_analysis["details"],
                "code": code_analysis["details"],
                "metadata": metadata_analysis["details"],
            }
        },
        signals=all_signals
    )


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}
