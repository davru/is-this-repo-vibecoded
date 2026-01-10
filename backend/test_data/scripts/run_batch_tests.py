"""
Batch test runner for large repository datasets.

This script runs tests in batches to avoid timeouts and rate limiting,
saving progress incrementally so you can resume if interrupted.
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
    """
    print(f"  Analyzing: {owner}/{repo} (expected: {label})")
    
    try:
        # Fetch repository data
        repo_info = await github_client.get_repo_info(owner, repo)
        commits = await github_client.get_commits(owner, repo, per_page=50)
        languages = await github_client.get_languages(owner, repo)
        contributors = await github_client.get_contributors(owner, repo)
        repo_contents = await github_client.get_directory_contents(owner, repo)
        
        # Fetch detailed commit information
        detailed_commits = []
        for commit in commits[:20]:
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
        
        # Calculate scores with current weights
        commit_score = commit_results['score']
        code_score = code_results['score']
        metadata_score = metadata_results['score']
        
        # Current weights (25% commits, 30% code, 45% metadata)
        confidence_score = int(
            (commit_score * 0.25) +
            (code_score * 0.30) +
            (metadata_score * 0.45)
        )
        
        # Determine risk level
        if confidence_score >= 70:
            risk_level = 'high'
        elif confidence_score >= 45:
            risk_level = 'medium'
        else:
            risk_level = 'low'
        
        # Collect all signals
        all_signals = {
            'commits': commit_results.get('signals', []),
            'code': code_results.get('signals', []),
            'metadata': metadata_results.get('signals', [])
        }
        
        total_signals = len(all_signals['commits']) + len(all_signals['code']) + len(all_signals['metadata'])
        
        result = {
            'repository': f"{owner}/{repo}",
            'ground_truth_label': label,
            'notes': notes,
            'timestamp': datetime.now().isoformat(),
            'predicted_risk_level': risk_level,
            'confidence_score': confidence_score,
            'scores': {
                'commit_score': commit_score,
                'code_score': code_score,
                'metadata_score': metadata_score
            },
            'total_signals': total_signals,
            'signals_by_category': {
                'commits': len(all_signals['commits']),
                'code': len(all_signals['code']),
                'metadata': len(all_signals['metadata'])
            },
            'all_signals': all_signals,
            'repo_metadata': {
                'stars': repo_info.get('stargazers_count', 0),
                'forks': repo_info.get('forks_count', 0),
                'open_issues': repo_info.get('open_issues_count', 0),
                'size_kb': repo_info.get('size', 0),
                'created_at': repo_info.get('created_at'),
                'language': repo_info.get('language'),
            },
            'commit_stats': {
                'total_commits': len(commits),
                'commits_analyzed': len(detailed_commits)
            }
        }
        
        print(f"    ✓ {risk_level.upper()} ({confidence_score}%) - Scores: C={commit_score} Co={code_score} M={metadata_score}")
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
        print(f"    ✗ Error: {e}")
        return error_result


async def run_batch(repos: List[Dict], batch_num: int, output_file: Path):
    """Run a batch of repositories"""
    github_client = GitHubClient()
    results = []
    
    print(f"\n{'='*80}")
    print(f"BATCH {batch_num}: {len(repos)} repositories")
    print(f"{'='*80}")
    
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
        
        # Small delay to avoid rate limiting
        if i < len(repos):
            await asyncio.sleep(0.5)
    
    # Save batch results
    batch_data = {
        'batch_num': batch_num,
        'timestamp': datetime.now().isoformat(),
        'total_repos': len(repos),
        'results': results
    }
    
    batch_file = output_file.parent / f"{output_file.stem}_batch{batch_num}.json"
    with open(batch_file, 'w') as f:
        json.dump(batch_data, f, indent=2)
    
    print(f"\n✓ Batch {batch_num} complete: {len(results)} repos analyzed")
    print(f"  Saved to: {batch_file}")
    
    return results


async def run_batch_tests(input_file: str = 'repos_filtered.json', batch_size: int = 10):
    """
    Run tests in batches and combine results.
    """
    test_data_dir = Path(__file__).parent
    input_path = test_data_dir / input_file
    
    print(f"{'='*80}")
    print(f"BATCH TEST RUNNER")
    print(f"{'='*80}")
    print(f"Input: {input_path}")
    print(f"Batch size: {batch_size} repos")
    
    # Load test repositories
    with open(input_path, 'r') as f:
        data = json.load(f)
    
    all_repos = data['repos']
    total_repos = len(all_repos)
    num_batches = (total_repos + batch_size - 1) // batch_size
    
    print(f"Total repositories: {total_repos}")
    print(f"Number of batches: {num_batches}")
    
    # Check for GitHub token
    github_token = os.getenv('GITHUB_TOKEN')
    if not github_token:
        print("\n⚠️  WARNING: GITHUB_TOKEN not set!")
        print("Rate limits: 60/hour without token, 5000/hour with token")
        print("For 76 repos, you NEED a token to avoid rate limiting.\n")
    
    # Run batches
    all_results = []
    successful = 0
    failed = 0
    
    for batch_num in range(1, num_batches + 1):
        start_idx = (batch_num - 1) * batch_size
        end_idx = min(start_idx + batch_size, total_repos)
        batch_repos = all_repos[start_idx:end_idx]
        
        batch_results = await run_batch(batch_repos, batch_num, test_data_dir / 'batch_results')
        
        all_results.extend(batch_results)
        
        # Count successes/failures
        for result in batch_results:
            if 'error' in result:
                failed += 1
            else:
                successful += 1
        
        print(f"\nProgress: {len(all_results)}/{total_repos} repos ({successful} successful, {failed} failed)")
        
        # Delay between batches to be nice to GitHub API
        if batch_num < num_batches:
            print(f"Waiting 10 seconds before next batch...")
            await asyncio.sleep(10)
    
    # Combine all results
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    combined_file = test_data_dir / f'results/results_full_{timestamp}.json'
    
    combined_data = {
        'metadata': {
            'timestamp': datetime.now().isoformat(),
            'total_repos': total_repos,
            'successful': successful,
            'failed': failed,
            'input_file': input_file,
            'batch_size': batch_size,
            'num_batches': num_batches
        },
        'results': all_results
    }
    
    with open(combined_file, 'w') as f:
        json.dump(combined_data, f, indent=2)
    
    print(f"\n{'='*80}")
    print(f"ALL BATCHES COMPLETE!")
    print(f"{'='*80}")
    print(f"Total repositories: {total_repos}")
    print(f"Successful: {successful}")
    print(f"Failed: {failed}")
    print(f"Success rate: {(successful/total_repos)*100:.1f}%")
    print(f"\nCombined results saved to: {combined_file}")
    print(f"\nNext step:")
    print(f"  python optimize_weights.py {combined_file.name}")
    
    return combined_data


if __name__ == '__main__':
    import argparse
    
    parser = argparse.ArgumentParser(description='Run batch tests on labeled repositories')
    parser.add_argument('--input', '-i', default='repos_filtered.json', help='Input JSON file')
    parser.add_argument('--batch-size', '-b', type=int, default=10, help='Number of repos per batch')
    
    args = parser.parse_args()
    
    asyncio.run(run_batch_tests(args.input, args.batch_size))
