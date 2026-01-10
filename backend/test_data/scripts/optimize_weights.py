"""
Weight optimization script for the AI code detection analyzer.

This script:
1. Loads test results from run_tests.py
2. Calculates accuracy metrics for current weights
3. Searches for optimal weights using grid search
4. Provides recommendations for weight adjustments
"""

import json
import sys
from pathlib import Path
from typing import Dict, List, Tuple
import itertools


def load_results(results_file: str) -> Dict:
    """Load test results from JSON file"""
    test_data_dir = Path(__file__).parent
    results_path = test_data_dir / results_file
    
    with open(results_path, 'r') as f:
        return json.load(f)


def map_label_to_expected_risk(label: str) -> str:
    """Map ground truth label to expected risk level"""
    mapping = {
        'manual': 'low',
        'ai-assisted': 'medium',
        'vibe-coded': 'high'
    }
    return mapping.get(label, 'low')


def calculate_confidence_score(commit_score: int, code_score: int, metadata_score: int,
                               w_commit: float, w_code: float, w_metadata: float) -> int:
    """Calculate weighted confidence score"""
    return int(commit_score * w_commit + code_score * w_code + metadata_score * w_metadata)


def get_risk_level(confidence_score: int, threshold_high: int = 70, threshold_medium: int = 45) -> str:
    """Determine risk level based on confidence score and thresholds"""
    if confidence_score >= threshold_high:
        return 'high'
    elif confidence_score >= threshold_medium:
        return 'medium'
    else:
        return 'low'


def evaluate_weights(results: List[Dict], w_commit: float, w_code: float, w_metadata: float,
                    threshold_high: int = 70, threshold_medium: int = 45) -> Dict:
    """
    Evaluate a set of weights against the test results.
    
    Returns metrics including accuracy, precision, recall, and F1 score.
    """
    total = 0
    correct = 0
    predictions = {'low': [], 'medium': [], 'high': []}
    ground_truth = {'low': [], 'medium': [], 'high': []}
    
    for result in results:
        if 'error' in result:
            continue
            
        total += 1
        
        # Get scores
        scores = result['scores']
        commit_score = scores['commit_score']
        code_score = scores['code_score']
        metadata_score = scores['metadata_score']
        
        # Calculate confidence with new weights
        confidence = calculate_confidence_score(
            commit_score, code_score, metadata_score,
            w_commit, w_code, w_metadata
        )
        
        # Get predicted and expected risk levels
        predicted = get_risk_level(confidence, threshold_high, threshold_medium)
        expected = map_label_to_expected_risk(result['ground_truth_label'])
        
        # Track predictions
        predictions[predicted].append(result['repository'])
        ground_truth[expected].append(result['repository'])
        
        if predicted == expected:
            correct += 1
    
    if total == 0:
        return {'accuracy': 0, 'total': 0, 'correct': 0}
    
    # Calculate accuracy
    accuracy = (correct / total) * 100
    
    # Calculate per-class metrics
    class_metrics = {}
    for risk_level in ['low', 'medium', 'high']:
        tp = len(set(predictions[risk_level]) & set(ground_truth[risk_level]))
        fp = len(set(predictions[risk_level]) - set(ground_truth[risk_level]))
        fn = len(set(ground_truth[risk_level]) - set(predictions[risk_level]))
        
        precision = tp / (tp + fp) if (tp + fp) > 0 else 0
        recall = tp / (tp + fn) if (tp + fn) > 0 else 0
        f1 = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
        
        class_metrics[risk_level] = {
            'precision': precision * 100,
            'recall': recall * 100,
            'f1': f1 * 100,
            'support': len(ground_truth[risk_level])
        }
    
    return {
        'accuracy': accuracy,
        'total': total,
        'correct': correct,
        'class_metrics': class_metrics,
        'weights': {
            'commit': w_commit,
            'code': w_code,
            'metadata': w_metadata
        }
    }


def grid_search_weights(results: List[Dict], step: float = 0.05) -> List[Dict]:
    """
    Perform grid search to find optimal weights.
    
    Searches all combinations of weights that sum to 1.0.
    Returns top 10 weight combinations sorted by accuracy.
    """
    print("\nRunning grid search for optimal weights...")
    print(f"Step size: {step}")
    
    best_results = []
    
    # Generate all weight combinations that sum to 1.0
    total_combinations = 0
    for commit_w in range(0, int(1.0 / step) + 1):
        for code_w in range(0, int(1.0 / step) + 1):
            for metadata_w in range(0, int(1.0 / step) + 1):
                w_commit = commit_w * step
                w_code = code_w * step
                w_metadata = metadata_w * step
                
                # Check if weights sum to 1.0 (with small tolerance for floating point)
                if abs(w_commit + w_code + w_metadata - 1.0) < 0.001:
                    total_combinations += 1
                    
                    metrics = evaluate_weights(results, w_commit, w_code, w_metadata)
                    best_results.append(metrics)
    
    print(f"Evaluated {total_combinations} weight combinations")
    
    # Sort by accuracy (descending)
    best_results.sort(key=lambda x: x['accuracy'], reverse=True)
    
    return best_results[:10]


