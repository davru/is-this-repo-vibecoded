from typing import Dict, List
from datetime import datetime


class MetadataAnalyzer:
    """Analyzes repository metadata to detect AI-generated patterns"""
    
    async def analyze(self, repo_info: Dict, contributors: List[Dict]) -> Dict:
        """Analyze repository metadata"""
        signals = []
        total_score = 0
        details = {}
        
        # Analyze creation date vs first commit
        created_at = repo_info.get("created_at")
        pushed_at = repo_info.get("pushed_at")
        
        if created_at and pushed_at:
            try:
                created = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
                pushed = datetime.fromisoformat(pushed_at.replace("Z", "+00:00"))
                
                # If first push happens very quickly after creation
                diff_minutes = (pushed - created).total_seconds() / 60
                
                if diff_minutes < 5:
                    total_score += 20
                    signals.append(f"Repository populated very quickly ({diff_minutes:.1f} minutes)")
                    details["rapid_population"] = diff_minutes
            except:
                pass
        
        # Analyze star/fork/watcher counts
        stars = repo_info.get("stargazers_count", 0)
        forks = repo_info.get("forks_count", 0)
        watchers = repo_info.get("watchers_count", 0)
        
        # New repo with no engagement is suspicious
        if stars == 0 and forks == 0 and watchers <= 1:
            total_score += 10
            signals.append("No community engagement")
            details["zero_engagement"] = True
        
        # Analyze contributors
        if len(contributors) == 1:
            total_score += 15
            signals.append("Single contributor")
            details["single_contributor"] = True
        
        # Check if repo is a fork
        if repo_info.get("fork", False):
            total_score += 5
            signals.append("Repository is a fork")
            details["is_fork"] = True
        
        # Check description
        description = repo_info.get("description", "")
        if not description:
            total_score += 10
            signals.append("No repository description")
            details["no_description"] = True
        elif len(description) > 100:
            # Very detailed descriptions might be AI-generated
            total_score += 5
            signals.append("Unusually detailed description")
            details["long_description"] = len(description)
        
        # Check if it has issues/wiki/pages disabled (common in quick scaffolds)
        has_issues = repo_info.get("has_issues", True)
        has_wiki = repo_info.get("has_wiki", True)
        has_pages = repo_info.get("has_pages", False)
        
        if not has_issues and not has_wiki:
            total_score += 5
            signals.append("Issues and wiki disabled")
            details["features_disabled"] = True
        
        # Check default branch name
        default_branch = repo_info.get("default_branch", "main")
        if default_branch == "main":
            # Modern default, common in new/AI-generated repos
            total_score += 3
            details["default_branch"] = default_branch
        
        # Check size - very small repos might be scaffolds
        size = repo_info.get("size", 0)  # in KB
        if size < 100:  # Less than 100KB
            total_score += 10
            signals.append(f"Very small repository ({size}KB)")
            details["repo_size_kb"] = size
        
        # Check open issues count
        open_issues = repo_info.get("open_issues_count", 0)
        if open_issues == 0 and stars > 0:
            # No issues despite having stars is unusual
            total_score += 5
            signals.append("No open issues despite activity")
            details["no_issues"] = True
        
        return {
            "score": min(100, total_score),
            "signals": signals,
            "details": details
        }
