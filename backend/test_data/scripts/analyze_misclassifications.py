#!/usr/bin/env python3
"""
Analyze which repos are being "misclassified" and why
"""

import json
from collections import defaultdict

# Load results
with open('results/results_combined_60repos.json', 'r') as f:
    data = json.load(f)

results = data['results']

# Map labels to expected risk levels
EXPECTED_RISK = {
    "manual": "low",
    "manual-with-boilerplate": "low", 
    "manual-with-ai-help": "low",
    "ai-assisted": "medium",  # Could be low or medium
    "vibe-coded": "high",     # Should be high, possibly medium
}

# Define what counts as correct classification
def is_correct(ground_truth, predicted_risk, confidence):
    if ground_truth in ["manual", "manual-with-boilerplate", "manual-with-ai-help"]:
        # These should be LOW
        return predicted_risk == "low"
    elif ground_truth == "ai-assisted":
        # Could be LOW or MEDIUM, both acceptable
        return predicted_risk in ["low", "medium"]
    elif ground_truth == "vibe-coded":
        # Should ideally be HIGH or MEDIUM
        return predicted_risk in ["medium", "high"]
    return False

# Analyze results
misclassified = []
correct = []

for result in results:
    if 'error' in result:
        continue
    
    repo = result['repository']
    ground_truth = result.get('ground_truth_label')
    predicted = result['predicted_risk_level']
    confidence = result['confidence_score']
    notes = result.get('notes', '')
    
    if is_correct(ground_truth, predicted, confidence):
        correct.append(result)
    else:
        misclassified.append(result)

# Print summary
print("=" * 80)
print(f"CLASSIFICATION ANALYSIS")
print("=" * 80)
print(f"Total repos analyzed: {len(results) - 6} (6 failed)")
print(f"Correct: {len(correct)}")
print(f"Misclassified: {len(misclassified)}")
print(f"Accuracy: {len(correct) / (len(correct) + len(misclassified)) * 100:.1f}%")
print()

# Group misclassifications by ground truth label
by_label = defaultdict(list)
for result in misclassified:
    by_label[result['ground_truth_label']].append(result)

print("=" * 80)
print("MISCLASSIFICATIONS BY CATEGORY")
print("=" * 80)

for label in sorted(by_label.keys()):
    repos = by_label[label]
    print(f"\n{label.upper()} (expected: {EXPECTED_RISK.get(label, 'unknown')})")
    print(f"Misclassified: {len(repos)}")
    print()
    
    for r in sorted(repos, key=lambda x: x['confidence_score'], reverse=True):
        repo = r['repository']
        predicted = r['predicted_risk_level']
        confidence = r['confidence_score']
        notes = r.get('notes', '')
        
        print(f"  {repo}")
        print(f"    Predicted: {predicted} ({confidence}%)")
        print(f"    Notes: {notes}")
        print(f"    Signals: {r['total_signals']} total")
        
        # Show top signals
        signals = r.get('all_signals', {})
        all_signals_list = []
        for category in ['commits', 'code', 'metadata']:
            for signal in signals.get(category, []):
                all_signals_list.append(f"{category}: {signal}")
        
        if all_signals_list:
            print(f"    Top signals:")
            for signal in all_signals_list[:3]:
                print(f"      - {signal}")
        print()

# Analyze "vibe-coded" repos that got LOW 
print("=" * 80)
print("DETAILED: 'VIBE-CODED' REPOS CLASSIFIED AS LOW RISK")
print("=" * 80)
print()

vibe_coded_low = [r for r in results 
                   if r.get('ground_truth_label') == 'vibe-coded' 
                   and r.get('predicted_risk_level') == 'low'
                   and 'error' not in r]

print(f"Found {len(vibe_coded_low)} 'vibe-coded' repos classified as LOW risk")
print()

for r in sorted(vibe_coded_low, key=lambda x: x['confidence_score']):
    print(f"{r['repository']} - {r['confidence_score']}%")
    print(f"  {r.get('notes', '')}")
    
    # Check if it's actually an AI tool vs AI-generated code
    desc = r['repo_metadata'].get('description', '').lower()
    stars = r['repo_metadata'].get('stars', 0)
    
    print(f"  Stars: {stars:,}")
    
    # Show why it got low score
    scores = r['scores']
    print(f"  Scores: commit={scores['commit_score']}% code={scores['code_score']}% metadata={scores['metadata_score']}%")
    print()

# Show what "manual" repos got highest scores
print("=" * 80)
print("'MANUAL' REPOS WITH HIGHEST CONFIDENCE (potential false positives)")
print("=" * 80)
print()

manual_repos = [r for r in results 
                if r.get('ground_truth_label') == 'manual'
                and 'error' not in r]

for r in sorted(manual_repos, key=lambda x: x['confidence_score'], reverse=True)[:5]:
    print(f"{r['repository']} - {r['confidence_score']}% ({r['predicted_risk_level']})")
    print(f"  {r.get('notes', '')}")
    scores = r['scores']
    print(f"  Scores: commit={scores['commit_score']}% code={scores['code_score']}% metadata={scores['metadata_score']}%")
    print()
