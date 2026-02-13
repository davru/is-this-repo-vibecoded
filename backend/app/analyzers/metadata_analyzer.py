from typing import Dict, List
from datetime import datetime, timezone


class MetadataAnalyzer:
    """Analyzes repository metadata to detect AI-generated patterns"""
    
    async def analyze(self, repo_info: Dict, contributors: List[Dict]) -> Dict:
        """Analyze repository metadata"""
        signals = []
        total_score = 0
        details = {}
        
        # Get current time for age calculations
        now = datetime.now(timezone.utc)
        # Get current time for age calculations
        now = datetime.now(timezone.utc)
        
        # Analyze repository age
        created_at = repo_info.get("created_at")
        if created_at:
            try:
                created = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
                age_days = (now - created).total_seconds() / (60 * 60 * 24)
                details["repo_age_days"] = age_days
                
                # Very new repos (< 7 days) are more likely AI-generated
                # Reduced penalties after test analysis showed false positives
                if age_days < 3:
                    total_score += 25
                    signals.append(f"Very new repository ({age_days:.1f} days old)")
                elif age_days < 14:
                    total_score += 10
                    signals.append(f"New repository ({age_days:.0f} days old)")
            except:
                pass
        
        # Analyze creation date vs first push (rapid population)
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
        
        # Analyze star/fork/watcher counts (engagement)
        stars = repo_info.get("stargazers_count", 0)
        forks = repo_info.get("forks_count", 0)
        watchers = repo_info.get("watchers_count", 0)
        size = repo_info.get("size", 0)  # in KB
        
        # No engagement with decent size is suspicious, but reduce for very new repos
        if stars == 0 and forks == 0 and watchers <= 1:
            age_days = details.get("repo_age_days")
            is_very_new = age_days is not None and age_days < 14
            if size > 100 and not is_very_new:
                total_score += 15
                signals.append("No community engagement despite repo size")
            elif not is_very_new:
                total_score += 5
                signals.append("No community engagement")
            details["zero_engagement"] = True
        
        # Analyze contributors
        # Reduced penalty - many legitimate projects start with one developer
        contributor_count = len(contributors)
        if contributor_count == 1:
            total_score += 5
            signals.append("Single contributor")
            details["single_contributor"] = True
        elif contributor_count == 0:
            # No contributors data is suspicious
            total_score += 10
            signals.append("No contributor information")
            details["no_contributors"] = True
        
        # Check if repo is a fork
        if repo_info.get("fork", False):
            total_score += 5
            signals.append("Repository is a fork")
            details["is_fork"] = True
        
        # Check description
        description = repo_info.get("description", "")
        if not description:
            total_score += 8
            signals.append("No repository description")
            details["no_description"] = True
        elif len(description) > 150:
            # Very detailed descriptions might be AI-generated
            total_score += 8
            signals.append("Unusually detailed description")
            details["long_description"] = len(description)
        
        # Check for AI-related keywords in description
        if description:
            ai_keywords = ["ai", "gpt", "chatgpt", "claude", "copilot", "cursor", "generated", "vibe-coding", "vibecoded"]
            if any(keyword in description.lower() for keyword in ai_keywords):
                total_score += 30
                signals.append("Description mentions AI tools")
                details["ai_mention_in_description"] = True
        
        # Check topics/tags for AI-related keywords
        topics = repo_info.get("topics", [])
        ai_topics = ["ai", "gpt", "chatgpt", "claude", "copilot", "cursor", "ai-generated", "vibe-coding", "vibecoded", "llm", "openai"]
        if topics and any(topic.lower() in ai_topics for topic in topics):
            total_score += 35
            signals.append(f"AI-related topics detected: {[t for t in topics if t.lower() in ai_topics]}")
            details["ai_topics"] = [t for t in topics if t.lower() in ai_topics]
        
        # Check if it has issues/wiki/pages disabled (common in quick scaffolds)
        has_issues = repo_info.get("has_issues", True)
        has_wiki = repo_info.get("has_wiki", True)
        has_pages = repo_info.get("has_pages", False)
        open_issues = repo_info.get("open_issues_count", 0)
        
        if not has_issues and not has_wiki:
            total_score += 10
            signals.append("Issues and wiki disabled")
            details["features_disabled"] = True
        
        # Zero issues despite decent size is suspicious
        if open_issues == 0 and size > 500:
            total_score += 15
            signals.append("No open issues despite substantial codebase")
            details["no_issues_large_repo"] = True
        elif open_issues == 0 and stars > 5:
            # No issues despite having stars is unusual
            total_score += 10
            signals.append("No open issues despite community interest")
            details["no_issues_with_stars"] = True
        
        # Removed "default branch main" and "MIT license" checks
        # These are now standard practices, not AI indicators
        
        # Check size - very small or perfectly medium repos might be scaffolds
        size = repo_info.get("size", 0)  # in KB
        if size < 50:  # Less than 50KB - tiny scaffold
            total_score += 15
            signals.append(f"Very small repository ({size}KB)")
            details["repo_size_kb"] = size
        elif 100 <= size <= 2000:  # Medium size, common for AI projects
            total_score += 5
            details["repo_size_kb"] = size
        
        # Check if topics list is empty (separate from AI topic check above)
        if not topics:
            # No topics is common in quick AI scaffolds
            total_score += 5
            details["no_topics"] = True
        
        return {
            "score": min(100, total_score),
            "signals": signals,
            "details": details
        }
