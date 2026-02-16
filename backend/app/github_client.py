import httpx
import os
from typing import Any, Dict, List, Optional, cast
from dotenv import load_dotenv

load_dotenv()


class GitHubAPIError(Exception):
    def __init__(self, status_code: int, message: str):
        super().__init__(message)
        self.status_code = status_code
        self.message = message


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
        self.client = httpx.AsyncClient(timeout=15.0, headers=self.headers)

    async def close(self) -> None:
        await self.client.aclose()

    async def _request(self, path: str, params: Optional[Dict] = None) -> Any:
        response = await self.client.get(f"{self.base_url}{path}", params=params)
        if response.status_code == 204:
            return []
        if response.status_code == 202:
            return []
        if response.status_code == 404:
            raise GitHubAPIError(404, "Repository not found")
        if response.status_code in (403, 429):
            if response.headers.get("X-RateLimit-Remaining") == "0":
                raise GitHubAPIError(429, "GitHub API rate limit exceeded")
            raise GitHubAPIError(response.status_code, "GitHub API access forbidden")
        if response.status_code >= 400:
            raise GitHubAPIError(response.status_code, f"GitHub API error ({response.status_code})")
        return response.json()

    async def get_repo_info(self, owner: str, repo: str) -> Dict:
        """Get basic repository information"""
        return cast(Dict, await self._request(f"/repos/{owner}/{repo}"))

    async def get_commits(self, owner: str, repo: str, per_page: int = 100) -> List[Dict]:
        """Get recent commits from the repository"""
        return cast(List[Dict], await self._request(
            f"/repos/{owner}/{repo}/commits",
            params={"per_page": per_page}
        ))

    async def get_commit_details(self, owner: str, repo: str, sha: str) -> Dict:
        """Get detailed information about a specific commit"""
        return cast(Dict, await self._request(f"/repos/{owner}/{repo}/commits/{sha}"))

    async def get_languages(self, owner: str, repo: str) -> Dict:
        """Get language statistics for the repository"""
        return cast(Dict, await self._request(f"/repos/{owner}/{repo}/languages"))

    async def get_file_content(self, owner: str, repo: str, path: str) -> Optional[str]:
        """Get content of a specific file"""
        try:
            data = await self._request(f"/repos/{owner}/{repo}/contents/{path}")
            if isinstance(data, dict) and "content" in data:
                import base64
                content = base64.b64decode(data["content"]).decode("utf-8")
                return content
            return None
        except GitHubAPIError as exc:
            if exc.status_code == 404:
                return None
            raise

    async def get_contributors(self, owner: str, repo: str) -> List[Dict]:
        """Get repository contributors. Returns empty list if unavailable."""
        try:
            return cast(List[Dict], await self._request(f"/repos/{owner}/{repo}/contributors"))
        except GitHubAPIError as exc:
            if exc.status_code in (403, 404):
                return []
            raise

    async def get_directory_contents(self, owner: str, repo: str, path: str = "") -> List[Dict]:
        """Get contents of a directory"""
        return cast(List[Dict], await self._request(f"/repos/{owner}/{repo}/contents/{path}"))
