import simpleGit from 'simple-git';
import { config } from '../config.js';

const cfg = config.commits;
const t = cfg.thresholds;

const GENERIC_MESSAGES = cfg.generic_messages;
const CONVENTIONAL_RE = new RegExp(cfg.conventional_commit_pattern);
const BRACKETED_RE = new RegExp(cfg.bracketed_tag_pattern);
const SCAFFOLDING_FILES = new Set(cfg.scaffolding_files);

export async function analyzeCommits(repoPath) {
  const git = simpleGit(repoPath);

  let log;
  try {
    log = await git.log({ maxCount: 50, '--stat': null });
  } catch {
    return { score: 0, signals: [], details: {} };
  }

  const commits = log.all;
  if (!commits.length) {
    return { score: 0, signals: [], details: {} };
  }

  let totalScore = 0;
  const signals = [];
  const details = {};

  // --- Massive initial commit ---
  const firstCommit = commits[commits.length - 1];
  const firstTotal = (firstCommit.diff?.insertions ?? 0) + (firstCommit.diff?.deletions ?? 0);
  if (firstTotal > t.massive_initial_changes) {
    const pts = Math.min(t.massive_initial_max_score, Math.floor(firstTotal / t.massive_initial_divisor));
    totalScore += pts;
    signals.push('Massive initial commit');
    details.massive_initial = firstTotal;
  }

  // --- Large commits (first 20) ---
  const first20 = commits.slice(0, 20);
  let largeCommits = 0;
  for (const c of first20) {
    if ((c.diff?.insertions ?? 0) + (c.diff?.deletions ?? 0) > t.large_commit_changes) largeCommits++;
  }
  if (largeCommits > t.large_commit_count) {
    totalScore += Math.min(t.large_commit_max_score, largeCommits * t.large_commit_multiplier);
    signals.push('Multiple large commits');
    details.large_commits = largeCommits;
  }

  // --- Commit messages ---
  const messages = commits.map((c) => c.message.split('\n')[0].trim());

  // Generic messages
  const genericCount = messages.filter((m) =>
    GENERIC_MESSAGES.includes(m.toLowerCase())
  ).length;
  if (genericCount > t.generic_count) {
    totalScore += Math.min(t.generic_max_score, genericCount * t.generic_multiplier);
    signals.push('High ratio of generic commit messages');
    details.generic_messages = genericCount;
  }

  // Conventional commits
  const conventionalCount = messages.filter((m) => CONVENTIONAL_RE.test(m)).length;
  if (conventionalCount / messages.length > t.conventional_ratio) {
    totalScore += t.conventional_score;
    signals.push('Consistent conventional commit format');
    details.conventional_commits = conventionalCount / messages.length;
  }

  // Bracketed tags
  const bracketedCount = messages.filter((m) => BRACKETED_RE.test(m)).length;
  if (bracketedCount / messages.length > t.bracketed_ratio) {
    totalScore += t.bracketed_score;
    signals.push('Highly consistent bracketed tag pattern');
    details.bracketed_tags = bracketedCount / messages.length;
  }

  // Overly descriptive (>60 chars, not merge)
  const descriptiveCount = messages.filter(
    (m) => m.length > t.descriptive_length && !m.toLowerCase().startsWith('merge')
  ).length;
  if (descriptiveCount / messages.length > t.descriptive_ratio) {
    totalScore += t.descriptive_score;
    signals.push('Overly descriptive commit messages');
    details.descriptive_messages = descriptiveCount / messages.length;
  }

  // Ultra-detailed (>150 chars)
  const ultraCount = messages.filter((m) => m.length > t.ultra_detailed_length).length;
  if (ultraCount > 0 && commits.length <= t.ultra_detailed_small_repo_commits) {
    totalScore += t.ultra_detailed_small_repo_score;
    signals.push('Ultra-detailed commit messages in small repo');
    details.ultra_detailed_commits = ultraCount;
  } else if (ultraCount >= t.ultra_detailed_count) {
    totalScore += t.ultra_detailed_score;
    signals.push('Multiple ultra-detailed commit messages');
    details.ultra_detailed_commits = ultraCount;
  }

  // README update ratio
  const readmeCount = messages.filter((m) => /readme/i.test(m)).length;
  if (readmeCount / messages.length > t.readme_ratio) {
    totalScore += t.readme_ratio_score;
    signals.push('Excessive README update commits');
    details.readme_updates = readmeCount / messages.length;
  }

  // Repetitive single-word
  const singleWords = messages.filter((m) => /^\w+$/.test(m)).map((m) => m.toLowerCase());
  if (singleWords.length >= t.single_word_min_count) {
    const freq = {};
    for (const w of singleWords) freq[w] = (freq[w] || 0) + 1;
    if (Object.values(freq).some((c) => c >= t.single_word_repeat_count)) {
      totalScore += t.single_word_score;
      signals.push('Repetitive single-word commit messages');
      details.repeated_word_commits = singleWords.length;
    }
  }

  // --- Timing ---
  const timestamps = commits
    .map((c) => new Date(c.date).getTime())
    .sort((a, b) => a - b);

  // Rapid commits
  let rapidCount = 0;
  for (let i = 1; i < timestamps.length; i++) {
    if (timestamps[i] - timestamps[i - 1] < t.rapid_commit_seconds * 1000) rapidCount++;
  }
  if (rapidCount > t.rapid_commit_count) {
    totalScore += t.rapid_commit_score;
    signals.push('Many rapid-fire commits (<1 min apart)');
    details.rapid_commits = rapidCount;
  }

  // Rapid development cycle
  const timeSpanDays =
    (timestamps[timestamps.length - 1] - timestamps[0]) / (1000 * 60 * 60 * 24);
  if (timeSpanDays < t.rapid_dev_days && timestamps.length >= t.rapid_dev_min_commits) {
    totalScore += t.rapid_dev_score;
    signals.push('Entire development in under a week');
    details.rapid_development_days = timeSpanDays.toFixed(1);
  }

  // High commits/day
  const commitsPerDay = timestamps.length / Math.max(1, timeSpanDays);
  if (commitsPerDay > t.high_frequency_per_day && timestamps.length >= t.high_frequency_min_commits) {
    totalScore += t.high_frequency_score;
    signals.push('Very high commit frequency');
    details.commits_per_day = commitsPerDay.toFixed(1);
  }

  // --- Single author ---
  const authors = new Set(commits.map((c) => c.author_email));
  if (authors.size === 1 && commits.length >= t.single_author_min_commits) {
    totalScore += t.single_author_score;
    signals.push('Single author with many commits');
    details.single_author = true;
  }

  // --- Scaffolding files ---
  const createdFiles = new Set();
  for (const c of commits) {
    if (c.diff?.files) {
      for (const f of c.diff.files) {
        createdFiles.add(f.file.split('/').pop().toLowerCase());
      }
    }
  }
  const scaffoldingCount = [...createdFiles].filter((f) => SCAFFOLDING_FILES.has(f)).length;
  if (scaffoldingCount >= t.scaffolding_min_count) {
    totalScore += t.scaffolding_score;
    signals.push('Complete project scaffolding detected');
    details.scaffolding_files = scaffoldingCount;
  }

  // --- Repetitive first-word pattern ---
  const firstWords = messages.map((m) => m.split(/\s/)[0].toLowerCase());
  const wordFreq = {};
  for (const w of firstWords) wordFreq[w] = (wordFreq[w] || 0) + 1;
  const maxWordRatio = Math.max(...Object.values(wordFreq)) / firstWords.length;
  if (maxWordRatio > t.repetitive_first_word_ratio) {
    totalScore += t.repetitive_first_word_score;
    signals.push('Repetitive commit message patterns');
    details.repetitive_patterns = maxWordRatio;
  }

  return {
    score: Math.min(100, totalScore),
    signals,
    details,
  };
}
