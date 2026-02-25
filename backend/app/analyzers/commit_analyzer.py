from typing import Dict, List
from datetime import datetime
import re

from app.shared_config import CONFIG

_cfg = CONFIG["commits"]
_t = _cfg["thresholds"]

_GENERIC_MESSAGES = _cfg["generic_messages"]
_CONVENTIONAL_RE = re.compile(_cfg["conventional_commit_pattern"])
_BRACKETED_RE = re.compile(_cfg["bracketed_tag_pattern"])
_SCAFFOLDING_FILES = set(f.lower() for f in _cfg["scaffolding_files"])


class CommitAnalyzer:
    """Analyzes commit patterns to detect AI-generated code"""

    async def analyze(self, commits: List[Dict]) -> Dict:
        """Analyze commit patterns and return score with details"""
        if not commits:
            return {"score": 0, "signals": [], "details": {}}

        signals = []
        total_score = 0
        details = {}

        # Check for massive initial commit
        first_commit = commits[-1]
        if "stats" in first_commit:
            total_changes = first_commit["stats"].get("total", 0)
            if total_changes > _t["massive_initial_changes"]:
                score = min(_t["massive_initial_max_score"], int(total_changes / _t["massive_initial_divisor"]))
                total_score += score
                signals.append(f"Massive initial commit ({total_changes} changes)")
                details["massive_initial"] = total_changes

        # Analyze commit sizes (first 20)
        large_commits = 0
        for commit in commits[:20]:
            if "stats" in commit:
                total_changes = commit["stats"].get("total", 0)
                if total_changes > _t["large_commit_changes"]:
                    large_commits += 1

        if large_commits > _t["large_commit_count"]:
            score = min(_t["large_commit_max_score"], large_commits * _t["large_commit_multiplier"])
            total_score += score
            signals.append(f"Multiple large commits detected ({large_commits}/20)")
            details["large_commits"] = large_commits

        # Check for simultaneous file creation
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

            for timestamp, files in file_timestamps.items():
                if len(files) > _t["simultaneous_files"]:
                    total_score += _t["simultaneous_files_score"]
                    signals.append(f"Multiple files created simultaneously ({len(files)} files)")
                    details["simultaneous_files"] = len(files)
                    break

        # Analyze commit messages
        generic_count = 0
        conventional_count = 0
        bracketed_tags_count = 0
        descriptive_count = 0
        ultra_detailed_count = 0
        readme_update_count = 0

        for commit in commits[:30]:
            message = commit.get("commit", {}).get("message", "").strip()
            message_lower = message.lower()
            first_line = message.split('\n')[0]

            if message_lower in _GENERIC_MESSAGES:
                generic_count += 1

            if _CONVENTIONAL_RE.match(message_lower):
                conventional_count += 1

            if _BRACKETED_RE.match(message_lower):
                bracketed_tags_count += 1

            if len(first_line) > _t["descriptive_length"] and not message.startswith("Merge"):
                descriptive_count += 1

            if len(first_line) > _t["ultra_detailed_length"]:
                ultra_detailed_count += 1

            if re.search(r"update.*readme|readme.*update", message_lower):
                readme_update_count += 1

        if generic_count > _t["generic_count"]:
            score = min(_t["generic_max_score"], generic_count * _t["generic_multiplier"])
            total_score += score
            signals.append(f"Generic commit messages ({generic_count}/30)")
            details["generic_messages"] = generic_count

        total_commits_checked = min(len(commits), 30)
        conventional_ratio = conventional_count / max(total_commits_checked, 1)
        if conventional_ratio > _t["conventional_ratio"]:
            total_score += _t["conventional_score"]
            signals.append(f"Highly structured commit messages ({conventional_count}/{total_commits_checked})")
            details["conventional_commits"] = conventional_count

        bracketed_ratio = bracketed_tags_count / max(total_commits_checked, 1)
        if bracketed_ratio > _t["bracketed_ratio"]:
            total_score += _t["bracketed_score"]
            signals.append(f"Bracketed commit tags pattern ({bracketed_tags_count}/{total_commits_checked})")
            details["bracketed_tags"] = bracketed_tags_count

        descriptive_ratio = descriptive_count / max(total_commits_checked, 1)
        if descriptive_ratio > _t["descriptive_ratio"]:
            total_score += _t["descriptive_score"]
            signals.append(f"Overly descriptive commit messages ({descriptive_count}/{total_commits_checked})")
            details["descriptive_messages"] = descriptive_count

        if ultra_detailed_count > 0 and len(commits) <= _t["ultra_detailed_small_repo_commits"]:
            total_score += _t["ultra_detailed_small_repo_score"]
            signals.append("Ultra-detailed commit message in small repo")
            details["ultra_detailed_commits"] = ultra_detailed_count
        elif ultra_detailed_count >= _t["ultra_detailed_count"]:
            total_score += _t["ultra_detailed_score"]
            signals.append(f"Multiple ultra-detailed commits ({ultra_detailed_count})")
            details["ultra_detailed_commits"] = ultra_detailed_count

        readme_ratio = readme_update_count / max(total_commits_checked, 1)
        if readme_ratio > _t["readme_ratio"]:
            total_score += _t["readme_ratio_score"]
            signals.append(f"Excessive README updates ({readme_update_count}/{total_commits_checked})")
            details["readme_updates"] = readme_update_count

        # Repetitive single-word commits
        messages_first_30 = [c.get("commit", {}).get("message", "").strip().lower() for c in commits[:30]]
        single_word_commits = [msg for msg in messages_first_30 if len(msg.split()) == 1]
        if len(single_word_commits) >= _t["single_word_min_count"]:
            from collections import Counter
            word_counts = Counter(single_word_commits)
            most_common_word, count = word_counts.most_common(1)[0] if word_counts else ("", 0)
            if count >= _t["single_word_repeat_count"]:
                total_score += _t["single_word_score"]
                signals.append(f"Repeated single-word commits ('{most_common_word}' x{count})")
                details["repeated_word_commits"] = f"{most_common_word} ({count})"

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

        if len(timestamps) > _t["rapid_commit_count"]:
            timestamps.sort()
            rapid_commits = 0
            for i in range(1, len(timestamps)):
                diff = (timestamps[i] - timestamps[i-1]).total_seconds()
                if diff < _t["rapid_commit_seconds"]:
                    rapid_commits += 1

            if rapid_commits > _t["rapid_commit_count"]:
                total_score += _t["rapid_commit_score"]
                signals.append(f"Rapid commit sequences detected ({rapid_commits} commits)")
                details["rapid_commits"] = rapid_commits

            if len(timestamps) >= 5:
                time_span = (timestamps[-1] - timestamps[0]).total_seconds() / 86400
                commits_per_day = len(timestamps) / max(time_span, 1)

                if time_span < _t["rapid_dev_days"] and len(timestamps) >= _t["rapid_dev_min_commits"]:
                    total_score += _t["rapid_dev_score"]
                    signals.append(f"Rapid development cycle ({len(timestamps)} commits in {time_span:.1f} days)")
                    details["rapid_development_days"] = round(time_span, 1)

                if commits_per_day > _t["high_frequency_per_day"] and len(timestamps) >= _t["high_frequency_min_commits"]:
                    total_score += _t["high_frequency_score"]
                    signals.append(f"Unusually high commit frequency ({commits_per_day:.1f} commits/day)")
                    details["commits_per_day"] = round(commits_per_day, 1)

        # Single author pattern
        if len(authors) == 1 and len(commits) >= _t["single_author_min_commits"]:
            total_score += _t["single_author_score"]
            signals.append("Single author for all commits")
            details["single_author"] = True

        # AI-typical file patterns in commits
        created_ai_files = set()
        for commit in commits[:20]:
            if "files" in commit:
                for file_info in commit.get("files", []):
                    filename = file_info.get("filename", "").split("/")[-1].lower()
                    if file_info.get("status") == "added":
                        if filename in _SCAFFOLDING_FILES:
                            created_ai_files.add(filename)

        if len(created_ai_files) >= _t["scaffolding_min_count"]:
            total_score += _t["scaffolding_score"]
            signals.append(f"Complete project scaffolding ({len(created_ai_files)} config files)")
            details["scaffolding_files"] = len(created_ai_files)

        # Repetitive commit message patterns
        messages = [c.get("commit", {}).get("message", "") for c in commits[:20]]
        if self._has_repetitive_patterns(messages):
            total_score += _t["repetitive_first_word_score"]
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

        first_words = [msg.split()[0].lower() if msg.split() else "" for msg in messages]

        if first_words:
            most_common = max(set(first_words), key=first_words.count)
            if first_words.count(most_common) / len(first_words) > _t["repetitive_first_word_ratio"]:
                return True

        return False
