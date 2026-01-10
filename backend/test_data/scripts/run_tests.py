"""
Test runner for analyzing multiple repositories and collecting metrics.

This script:
1. Reads a list of labeled repositories from datasets/repos.json
2. Runs the analyzer on each repository
3. Collects detailed metrics and results
4. Saves the results for optimization analysis
"""

import asyncio
import json
import os
import sys
from pathlib import Path
from datetime import datetime
from typing import List, Dict, Any

# Add parent directory to path to import analyzer modules
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.github_client import GitHubClient
from app.analyzers.commit_analyzer import CommitAnalyzer
from app.analyzers.code_analyzer import CodeAnalyzer
from app.analyzers.metadata_analyzer import MetadataAnalyzer


async def analyze_repository(github_client: GitHubClient, owner: str, repo: str, label: str, notes: str = "") -> Dict[str, Any]:
    """
    Analyze a single repository and collect detailed metrics.
    
    Args:
        github_client: GitHub API client
        owner: Repository owner
        repo: Repository name
        label: Ground truth label (manual, ai-assisted, vibe-coded)
        notes: Additional notes about the repository
        
    Returns:
        Dictionary containing all analysis results and metrics
    """
    print(f"\n{'='*80}")
    print(f"Analyzing: {owner}/{repo}")
    print(f"Expected label: {label}")
    print(f"{'='*80}")
    
    try:
        # Fetch repository data
        repo_info = await github_client.get_repo_info(owner, repo)
        commits = await github_client.get_commits(owner, repo, per_page=50)
        languages = await github_client.get_languages(owner, repo)
        contributors = await github_client.get_contributors(owner, repo)
        repo_contents = await github_client.get_directory_contents(owner, repo)
        
        # Fetch detailed commit information
        detailed_commits = []
        for commit in commits[:20]:  # Limit to first 20 for performance
            try:
                detailed = await github_client.get_commit_details(owner, repo, commit["sha"])
                detailed_commits.append(detailed)
            except:
                detailed_commits.append(commit)
        
        # Try to get README
        readme_content = None
        for readme_name in ["README.md", "README.MD", "readme.md", "README"]:
            readme_content = await github_client.get_file_content(owner, repo, readme_name)
            if readme_content:
                break
        
        # Run analyzers
        commit_analyzer = CommitAnalyzer()
        code_analyzer = CodeAnalyzer()
        metadata_analyzer = MetadataAnalyzer()
        
        commit_results = await commit_analyzer.analyze(detailed_commits)
        code_results = await code_analyzer.analyze(repo_contents, readme_content, languages)
        metadata_results = await metadata_analyzer.analyze(repo_info, contributors)
        
        # Calculate scores
        commit_score = commit_results['score']
        code_score = code_results['score']
        metadata_score = metadata_results['score']
        
        # Current weights (30% commits, 25% code, 45% metadata)
        confidence_score = int(
            (commit_score * 0.30) +
            (code_score * 0.25) +
            (metadata_score * 0.45)
        )
        
        # Determine risk level based on current thresholds
        if confidence_score >= 70:
            risk_level = 'high'
        elif confidence_score >= 45:
            risk_level = 'medium'
        else:
            risk_level = 'low'
        
        # Collect all findings
        all_signals = {
            'commits': commit_results.get('signals', []),
            'code': code_results.get('signals', []),
            'metadata': metadata_results.get('signals', [])
        }
        
        # Count total signals
        total_signals = len(all_signals['commits']) + len(all_signals['code']) + len(all_signals['metadata'])
        
        result = {
            'repository': f"{owner}/{repo}",
            'ground_truth_label': label,
            'notes': notes,
            'timestamp': datetime.now().isoformat(),
            
            # Overall results
            'predicted_risk_level': risk_level,
            'confidence_score': confidence_score,
            
            # Individual scores
            'scores': {
                'commit_score': commit_score,
                'code_score': code_score,
                'metadata_score': metadata_score
            },
            
            # Signals breakdown
            'total_signals': total_signals,
            'signals_by_category': {
                'commits': len(all_signals['commits']),
                'code': len(all_signals['code']),
                'metadata': len(all_signals['metadata'])
            },
            
            # Detailed signals (for debugging)
            'all_signals': all_signals,
            
            # Repository metadata (for context)
            'repo_metadata': {
                'stars': repo_info.get('stargazers_count', 0),
                'forks': repo_info.get('forks_count', 0),
                'open_issues': repo_info.get('open_issues_count', 0),
                'watchers': repo_info.get('watchers_count', 0),
                'size_kb': repo_info.get('size', 0),
                'created_at': repo_info.get('created_at'),
                'updated_at': repo_info.get('updated_at'),
                'pushed_at': repo_info.get('pushed_at'),
                'language': repo_info.get('language'),
                'has_wiki': repo_info.get('has_wiki', False),
                'has_issues': repo_info.get('has_issues', False),
                'has_projects': repo_info.get('has_projects', False),
                'has_downloads': repo_info.get('has_downloads', False),
            },
            
            # Commit statistics
            'commit_stats': {
                'total_commits': len(commits),
                'commits_analyzed': len(detailed_commits)
            }
        }
        
        print(f"✓ Analysis complete")
        print(f"  Predicted: {risk_level} ({confidence_score}%)")
        print(f"  Scores: Commits={commit_score}, Code={code_score}, Metadata={metadata_score}")
        print(f"  Signals: {total_signals} total")
        
        return result
        
    except Exception as e:
        error_result = {
            'repository': f"{owner}/{repo}",
            'ground_truth_label': label,
            'notes': notes,
            'timestamp': datetime.now().isoformat(),
            'error': str(e),
            'error_type': type(e).__name__
        }
        print(f"✗ Error: {e}")
        return error_result


