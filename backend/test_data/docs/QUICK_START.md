# Testing System - Quick Start Guide

## What You'll Provide

A list of GitHub repositories with labels indicating whether they are:
- **manual** - Manually coded (no AI)
- **ai-assisted** - AI-assisted but with human involvement
- **vibe-coded** - Heavily AI generated

## How to Use

### Step 1: Add Your Repositories

Edit `backend/test_data/repos.json`:

```json
{
  "repos": [
    {
      "owner": "facebook",
      "name": "react",
      "label": "manual",
      "notes": "Well-established OSS project"
    },
    {
      "owner": "someuser",
      "name": "ai-project",
      "label": "vibe-coded",
      "notes": "Created in one day, generic structure"
    }
  ]
}
```

**Recommendations:**
- Add 10-30 repos per label type (30-90 total)
- Include diverse examples within each category
- More data = better optimization results

### Step 2: Run the Tests

```bash
cd backend/test_data
export GITHUB_TOKEN=your_token_here  # Optional but recommended
python run_tests.py
```

This analyzes all repos and saves results to `results_TIMESTAMP.json`

### Step 3: Optimize Weights

```bash
python optimize_weights.py results_TIMESTAMP.json
```

This will:
- Show current accuracy with weights (30% commits, 25% code, 45% metadata)
- Find optimal weights using grid search
- Display top 10 weight combinations
- Recommend whether to update weights

### Step 4: Apply New Weights (if recommended)

If the optimizer shows significant improvement:

1. Note the recommended weights from the output
2. Update `backend/app/main.py` (around line 136):
   ```python
   weights = {
       "commit": 0.35,    # Update these
       "code": 0.20,
       "metadata": 0.45,
   }
   ```
3. Deploy to production:
   ```bash
   cd ../..
   vercel --prod --yes
   ```

## Files Created

- `backend/test_data/repos.json` - Your labeled dataset (you edit this)
- `backend/test_data/run_tests.py` - Test runner script
- `backend/test_data/optimize_weights.py` - Optimization script
- `backend/test_data/README.md` - Detailed documentation
- `backend/test_data/generate_template.py` - Template generator

## Example Output

```
================================================================================
WEIGHT OPTIMIZATION ANALYSIS
================================================================================

Test Data Summary:
  Total repositories: 45
  Successful analyses: 45
  Failed analyses: 0

Ground Truth Distribution:
  ai-assisted: 10
  manual: 20
  vibe-coded: 15

================================================================================
CURRENT WEIGHTS PERFORMANCE
================================================================================

Weights: Commits=30%, Code=25%, Metadata=45%
Overall Accuracy: 82.22%
Correct: 37/45

Per-Class Metrics:

  LOW Risk:
    Precision: 90.00%
    Recall: 85.00%
    F1 Score: 87.44%
    Support: 20 repos

================================================================================
RECOMMENDED WEIGHTS
================================================================================

Optimal Weights:
  Commits: 35%
  Code: 20%
  Metadata: 45%

Expected Performance:
  Overall Accuracy: 88.89%
  Correct: 40/45

Improvement over current weights: +6.67%

⚠️  RECOMMENDATION: Update weights to improve accuracy
```

## Need Help?

See `backend/test_data/README.md` for:
- Detailed explanations of all metrics
- Tips for building a good dataset
- Advanced usage and troubleshooting
- Best practices

## Quick Tips

1. **Start small** - Test with 10-20 repos first
2. **Balance your dataset** - Equal numbers of each label type
3. **Use clear examples** - Pick obvious cases first, add edge cases later
4. **Set GitHub token** - Avoid rate limiting
5. **Iterate** - Run multiple rounds, refining your dataset each time

---

Ready when you provide your list of repositories!
