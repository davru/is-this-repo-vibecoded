import { readdirSync, readFileSync, statSync } from 'fs';
import { join, basename, extname } from 'path';
import { config } from '../config.js';

const cfg = config.code;
const t = cfg.thresholds;
const rt = cfg.readme.thresholds;

const AI_FILE_PATTERNS = new Set(cfg.ai_file_patterns);
const COMMON_DIRS = new Set(cfg.common_dirs);
const BOILERPLATE_FILES = new Set(cfg.boilerplate_files);
const AI_MARKERS = cfg.ai_markers;
const GENERIC_README_PHRASES = cfg.readme.generic_phrases;
const PLACEHOLDER_TOKENS = cfg.readme.placeholder_tokens;

const EMOJI_RE = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu;

function walkDir(dir, depth = 0, maxDepth = 3) {
  if (depth > maxDepth) return { files: [], dirs: [] };
  const files = [];
  const dirs = [];

  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return { files, dirs };
  }

  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === '__pycache__' || entry.name === 'dist' || entry.name === 'build') continue;

    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      dirs.push(entry.name);
      const sub = walkDir(fullPath, depth + 1, maxDepth);
      files.push(...sub.files);
      dirs.push(...sub.dirs);
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  return { files, dirs };
}

function analyzeReadme(content) {
  let score = 0;
  const signals = [];

  if (!content) {
    score += rt.length_min_score;
    signals.push('Minimal README');
    return { score, signals };
  }

  const lower = content.toLowerCase();

  // Badges
  const badgeCount = (content.match(/\!\[.*?\]\(.*?shields\.io.*?\)/g) || []).length;
  if (badgeCount > rt.badge_high) {
    score += rt.badge_high_score;
    signals.push('Excessive badges in README');
  } else if (badgeCount > rt.badge_low) {
    score += rt.badge_low_score;
    signals.push('Multiple badges in README');
  }

  // Section headers
  const sectionCount = (content.match(/^##\s/gm) || []).length;
  if (sectionCount > rt.sections_high) {
    score += rt.sections_high_score;
    signals.push('Excessive README sections');
  } else if (sectionCount > rt.sections_low) {
    score += rt.sections_low_score;
    signals.push('Many README sections');
  }

  // Generic phrases
  const genericCount = GENERIC_README_PHRASES.filter((p) =>
    lower.includes(p.toLowerCase())
  ).length;
  if (genericCount > rt.generic_high) {
    score += rt.generic_high_score;
    signals.push('Highly generic README structure');
  } else if (genericCount > rt.generic_low) {
    score += rt.generic_low_score;
    signals.push('Generic README structure');
  }

  // Code blocks
  const codeBlockCount = (content.match(/```/g) || []).length;
  if (codeBlockCount > rt.code_blocks_high) {
    score += rt.code_blocks_high_score;
    signals.push('Many code blocks in README');
  } else if (codeBlockCount > rt.code_blocks_low) {
    score += rt.code_blocks_low_score;
  }

  // Table of Contents
  if (/## table of contents|## toc|\[toc\]/i.test(content)) {
    score += rt.toc_score;
    signals.push('Auto-generated Table of Contents');
  }

  // Placeholders
  const placeholderCount = PLACEHOLDER_TOKENS.filter((tok) =>
    content.includes(tok)
  ).length;
  if (placeholderCount > rt.placeholder_high) {
    score += rt.placeholder_high_score;
    signals.push('Multiple placeholder tokens in README');
  } else if (placeholderCount > 0) {
    score += rt.placeholder_low_score;
    signals.push('Placeholder tokens in README');
  }

  // Length
  if (content.length < rt.length_min) {
    score += rt.length_min_score;
    signals.push('Minimal README');
  } else if (content.length > rt.length_very_long) {
    score += rt.length_very_long_score;
    signals.push('Very long README');
  } else if (content.length > rt.length_long) {
    score += rt.length_long_score;
    signals.push('Long README');
  }

  // Emojis
  const emojiCount = (content.match(EMOJI_RE) || []).length;
  if (emojiCount > rt.emoji_count) {
    score += rt.emoji_score;
    signals.push('Heavy emoji usage in README');
  }

  return { score, signals };
}

export async function analyzeCode(repoPath) {
  let totalScore = 0;
  const signals = [];
  const details = {};

  const { files, dirs } = walkDir(repoPath);
  const fileNames = files.map((f) => basename(f).toLowerCase());

  // --- AI file patterns ---
  const aiFileCount = fileNames.filter((f) => AI_FILE_PATTERNS.has(f)).length;
  if (aiFileCount > t.ai_file_count) {
    totalScore += t.ai_file_score;
    signals.push('Common AI-generated file names detected');
    details.ai_file_patterns = aiFileCount;
  }

  // --- Directory structure ---
  const topDirs = new Set();
  try {
    const entries = readdirSync(repoPath, { withFileTypes: true });
    for (const e of entries) {
      if (e.isDirectory() && !e.name.startsWith('.')) topDirs.add(e.name.toLowerCase());
    }
  } catch { /* ignore */ }
  const standardCount = [...topDirs].filter((d) => COMMON_DIRS.has(d)).length;
  if (standardCount >= t.standard_dirs_min && topDirs.size <= t.standard_dirs_max_total) {
    totalScore += t.standard_dirs_score;
    signals.push('Highly standardized directory structure');
    details.standard_dirs = standardCount;
  }

  // --- README ---
  let readmeContent = null;
  try {
    const rootEntries = readdirSync(repoPath);
    const readmeFile = rootEntries.find((f) => f.toLowerCase().startsWith('readme'));
    if (readmeFile) {
      readmeContent = readFileSync(join(repoPath, readmeFile), 'utf-8');
    }
  } catch { /* ignore */ }

  const readmeResult = analyzeReadme(readmeContent);
  totalScore += readmeResult.score;
  signals.push(...readmeResult.signals);
  details.readme_analysis = readmeResult;

  // --- Boilerplate ratio ---
  const boilerplateCount = fileNames.filter((f) => BOILERPLATE_FILES.has(f)).length;
  if (boilerplateCount >= t.boilerplate_min && fileNames.length < t.boilerplate_max_files) {
    totalScore += t.boilerplate_score;
    signals.push('High ratio of boilerplate to custom files');
    details.boilerplate_ratio = boilerplateCount;
  }

  // --- Sample file content analysis ---
  const sourceExts = new Set(['.js', '.ts', '.jsx', '.tsx', '.py', '.rb', '.go', '.rs']);
  const sourceFiles = files.filter((f) => sourceExts.has(extname(f)));
  const filesToCheck = sourceFiles.slice(0, 10);

  let markerHits = 0;
  let highCommentFiles = 0;

  for (const filePath of filesToCheck) {
    try {
      const stat = statSync(filePath);
      if (stat.size > 100_000) continue;
      const content = readFileSync(filePath, 'utf-8');
      const lines = content.split('\n');

      for (const marker of AI_MARKERS) {
        if (content.includes(marker)) markerHits++;
      }

      if (lines.length > t.comment_min_lines) {
        const commentLines = lines.filter(
          (l) => l.trim().startsWith('//') || l.trim().startsWith('#') || l.trim().startsWith('*')
        ).length;
        if (commentLines / lines.length > t.comment_ratio) highCommentFiles++;
      }
    } catch { /* ignore */ }
  }

  if (markerHits > 0) {
    totalScore += Math.min(t.marker_max_score, markerHits * t.marker_score_per_hit);
    signals.push(`AI code markers found (${markerHits} occurrences)`);
    details.ai_markers = markerHits;
  }

  if (highCommentFiles > 0) {
    totalScore += Math.min(t.comment_max_score, highCommentFiles * 8);
    signals.push('High comment-to-code ratio detected');
    details.high_comment_files = highCommentFiles;
  }

  return {
    score: Math.min(100, totalScore),
    signals,
    details,
  };
}