async def run_tests(input_file: str = 'datasets/repos.json', output_file: str | None = None):
    """
    Run tests on all repositories in the input file.
    
    Args:
        input_file: Path to JSON file with labeled repositories
        output_file: Path to save results (defaults to results_TIMESTAMP.json)
    """
    # Load test repositories
    test_data_dir = Path(__file__).parent
    input_path = test_data_dir / input_file
    
    print(f"Loading test repositories from: {input_path}")
    
    with open(input_path, 'r') as f:
        data = json.load(f)
    
    repos = data['repos']
    print(f"Found {len(repos)} repositories to analyze")
    
    # Check for GitHub token
    github_token = os.getenv('GITHUB_TOKEN')
    if not github_token:
        print("\nWARNING: GITHUB_TOKEN not set. Rate limits will be very low (60/hour).")
        print("Set GITHUB_TOKEN environment variable for higher limits (5000/hour).\n")
    
    # Initialize GitHub client
    github_client = GitHubClient()
    
    # Run analysis on each repository
    results = []
    successful = 0
    failed = 0
    
    for i, repo in enumerate(repos, 1):
        print(f"\n[{i}/{len(repos)}]")
        
        result = await analyze_repository(
            github_client,
            repo['owner'],
            repo['name'],
            repo['label'],
            repo.get('notes', '')
        )
        
        results.append(result)
        
        if 'error' in result:
            failed += 1
        else:
            successful += 1
        
        # Rate limiting: small delay between requests
        if i < len(repos):
            await asyncio.sleep(0.5)
    
    # Save results
    if output_file is None:
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        output_file = f'results/results_{timestamp}.json'
    
    output_path = test_data_dir / output_file
    
    results_data = {
        'metadata': {
            'timestamp': datetime.now().isoformat(),
            'total_repos': len(repos),
            'successful': successful,
            'failed': failed,
            'input_file': input_file
        },
        'results': results
    }
    
    with open(output_path, 'w') as f:
        json.dump(results_data, f, indent=2)
    
    print(f"\n{'='*80}")
    print(f"Test run complete!")
    print(f"{'='*80}")
    print(f"Total repositories: {len(repos)}")
    print(f"Successful: {successful}")
    print(f"Failed: {failed}")
    print(f"\nResults saved to: {output_path}")
    print(f"\nNext steps:")
    print(f"1. Review the results in {output_file}")
    print(f"2. Run the optimizer: python optimize_weights.py {output_file}")
    
    return results_data


if __name__ == '__main__':
    import argparse
    
    parser = argparse.ArgumentParser(description='Run analyzer tests on labeled repositories')
    parser.add_argument('--input', '-i', default='datasets/repos.json', help='Input JSON file with labeled repos')
    parser.add_argument('--output', '-o', help='Output JSON file for results (default: results_TIMESTAMP.json)')
    
    args = parser.parse_args()
    
    asyncio.run(run_tests(args.input, args.output))
