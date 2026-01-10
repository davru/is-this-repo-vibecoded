from typing import Dict, List, Optional
import re


class CodeAnalyzer:
    """Analyzes code quality and patterns to detect AI-generated code"""
    
    def __init__(self):
        self.ai_markers = [
            "TODO: Implement",
            "TODO: Add",
            "FIXME",
            "# This function",
            "# This class",
            "Helper function",
            "Utility function",
        ]
        
        self.ai_file_patterns = [
            "utils.py",
            "helpers.py",
            "constants.py",
            "config.py",
            "types.ts",
            "interfaces.ts",
        ]
    
    async def analyze(self, repo_contents: List[Dict], readme_content: Optional[str], 
                     languages: Dict) -> Dict:
        """Analyze code structure and content for AI patterns"""
        signals = []
        total_score = 0
        details = {}
        
        # Analyze file structure
        file_names = [item["name"] for item in repo_contents if item["type"] == "file"]
        common_ai_files = sum(1 for name in file_names if name.lower() in self.ai_file_patterns)
        
        if common_ai_files > 3:
            total_score += 15
            signals.append(f"Common AI-generated file names detected ({common_ai_files})")
            details["ai_file_patterns"] = common_ai_files
        
        # Analyze directory structure
        dirs = [item["name"] for item in repo_contents if item["type"] == "dir"]
        common_dirs = ["src", "lib", "utils", "components", "services", "models"]
        standard_structure_count = sum(1 for d in dirs if d.lower() in common_dirs)
        
        if standard_structure_count >= 4 and len(dirs) <= 6:
            total_score += 10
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
            lang_percentages = {lang: (bytes / total_bytes) * 100 
                              for lang, bytes in languages.items()}
            
            # Very clean language distribution (one dominant language) might indicate scaffolding
            dominant_lang = max(lang_percentages.values()) if lang_percentages else 0
            if dominant_lang > 95:
                total_score += 10
                signals.append(f"Single dominant language ({dominant_lang:.1f}%)")
                details["dominant_language_pct"] = dominant_lang
        
        # Check for boilerplate files
        boilerplate_files = [".gitignore", "package.json", "requirements.txt", 
                            "tsconfig.json", "webpack.config.js", "vite.config.js"]
        boilerplate_count = sum(1 for name in file_names if name in boilerplate_files)
        
        if boilerplate_count >= 3 and len(file_names) < 10:
            total_score += 10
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
        
        # Check for badges (AI loves adding badges)
        # Note: Multiple badges (3-5) is low severity, excessive (>5) is more concerning
        badge_patterns = [
            r'!\[.*?\]\(https://img\.shields\.io',
            r'!\[.*?\]\(https://badge',
            r'<img.*?shields\.io',
        ]
        badge_count = sum(len(re.findall(pattern, content)) for pattern in badge_patterns)
        
        if badge_count > 5:
            score += 15  # Reduced from 20
            signals.append(f"Excessive badges in README ({badge_count} badges)")
        elif badge_count > 2:
            score += 2  # Reduced from 3 to keep overall score lower
            signals.append(f"Multiple badges in README ({badge_count} badges)")
        
        # Check for overly structured README (AI loves perfect structure)
        # Raised thresholds - many OSS projects have well-structured READMEs
        section_headers = content.count("##")
        if section_headers > 15:  # Raised from 10
            score += 20
            signals.append(f"Over-engineered README structure ({section_headers} sections)")
        elif section_headers > 10:  # Raised from 6
            score += 8  # Reduced from 10
            signals.append("Highly structured README")
        
        # Check for generic project descriptions
        generic_phrases = [
            "This project",
            "This is a",
            "A simple",
            "A basic",
            "Getting Started",
            "## Installation",
            "## Usage",
            "## Features",
            "## Contributing",
            "## License",
        ]
        
        generic_count = sum(1 for phrase in generic_phrases if phrase in content)
        
        if generic_count > 7:
            score += 20
            signals.append("Templated README structure")
        elif generic_count > 5:
            score += 10
            signals.append("Generic README structure")
        
        # Check for overly detailed setup instructions (AI provides step-by-step)
        code_blocks = content.count("```")
        if code_blocks > 8:
            score += 15
            signals.append(f"Excessive code examples ({code_blocks // 2} blocks)")
        elif code_blocks > 6:
            score += 8
            signals.append("Extensive code blocks in README")
        
        # Check for table of contents (common in AI READMEs)
        if "## Table of Contents" in content or "## TOC" in content or "[TOC]" in content:
            score += 12
            signals.append("Auto-generated table of contents")
        
        # Check for placeholder text
        placeholders = ["TODO", "TBD", "[Your", "[Add", "Coming soon", "WIP"]
        placeholder_count = sum(1 for p in placeholders if p in content)
        
        if placeholder_count > 2:
            score += 25
            signals.append(f"Multiple placeholders in README ({placeholder_count})")
        elif placeholder_count > 0:
            score += 15
            signals.append(f"Placeholder text in README")
        
        # Very short README (common in quick AI projects)
        if len(content) < 300:
            score += 15
            signals.append("Minimal README (< 300 chars)")
        
        # Very long, detailed README (AI generates comprehensive docs)
        if len(content) > 5000:
            score += 18
            signals.append(f"Unusually detailed README ({len(content)} chars)")
        elif len(content) > 3000:
            score += 10
            signals.append("Very detailed README")
        
        # Check for emoji usage (AI sometimes adds emojis for "friendliness")
        emoji_pattern = r'[\U0001F300-\U0001F9FF]|[\U0001F600-\U0001F64F]'
        emoji_count = len(re.findall(emoji_pattern, content))
        if emoji_count > 8:
            score += 12
            signals.append(f"Excessive emoji usage ({emoji_count} emojis)")
        
        return score, signals
    
    async def analyze_file_content(self, content: str, filename: str) -> Dict:
        """Analyze specific file content for AI markers"""
        score = 0
        signals = []
        
        # Check for common AI comment patterns
        for marker in self.ai_markers:
            if marker in content:
                score += 5
                signals.append(f"AI marker found: {marker}")
        
        # Check for excessive comments
        lines = content.split("\n")
        comment_lines = sum(1 for line in lines if line.strip().startswith(("#", "//", "/*", "*")))
        
        if len(lines) > 10:
            comment_ratio = comment_lines / len(lines)
            if comment_ratio > 0.4:
                score += 15
                signals.append(f"High comment ratio ({comment_ratio:.1%})")
        
        return {"score": min(100, score), "signals": signals}
