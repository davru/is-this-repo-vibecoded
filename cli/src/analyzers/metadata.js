import simpleGit from 'simple-git';
import { readFileSync, readdirSync, existsSync } from 'fs';
import { join } from 'path';
import { config } from '../config.js';

const cfg = config.metadata;
const t = cfg.thresholds;
const AI_KEYWORDS = cfg.ai_keywords;

export async function analyzeMetadata(repoPath) {
  const git = simpleGit(repoPath);
  let totalScore = 0;
  const signals = [];
  const details = {};

  // --- Repo age (from first commit) ---
  let firstCommitDate;
  let latestCommitDate;
  try {
    const firstLog = await git.log({ maxCount: 1, '--reverse': null });
    const latestLog = await git.log({ maxCount: 1 });
    firstCommitDate = firstLog.all[0] ? new Date(firstLog.all[0].date) : null;
    latestCommitDate = latestLog.all[0] ? new Date(latestLog.all[0].date) : null;
  } catch { /* ignore */ }

  if (firstCommitDate) {
    const ageDays = (Date.now() - firstCommitDate.getTime()) / (1000 * 60 * 60 * 24);
    details.repo_age_days = ageDays.toFixed(1);

    if (ageDays < t.age_very_new_days) {
      totalScore += t.age_very_new_score;
      signals.push(`Very new repository (${ageDays.toFixed(1)} days old)`);
    } else if (ageDays < t.age_new_days) {
      totalScore += t.age_new_score;
      signals.push(`New repository (${ageDays.toFixed(1)} days old)`);
    }

    // Rapid population
    if (latestCommitDate && firstCommitDate) {
      const diffMinutes = (latestCommitDate.getTime() - firstCommitDate.getTime()) / (1000 * 60);
      if (diffMinutes < t.rapid_population_minutes && diffMinutes >= 0) {
        totalScore += t.rapid_population_score;
        signals.push('Repository populated very quickly');
        details.rapid_population = true;
      }
    }
  }

  // --- Contributors ---
  try {
    const log = await git.log({ maxCount: 100 });
    const authors = new Set(log.all.map((c) => c.author_email));
    details.contributor_count = authors.size;

    if (authors.size === 1) {
      totalScore += t.single_contributor_score;
      signals.push('Single contributor');
    } else if (authors.size === 0) {
      totalScore += t.no_contributors_score;
      signals.push('No contributors found');
    }
  } catch { /* ignore */ }

  // --- Package metadata (package.json) ---
  const pkgPath = join(repoPath, 'package.json');
  if (existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));
      const desc = pkg.description || '';

      if (!desc) {
        totalScore += t.no_description_score;
        signals.push('No project description');
        details.no_description = true;
      } else if (desc.length > t.long_description_length) {
        totalScore += t.long_description_score;
        signals.push('Overly long project description');
        details.long_description = true;
      }

      // AI keywords in description or name
      const combinedText = `${pkg.name || ''} ${desc} ${(pkg.keywords || []).join(' ')}`.toLowerCase();
      const hasAI = AI_KEYWORDS.some((kw) => combinedText.includes(kw));
      if (hasAI) {
        totalScore += t.ai_keyword_score;
        signals.push('AI-related keywords in project metadata');
        details.ai_mention = true;
      }

      details.dependency_count = Object.keys(pkg.dependencies || {}).length +
        Object.keys(pkg.devDependencies || {}).length;

    } catch { /* ignore */ }
  }

  // --- Repo size ---
  const rootEntries = readdirSync(repoPath, { withFileTypes: true });
  const fileCount = rootEntries.filter((e) => e.isFile() && !e.name.startsWith('.')).length;
  const dirCount = rootEntries.filter((e) => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules').length;

  if (fileCount + dirCount < 5) {
    totalScore += t.size_small_score;
    signals.push('Very small repository');
    details.small_repo = true;
  }

  // --- No tests ---
  const hasTests = rootEntries.some((e) =>
    e.isDirectory() && ['test', 'tests', '__tests__', 'spec'].includes(e.name.toLowerCase())
  );
  if (!hasTests) {
    const hasTestFiles = rootEntries.some((e) =>
      e.isFile() && /\.(test|spec)\.(js|ts|jsx|tsx|py)$/.test(e.name)
    );
    if (!hasTestFiles) {
      totalScore += t.no_tests_score;
      signals.push('No test directory or test files found');
      details.no_tests = true;
    }
  }

  // --- No CI/CD ---
  const hasCi =
    existsSync(join(repoPath, '.github', 'workflows')) ||
    existsSync(join(repoPath, '.gitlab-ci.yml')) ||
    existsSync(join(repoPath, '.circleci'));
  if (!hasCi) {
    totalScore += t.no_ci_score;
    signals.push('No CI/CD configuration found');
    details.no_ci = true;
  }

  return {
    score: Math.min(100, totalScore),
    signals,
    details,
  };
}