def analyze_results(results_file: str):
    """
    Analyze test results and provide optimization recommendations.
    """
    print(f"{'='*80}")
    print(f"WEIGHT OPTIMIZATION ANALYSIS")
    print(f"{'='*80}")
    
    # Load results
    data = load_results(results_file)
    results = data['results']
    metadata = data['metadata']
    
    print(f"\nTest Data Summary:")
    print(f"  Total repositories: {metadata['total_repos']}")
    print(f"  Successful analyses: {metadata['successful']}")
    print(f"  Failed analyses: {metadata['failed']}")
    
    # Count ground truth labels
    label_counts = {}
    for result in results:
        if 'error' not in result:
            label = result['ground_truth_label']
            label_counts[label] = label_counts.get(label, 0) + 1
    
    print(f"\nGround Truth Distribution:")
    for label, count in sorted(label_counts.items()):
        print(f"  {label}: {count}")
    
    # Evaluate current weights
    print(f"\n{'='*80}")
    print(f"CURRENT WEIGHTS PERFORMANCE")
    print(f"{'='*80}")
    
    current_metrics = evaluate_weights(results, 0.30, 0.25, 0.45)
    print(f"\nWeights: Commits=30%, Code=25%, Metadata=45%")
    print(f"Overall Accuracy: {current_metrics['accuracy']:.2f}%")
    print(f"Correct: {current_metrics['correct']}/{current_metrics['total']}")
    
    print(f"\nPer-Class Metrics:")
    for risk_level in ['low', 'medium', 'high']:
        metrics = current_metrics['class_metrics'][risk_level]
        print(f"\n  {risk_level.upper()} Risk:")
        print(f"    Precision: {metrics['precision']:.2f}%")
        print(f"    Recall: {metrics['recall']:.2f}%")
        print(f"    F1 Score: {metrics['f1']:.2f}%")
        print(f"    Support: {metrics['support']} repos")
    
    # Find optimal weights
    print(f"\n{'='*80}")
    print(f"OPTIMIZATION SEARCH")
    print(f"{'='*80}")
    
    top_weights = grid_search_weights(results, step=0.05)
    
    print(f"\nTop 10 Weight Combinations:")
    print(f"\n{'Rank':<6}{'Accuracy':<12}{'Commits':<10}{'Code':<10}{'Metadata':<10}")
    print(f"{'-'*48}")
    
    for i, metrics in enumerate(top_weights, 1):
        w = metrics['weights']
        print(f"{i:<6}{metrics['accuracy']:<12.2f}{w['commit']*100:<10.0f}{w['code']*100:<10.0f}{w['metadata']*100:<10.0f}")
    
    # Detailed view of best weights
    if top_weights:
        best = top_weights[0]
        print(f"\n{'='*80}")
        print(f"RECOMMENDED WEIGHTS")
        print(f"{'='*80}")
        
        w = best['weights']
        print(f"\nOptimal Weights:")
        print(f"  Commits: {w['commit']*100:.0f}%")
        print(f"  Code: {w['code']*100:.0f}%")
        print(f"  Metadata: {w['metadata']*100:.0f}%")
        
        print(f"\nExpected Performance:")
        print(f"  Overall Accuracy: {best['accuracy']:.2f}%")
        print(f"  Correct: {best['correct']}/{best['total']}")
        
        print(f"\nPer-Class Metrics:")
        for risk_level in ['low', 'medium', 'high']:
            metrics = best['class_metrics'][risk_level]
            print(f"\n  {risk_level.upper()} Risk:")
            print(f"    Precision: {metrics['precision']:.2f}%")
            print(f"    Recall: {metrics['recall']:.2f}%")
            print(f"    F1 Score: {metrics['f1']:.2f}%")
        
        # Compare to current weights
        improvement = best['accuracy'] - current_metrics['accuracy']
        print(f"\nImprovement over current weights: {improvement:+.2f}%")
        
        if improvement > 1.0:
            print(f"\n⚠️  RECOMMENDATION: Update weights to improve accuracy")
        elif improvement > 0:
            print(f"\n✓ Minor improvement possible, but current weights are good")
        else:
            print(f"\n✓ Current weights are already optimal!")
    else:
        improvement = 0.0
    
    # Save detailed analysis
    output_file = results_file.replace('.json', '_analysis.json')
    test_data_dir = Path(__file__).parent
    output_path = test_data_dir / output_file
    
    analysis_data = {
        'current_weights': {
            'weights': {'commit': 0.30, 'code': 0.25, 'metadata': 0.45},
            'metrics': current_metrics
        },
        'optimal_weights': top_weights[0] if top_weights else None,
        'top_10_weights': top_weights,
        'improvement': improvement
    }
    
    with open(output_path, 'w') as f:
        json.dump(analysis_data, f, indent=2)
    
    print(f"\n{'='*80}")
    print(f"Detailed analysis saved to: {output_path}")
    print(f"{'='*80}")


if __name__ == '__main__':
    import argparse
    
    parser = argparse.ArgumentParser(description='Optimize analyzer weights based on test results')
    parser.add_argument('results/results_file', help='JSON file with test results from run_tests.py')
    
    args = parser.parse_args()
    
    analyze_results(args.results_file)
