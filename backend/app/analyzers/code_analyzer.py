from typing import Dict, List, Optional
import re

from app.shared_config import CONFIG

_cfg = CONFIG["code"]
_t = _cfg["thresholds"]
_rt = _cfg["readme"]["thresholds"]

_AI_FILE_PATTERNS = [p.lower() for p in _cfg["ai_file_patterns"]]
_COMMON_DIRS = [d.lower() for d in _cfg["common_dirs"]]
_BOILERPLATE_FILES = _cfg["boilerplate_files"]
_AI_MARKERS = _cfg["ai_markers"]
_GENERIC_PHRASES = _cfg["readme"]["generic_phrases"]
_PLACEHOLDER_TOKENS = _cfg["readme"]["placeholder_tokens"]


class CodeAnalyzer:
    """Analyzes code quality and patterns to detect AI-generated code"""

    async def analyze(self, repo_contents: List[Dict], readme_content: Optional[str],
                     languages: Dict) -> Dict:
        """Analyze code structure and content for AI patterns"""
        signals = []
        total_score = 0
        details = {}

        # Analyze file structure
        file_names = [item["name"] for item in repo_contents if item["type"] == "file"]
        common_ai_files = sum(1 for name in file_names if name.lower() in _AI_FILE_PATTERNS)

        if common_ai_files > _t["ai_file_count"]:
            total_score += _t["ai_file_score"]
            signals.append(f"Common AI-generated file names detected ({common_ai_files})")
            details["ai_file_patterns"] = common_ai_files

        # Analyze directory structure
        dirs = [item["name"] for item in repo_contents if item["type"] == "dir"]
        standard_structure_count = sum(1 for d in dirs if d.lower() in _COMMON_DIRS)

        if standard_structure_count >= _t["standard_dirs_min"] and len(dirs) <= _t["standard_dirs_max_total"]:
            total_score += _t["standard_dirs_score"]
            signals.append("Highly standardized directory structure")
            details["standard_dirs"] = standard_structure_count

        # Analyze README
        if readme_content:
            readme_score, readme_signals = self._analyze_readme(readme_content)
            total_score += readme_score
            signals.extend(readme_signals)
            details["readme_analysis"] = readme_signals

        # Analyze language distribution
        if languages:
            total_bytes = sum(languages.values())
            lang_percentages = {lang: (bytes_val / total_bytes) * 100
                              for lang, bytes_val in languages.items()}

            dominant_lang = max(lang_percentages.values()) if lang_percentages else 0
            if dominant_lang > 95:
                total_score += 10
                signals.append(f"Single dominant language ({dominant_lang:.1f}%)")
                details["dominant_language_pct"] = dominant_lang

        # Check for boilerplate files
        boilerplate_count = sum(1 for name in file_names if name in _BOILERPLATE_FILES)

        if boilerplate_count >= _t["boilerplate_min"] and len(file_names) < _t["boilerplate_max_files"]:
            total_score += _t["boilerplate_score"]
            signals.append("High ratio of boilerplate to custom files")
            details["boilerplate_ratio"] = f"{boilerplate_count}/{len(file_names)}"

        return {
            "score": min(100, total_score),
            "signals": signals,
            "details": details
        }

    def _analyze_readme(self, content: str) -> tuple[int, List[str]]:
        """Analyze README content for AI patterns"""
        score = 0
        signals = []

        # Check for badges
        badge_patterns = [
            r'!\[.*?\]\(https://img\.shields\.io',
            r'!\[.*?\]\(https://badge',
            r'<img.*?shields\.io',
        ]
        badge_count = sum(len(re.findall(pattern, content)) for pattern in badge_patterns)

        if badge_count > _rt["badge_high"]:
            score += _rt["badge_high_score"]
            signals.append(f"Excessive badges in README ({badge_count} badges)")
        elif badge_count > _rt["badge_low"]:
            score += _rt["badge_low_score"]
            signals.append(f"Multiple badges in README ({badge_count} badges)")

        # Check for overly structured README
        section_headers = content.count("##")
        if section_headers > _rt["sections_high"]:
            score += _rt["sections_high_score"]
            signals.append(f"Over-engineered README structure ({section_headers} sections)")
        elif section_headers > _rt["sections_low"]:
            score += _rt["sections_low_score"]
            signals.append("Highly structured README")

        # Check for generic project descriptions
        generic_count = sum(1 for phrase in _GENERIC_PHRASES if phrase.lower() in content.lower())

        if generic_count > _rt["generic_high"]:
            score += _rt["generic_high_score"]
            signals.append("Templated README structure")
        elif generic_count > _rt["generic_low"]:
            score += _rt["generic_low_score"]
            signals.append("Generic README structure")

        # Check for code blocks
        code_blocks = content.count("```")
        if code_blocks > _rt["code_blocks_high"]:
            score += _rt["code_blocks_high_score"]
            signals.append(f"Excessive code examples ({code_blocks // 2} blocks)")
        elif code_blocks > _rt["code_blocks_low"]:
            score += _rt["code_blocks_low_score"]
            signals.append("Extensive code blocks in README")

        # Check for table of contents
        if "## Table of Contents" in content or "## TOC" in content or "[TOC]" in content:
            score += _rt["toc_score"]
            signals.append("Auto-generated table of contents")

        # Check for placeholder text
        placeholder_count = sum(1 for p in _PLACEHOLDER_TOKENS if p in content)

        if placeholder_count > _rt["placeholder_high"]:
            score += _rt["placeholder_high_score"]
            signals.append(f"Multiple placeholders in README ({placeholder_count})")
        elif placeholder_count > 0:
            score += _rt["placeholder_low_score"]
            signals.append("Placeholder text in README")

        # README length
        if len(content) < _rt["length_min"]:
            score += _rt["length_min_score"]
            signals.append(f"Minimal README (< {_rt['length_min']} chars)")
        elif len(content) > _rt["length_very_long"]:
            score += _rt["length_very_long_score"]
            signals.append(f"Unusually detailed README ({len(content)} chars)")
        elif len(content) > _rt["length_long"]:
            score += _rt["length_long_score"]
            signals.append("Very detailed README")

        # Check for emoji usage
        emoji_pattern = r'[\U0001F300-\U0001F9FF]|[\U0001F600-\U0001F64F]'
        emoji_count = len(re.findall(emoji_pattern, content))
        if emoji_count > _rt["emoji_count"]:
            score += _rt["emoji_score"]
            signals.append(f"Excessive emoji usage ({emoji_count} emojis)")

        return score, signals

    async def analyze_file_content(self, content: str, filename: str) -> Dict:
        """Analyze specific file content for AI markers"""
        score = 0
        signals = []

        for marker in _AI_MARKERS:
            if marker in content:
                score += _t["marker_score_per_hit"]
                signals.append(f"AI marker found: {marker}")

        lines = content.split("\n")
        comment_lines = sum(1 for line in lines if line.strip().startswith(("#", "//", "/*", "*")))

        if len(lines) > _t["comment_min_lines"]:
            comment_ratio = comment_lines / len(lines)
            if comment_ratio > _t["comment_ratio"]:
                score += _t["comment_max_score"]
                signals.append(f"High comment ratio ({comment_ratio:.1%})")

        return {"score": min(100, score), "signals": signals}
