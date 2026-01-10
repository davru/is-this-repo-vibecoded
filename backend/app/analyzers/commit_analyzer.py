from typing import Dict, List
from datetime import datetime
import re


class CommitAnalyzer:
    """Analyzes commit patterns to detect AI-generated code"""
    
    def __init__(self):
        self.ai_commit_patterns = [
            r"^(add|update|fix|refactor|implement).*",
            r"^(initial commit|first commit)",
            r"^feat:",
            r"^fix:",
            r"^chore:",
        ]
        self.generic_messages = [
            "update",
            "fix",
            "changes",
            "updates",
            "improvements",
            "refactor",
            "clean up",
            "cleanup",
        ]
    
    async def analyze(self, commits: List[Dict]) -> Dict:
        """Analyze commit patterns and return score with details"""
        if not commits:
            return {"score": 0, "signals": [], "details": {}}
        
        signals = []
        total_score = 0
        details = {}
        
        # Check for massive initial commit (very common in AI projects)
        if commits:
            first_commit = commits[-1] if len(commits) > 0 else commits[0]
            if "stats" in first_commit:
                total_changes = first_commit["stats"].get("total", 0)
                if total_changes > 500:
                    score = min(40, int(total_changes / 20))
                    total_score += score
                    signals.append(f"Massive initial commit ({total_changes} changes)")
                    details["massive_initial"] = total_changes
        
        # Analyze commit sizes
        # Increased threshold to reduce false positives on large established projects
        large_commits = 0
        for commit in commits[:20]:  # Check first 20 commits
            if "stats" in commit:
                total_changes = commit["stats"].get("total", 0)
                if total_changes > 200:  # Raised from 100 to 200
                    large_commits += 1
        
        if large_commits > 8:  # Raised from 5 to 8
            score = min(30, large_commits * 2)  # Reduced multiplier from 3 to 2
            total_score += score
            signals.append(f"Multiple large commits detected ({large_commits}/20)")
            details["large_commits"] = large_commits
        
        # Check for simultaneous file creation (files added at exact same time)
        if len(commits) >= 2:
            file_timestamps = {}
            for commit in commits[:30]:
                commit_date = commit.get("commit", {}).get("author", {}).get("date")
                if commit_date and "files" in commit:
                    for file_info in commit.get("files", []):
                        filename = file_info.get("filename", "")
                        if file_info.get("status") == "added" or file_info.get("additions", 0) > 0:
                            if commit_date not in file_timestamps:
                                file_timestamps[commit_date] = []
                            file_timestamps[commit_date].append(filename)
            
            # Check if many files were created at the exact same timestamp
            for timestamp, files in file_timestamps.items():
                if len(files) > 10:
                    total_score += 35
                    signals.append(f"Multiple files created simultaneously ({len(files)} files)")
                    details["simultaneous_files"] = len(files)
                    break
        
        # Analyze commit messages
        generic_count = 0
        conventional_count = 0
        bracketed_tags_count = 0  # New: [feature], [chore], [fix] pattern
        descriptive_count = 0  # New: Overly detailed messages
        
        for commit in commits[:30]:
            message = commit.get("commit", {}).get("message", "").strip()
            message_lower = message.lower()
            
            # Check for generic messages
            if message_lower in self.generic_messages:
                generic_count += 1
            
            # Check for conventional commits (feat:, fix:, etc.)
            if re.match(r"^(feat|fix|chore|docs|style|refactor|test)(\(.+\))?:", message_lower):
                conventional_count += 1
            
            # NEW: Check for bracketed tags (common in AI-generated commits)
            if re.match(r"^\[(feature|feat|chore|fix|bugfix|docs|style|refactor|test|update)\]", message_lower):
                bracketed_tags_count += 1
            
            # NEW: Check for overly descriptive messages (>60 chars, common in AI)
            if len(message) > 60 and not message.startswith("Merge"):
                descriptive_count += 1
        
        if generic_count > 5:
            score = min(20, generic_count * 2)
            total_score += score
            signals.append(f"Generic commit messages ({generic_count}/30)")
            details["generic_messages"] = generic_count
        
        # Lower threshold for conventional commits to catch smaller repos
        total_commits_checked = min(len(commits), 30)
        conventional_ratio = conventional_count / max(total_commits_checked, 1)
        
        if conventional_ratio > 0.5:  # More than 50% are conventional
            total_score += 20
            signals.append(f"Highly structured commit messages ({conventional_count}/{total_commits_checked})")
            details["conventional_commits"] = conventional_count
        
        # NEW: Detect bracketed tag pattern (very common in AI-generated code)
        bracketed_ratio = bracketed_tags_count / max(total_commits_checked, 1)
        if bracketed_ratio > 0.4:  # More than 40% use [tag] format
            total_score += 25
            signals.append(f"Bracketed commit tags pattern ({bracketed_tags_count}/{total_commits_checked})")
            details["bracketed_tags"] = bracketed_tags_count
        
        # NEW: Too many descriptive messages (AI tries to be helpful)
        descriptive_ratio = descriptive_count / max(total_commits_checked, 1)
        if descriptive_ratio > 0.6:  # More than 60% are detailed
            total_score += 15
            signals.append(f"Overly descriptive commit messages ({descriptive_count}/{total_commits_checked})")
            details["descriptive_messages"] = descriptive_count
        
        # Analyze commit timing patterns
        timestamps = []
        authors = set()
        
        for commit in commits[:50]:
            commit_date = commit.get("commit", {}).get("author", {}).get("date")
            author_name = commit.get("commit", {}).get("author", {}).get("name")
            
            if author_name:
                authors.add(author_name)
            
            if commit_date:
                try:
                    dt = datetime.fromisoformat(commit_date.replace("Z", "+00:00"))
                    timestamps.append(dt)
                except:
                    pass
        
        if len(timestamps) > 10:
            # Check for unusual timing (bulk commits in short time)
            timestamps.sort()
            rapid_commits = 0
            for i in range(1, len(timestamps)):
                diff = (timestamps[i] - timestamps[i-1]).total_seconds()
                if diff < 60:  # Less than 1 minute between commits
                    rapid_commits += 1
            
            if rapid_commits > 5:
                total_score += 20
                signals.append(f"Rapid commit sequences detected ({rapid_commits} commits)")
                details["rapid_commits"] = rapid_commits
            
            # NEW: Check for all commits within a short timeframe (rapid development)
            if len(timestamps) >= 5:
                time_span = (timestamps[-1] - timestamps[0]).total_seconds() / 86400  # days
                commits_per_day = len(timestamps) / max(time_span, 1)
                
                # If all commits within 7 days AND high commit rate
                if time_span < 7 and len(timestamps) >= 10:
                    total_score += 20
                    signals.append(f"Rapid development cycle ({len(timestamps)} commits in {time_span:.1f} days)")
                    details["rapid_development_days"] = round(time_span, 1)
                
                # Very high commit rate (suspicious)
                if commits_per_day > 10 and len(timestamps) >= 15:
                    total_score += 15
                    signals.append(f"Unusually high commit frequency ({commits_per_day:.1f} commits/day)")
                    details["commits_per_day"] = round(commits_per_day, 1)
        
        # NEW: Single author pattern (common in AI-generated projects)
        if len(authors) == 1 and len(commits) >= 10:
            total_score += 15
            signals.append(f"Single author for all commits")
            details["single_author"] = True
        
        # NEW: Check for AI-typical file patterns in commits
        ai_typical_files = {
            '.env.example', 'requirements.txt', 'package.json', 
            'Dockerfile', '.dockerignore', 
            '.gitignore', '.eslintrc', '.prettierrc',
            'tsconfig.json', 'vite.config.js', 'tailwind.config.js'
        }
        
        created_ai_files = set()
        all_created_files = []
        
        for commit in commits[:20]:
            if "files" in commit:
                for file_info in commit.get("files", []):
                    filename = file_info.get("filename", "").split("/")[-1]  # Get basename
                    if file_info.get("status") == "added":
                        all_created_files.append(filename)
                        if filename in ai_typical_files:
                            created_ai_files.add(filename)
        
        # If many "best practice" files created (AI scaffolds perfectly)
        if len(created_ai_files) >= 4:
            total_score += 20
            signals.append(f"Complete project scaffolding ({len(created_ai_files)} config files)")
            details["scaffolding_files"] = len(created_ai_files)
        
        # Analyze commit message similarity
        messages = [c.get("commit", {}).get("message", "") for c in commits[:20]]
        if self._has_repetitive_patterns(messages):
            total_score += 15
            signals.append("Repetitive commit message patterns")
            details["repetitive_patterns"] = True
        
        return {
            "score": min(100, total_score),
            "signals": signals,
            "details": details
        }
    
    def _has_repetitive_patterns(self, messages: List[str]) -> bool:
        """Check if commit messages have repetitive patterns"""
        if len(messages) < 5:
            return False
        
        # Extract first word from each message
        first_words = [msg.split()[0].lower() if msg.split() else "" for msg in messages]
        
        # If more than 70% start with same word, it's repetitive
        if first_words:
            most_common = max(set(first_words), key=first_words.count)
            if first_words.count(most_common) / len(first_words) > 0.7:
                return True
        
        return False
