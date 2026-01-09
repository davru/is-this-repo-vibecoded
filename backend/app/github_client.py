import httpx
import os
from typing import Dict, List, Optional
from dotenv import load_dotenv

load_dotenv()


class GitHubClient:
    """Client for interacting with GitHub API"""
    
    def __init__(self):
        self.token = os.getenv("GITHUB_TOKEN")
        self.base_url = "https://api.github.com"
        self.headers = {
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28"
        }
        if self.token:
            self.headers["Authorization"] = f"Bearer {self.token}"
    
    async def get_repo_info(self, owner: str, repo: str) -> Dict:
        """Get basic repository information"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/repos/{owner}/{repo}",
                headers=self.headers
            )
            response.raise_for_status()
            return response.json()
    
    async def get_commits(self, owner: str, repo: str, per_page: int = 100) -> List[Dict]:
        """Get recent commits from the repository"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/repos/{owner}/{repo}/commits",
                headers=self.headers,
                params={"per_page": per_page}
            )
            response.raise_for_status()
            return response.json()
    
    async def get_commit_details(self, owner: str, repo: str, sha: str) -> Dict:
        """Get detailed information about a specific commit"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/repos/{owner}/{repo}/commits/{sha}",
                headers=self.headers
            )
            response.raise_for_status()
            return response.json()
    
    async def get_languages(self, owner: str, repo: str) -> Dict:
        """Get language statistics for the repository"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/repos/{owner}/{repo}/languages",
                headers=self.headers
            )
            response.raise_for_status()
            return response.json()
    
    async def get_file_content(self, owner: str, repo: str, path: str) -> Optional[str]:
        """Get content of a specific file"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/repos/{owner}/{repo}/contents/{path}",
                    headers=self.headers
                )
                response.raise_for_status()
                data = response.json()
                
                # GitHub API returns base64 encoded content
                if isinstance(data, dict) and "content" in data:
                    import base64
                    content = base64.b64decode(data["content"]).decode("utf-8")
                    return content
                return None
        except:
            return None
    
    async def get_contributors(self, owner: str, repo: str) -> List[Dict]:
        """Get repository contributors"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/repos/{owner}/{repo}/contributors",
                headers=self.headers
            )
            response.raise_for_status()
            return response.json()
    
    async def get_directory_contents(self, owner: str, repo: str, path: str = "") -> List[Dict]:
        """Get contents of a directory"""
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/repos/{owner}/{repo}/contents/{path}",
                headers=self.headers
            )
            response.raise_for_status()
            return response.json()
