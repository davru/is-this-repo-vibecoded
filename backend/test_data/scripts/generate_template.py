"""
Helper script to generate a template datasets/repos.json file with example repositories.

This provides a starting point with some well-known repositories categorized
by their expected AI-generation likelihood.
"""

import json
from pathlib import Path


def generate_template():
    """Generate a template datasets/repos.json with example repositories"""
    
    template = {
        "repos": [
            # MANUAL - Well-established, clearly human-coded projects
            {
                "owner": "torvalds",
                "name": "linux",
                "label": "manual",
                "notes": "Linux kernel - decades of human development"
            },
            {
                "owner": "facebook",
                "name": "react",
                "label": "manual",
                "notes": "React - major open source project with large community"
            },
            {
                "owner": "django",
                "name": "django",
                "label": "manual",
                "notes": "Django web framework - long history, many contributors"
            },
            {
                "owner": "nodejs",
                "name": "node",
                "label": "manual",
                "notes": "Node.js runtime - well-established project"
            },
            {
                "owner": "golang",
                "name": "go",
                "label": "manual",
                "notes": "Go programming language - Google project"
            },
            
            # AI-ASSISTED - Projects with some AI indicators but clear human involvement
            # (You'll need to find real examples of these)
            {
                "owner": "REPLACE",
                "name": "REPLACE",
                "label": "ai-assisted",
                "notes": "Example: Project that mentions using Copilot but has real development history"
            },
            
            # VIBE-CODED - Strong indicators of heavy AI generation
            # (You'll need to find real examples - look for new repos with generic names)
            {
                "owner": "REPLACE",
                "name": "REPLACE",
                "label": "vibe-coded",
                "notes": "Example: Very new repo, created in single day, generic structure"
            }
        ],
        "labels": {
            "manual": "Manually coded by humans with no AI assistance",
            "ai-assisted": "Coded with AI assistance (Copilot, Claude, etc.) but significant human involvement",
            "vibe-coded": "Heavily AI generated with minimal human input"
        }
    }
    
    return template


def main():
    """Generate and save template file"""
    test_data_dir = Path(__file__).parent
    output_path = test_data_dir / 'repos_template.json'
    
    template = generate_template()
    
    with open(output_path, 'w') as f:
        json.dump(template, f, indent=2)
    
    print(f"Template generated: {output_path}")
    print(f"\nNext steps:")
    print(f"1. Copy repos_template.json to datasets/repos.json")
    print(f"2. Replace the REPLACE placeholders with real repositories")
    print(f"3. Add more repos to each category (aim for 10-30 per label)")
    print(f"4. Run: python run_tests.py")
    print(f"\nTips for finding repos:")
    print(f"- Manual: Look for trending repos, awesome lists, well-known OSS projects")
    print(f"- AI-assisted: Search for 'copilot' or 'AI assisted' in repo descriptions")
    print(f"- Vibe-coded: Search for recent repos (<1 month) with low engagement")


if __name__ == '__main__':
    main()
