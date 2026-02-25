from typing import Dict, List
from datetime import datetime, timezone

from app.shared_config import CONFIG

_cfg = CONFIG["metadata"]
_t = _cfg["thresholds"]
_AI_KEYWORDS = _cfg["ai_keywords"]
_AI_TOPICS = _cfg["ai_topics"]


class MetadataAnalyzer:
    """Analyzes repository metadata to detect AI-generated patterns"""

    async def analyze(self, repo_info: Dict, contributors: List[Dict]) -> Dict:
        """Analyze repository metadata"""
        signals = []
        total_score = 0
        details = {}

        now = datetime.now(timezone.utc)

        # Analyze repository age
        created_at = repo_info.get("created_at")
        if created_at:
            try:
                created = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
                age_days = (now - created).total_seconds() / (60 * 60 * 24)
                details["repo_age_days"] = age_days

                if age_days < _t["age_very_new_days"]:
                    total_score += _t["age_very_new_score"]
                    signals.append(f"Very new repository ({age_days:.1f} days old)")
                elif age_days < _t["age_new_days"]:
                    total_score += _t["age_new_score"]
                    signals.append(f"New repository ({age_days:.0f} days old)")
            except:
                pass

        # Rapid population
        pushed_at = repo_info.get("pushed_at")
        if created_at and pushed_at:
            try:
                created = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
                pushed = datetime.fromisoformat(pushed_at.replace("Z", "+00:00"))
                diff_minutes = (pushed - created).total_seconds() / 60

                if diff_minutes < _t["rapid_population_minutes"]:
                    total_score += _t["rapid_population_score"]
                    signals.append(f"Repository populated very quickly ({diff_minutes:.1f} minutes)")
                    details["rapid_population"] = diff_minutes
            except:
                pass

        # Engagement
        stars = repo_info.get("stargazers_count", 0)
        forks = repo_info.get("forks_count", 0)
        watchers = repo_info.get("watchers_count", 0)
        size = repo_info.get("size", 0)

        if stars == 0 and forks == 0 and watchers <= 1:
            age_days = details.get("repo_age_days")
            is_very_new = age_days is not None and age_days < _t["age_new_days"]
            if size > _t["zero_engagement_size"] and not is_very_new:
                total_score += _t["zero_engagement_large_score"]
                signals.append("No community engagement despite repo size")
            elif not is_very_new:
                total_score += _t["zero_engagement_small_score"]
                signals.append("No community engagement")
            details["zero_engagement"] = True

        # Contributors
        contributor_count = len(contributors)
        if contributor_count == 1:
            total_score += _t["single_contributor_score"]
            signals.append("Single contributor")
            details["single_contributor"] = True
        elif contributor_count == 0:
            total_score += _t["no_contributors_score"]
            signals.append("No contributor information")
            details["no_contributors"] = True

        # Fork
        if repo_info.get("fork", False):
            total_score += _t["fork_score"]
            signals.append("Repository is a fork")
            details["is_fork"] = True

        # Description
        description = repo_info.get("description", "")
        if not description:
            total_score += _t["no_description_score"]
            signals.append("No repository description")
            details["no_description"] = True
        elif len(description) > _t["long_description_length"]:
            total_score += _t["long_description_score"]
            signals.append("Unusually detailed description")
            details["long_description"] = len(description)

        # AI keywords in description
        if description:
            if any(keyword in description.lower() for keyword in _AI_KEYWORDS):
                total_score += _t["ai_keyword_score"]
                signals.append("Description mentions AI tools")
                details["ai_mention_in_description"] = True

        # AI topics
        topics = repo_info.get("topics", [])
        if topics and any(topic.lower() in _AI_TOPICS for topic in topics):
            total_score += _t["ai_topic_score"]
            signals.append(f"AI-related topics detected: {[t for t in topics if t.lower() in _AI_TOPICS]}")
            details["ai_topics"] = [t for t in topics if t.lower() in _AI_TOPICS]

        # Features disabled
        has_issues = repo_info.get("has_issues", True)
        has_wiki = repo_info.get("has_wiki", True)
        open_issues = repo_info.get("open_issues_count", 0)

        if not has_issues and not has_wiki:
            total_score += _t["features_disabled_score"]
            signals.append("Issues and wiki disabled")
            details["features_disabled"] = True

        # No open issues
        if open_issues == 0 and size > _t["no_issues_large_size"]:
            total_score += _t["no_issues_large_score"]
            signals.append("No open issues despite substantial codebase")
            details["no_issues_large_repo"] = True
        elif open_issues == 0 and stars > _t["no_issues_stars"]:
            total_score += _t["no_issues_stars_score"]
            signals.append("No open issues despite community interest")
            details["no_issues_with_stars"] = True

        # Repo size
        if size < _t["size_small_kb"]:
            total_score += _t["size_small_score"]
            signals.append(f"Very small repository ({size}KB)")
            details["repo_size_kb"] = size
        elif _t["size_medium_min_kb"] <= size <= _t["size_medium_max_kb"]:
            total_score += _t["size_medium_score"]
            details["repo_size_kb"] = size

        # No topics
        if not topics:
            total_score += _t["no_topics_score"]
            details["no_topics"] = True

        return {
            "score": min(100, total_score),
            "signals": signals,
            "details": details
        }
