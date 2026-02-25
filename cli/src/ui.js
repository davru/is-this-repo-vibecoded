import chalk from 'chalk';
import { basename } from 'path';

// ── Color palette ──────────────────────────────────────────────────
const green  = chalk.hex('#22c55e');
const orange = chalk.hex('#f97316');
const red    = chalk.hex('#ef4444');
const dim    = chalk.hex('#6b7280');
const white  = chalk.hex('#f9fafb');
const bold   = chalk.hex('#f9fafb').bold;

function riskColor(level) {
  switch (level) {
    case 'high':   return red;
    case 'medium': return orange;
    case 'low':    return green;
    default:       return white;
  }
}

// ── Robot face — 3 states ─────────────────────────────────────────
function getRobotFace(riskLevel) {
  const c = riskColor(riskLevel);
  if (riskLevel === 'low') {
    return [
      c('┌─────┐'),
      c('│ ◠ ◠ │'),
      c('│  ▽  │'),
      c('└─────┘'),
    ];
  } else if (riskLevel === 'medium') {
    return [
      c('┌─────┐'),
      c('│ ◉ ◉ │'),
      c('│  ─  │'),
      c('└─────┘'),
    ];
  } else {
    return [
      c('┌─────┐'),
      c('│ ✖ ✖ │'),
      c('│  △  │'),
      c('└─────┘'),
    ];
  }
}

// ── Helpers ────────────────────────────────────────────────────────
function stripAnsi(str) {
  return str.replace(/\x1B\[[0-9;]*m/g, '');
}

function makeBar(value, max, width) {
  const filled = Math.round((value / max) * width);
  const empty  = width - filled;
  return '█'.repeat(filled) + '░'.repeat(empty);
}

function severityTag(severity) {
  switch (severity) {
    case 'critical': return red('✖');
    case 'warning':  return orange('⚠');
    case 'info':     return dim('○');
    default:         return dim(' ');
  }
}

function scoreColor(score) {
  if (score > 60)  return red;
  if (score > 30)  return orange;
  return green;
}

function riskLabel(level) {
  switch (level) {
    case 'high':   return 'Likely vibe-coded';
    case 'medium': return 'Suspicious';
    case 'low':    return 'Looks clean';
    default:       return '';
  }
}

// ── Box drawing ───────────────────────────────────────────────────
function boxTop(w)    { return '  ┌' + '─'.repeat(w - 2) + '┐'; }
function boxBot(w)    { return '  └' + '─'.repeat(w - 2) + '┘'; }
function boxLine(w)   { return '  ├' + '─'.repeat(w - 2) + '┤'; }
function boxEmpty(w)  { return '  │' + ' '.repeat(w - 2) + '│'; }

function boxPad(content, w) {
  const len = stripAnsi(content).length;
  const pad = Math.max(1, w - 3 - len);
  return '  │ ' + content + ' '.repeat(pad) + '│';
}

// Render two columns inside the box: left content + right content
function boxColumns(left, right, w) {
  const leftLen = stripAnsi(left).length;
  const rightLen = stripAnsi(right).length;
  const gap = Math.max(2, w - 4 - leftLen - rightLen);
  return '  │ ' + left + ' '.repeat(gap) + right + ' │';
}

// ── Main renderer ──────────────────────────────────────────────────
export function renderResults(results, repoPath) {
  const repoName = basename(repoPath);
  const color = riskColor(results.risk_level);
  const score = results.confidence_score;
  const face = getRobotFace(results.risk_level);

  const W = 58;
  const out = [];

  out.push('');

  // ── Boxed result card ──
  out.push(boxTop(W));
  out.push(boxEmpty(W));

  // Repo name
  out.push(boxPad(bold(repoName), W));
  out.push(boxEmpty(W));

  // Robot face (left) + score/bar (right), side by side
  // Face is 4 lines; build 4 right-side lines to match
  const faceWidth = 7; // visual width of ┌─────┐
  const rightBarWidth = W - faceWidth - 10; // space for bar inside box

  const scoreLine = color.bold(String(score) + ' / 100') + '  ' + color(riskLabel(results.risk_level));
  const bar = makeBar(score, 100, rightBarWidth);
  const barColored = color(bar);

  const rightLines = [
    '',
    scoreLine,
    barColored,
    '',
  ];

  for (let i = 0; i < face.length; i++) {
    const r = rightLines[i] || '';
    if (r === '') {
      out.push(boxPad(face[i], W));
    } else {
      out.push(boxColumns(face[i], r, W));
    }
  }

  // Breakdown
  out.push(boxEmpty(W));
  out.push(boxLine(W));
  out.push(boxEmpty(W));
  out.push(boxPad(bold('Breakdown'), W));
  out.push(boxEmpty(W));

  const breakdown = [
    { label: 'Commits',  score: results.breakdown.commit_score,   weight: '25%' },
    { label: 'Code',     score: results.breakdown.code_score,     weight: '30%' },
    { label: 'Metadata', score: results.breakdown.metadata_score, weight: '45%' },
  ];

  for (const item of breakdown) {
    const sc = scoreColor(item.score);
    // suffix: " 75/100 (25%)" = 13 chars fixed
    const suffix = ` ${String(item.score).padStart(3)}/100 (${item.weight})`;
    // label: 10 chars, box uses 4 chars (│ + space + space + │), label+suffix known
    const barWidth = W - 4 - 10 - suffix.length;
    const miniBar = makeBar(item.score, 100, barWidth);
    out.push(boxPad(
      white(item.label.padEnd(10)) +
      sc(miniBar) +
      dim(suffix),
      W
    ));
  }

  // Findings
  if (results.findings.length > 0) {
    out.push(boxEmpty(W));
    out.push(boxLine(W));
    out.push(boxEmpty(W));
    out.push(boxPad(bold('Findings'), W));
    out.push(boxEmpty(W));

    for (const f of results.findings) {
      const icon = severityTag(f.severity);
      const maxMsg = W - 10;
      const msg = f.message.length > maxMsg
        ? f.message.substring(0, maxMsg - 1) + '…'
        : f.message;
      out.push(boxPad(`${icon} ${white(msg)}`, W));
    }
  }

  // Top drivers
  if (results.confidence_drivers.length > 0) {
    out.push(boxEmpty(W));
    out.push(boxLine(W));
    out.push(boxEmpty(W));
    out.push(boxPad(bold('Top Drivers'), W));
    out.push(boxEmpty(W));

    for (let i = 0; i < results.confidence_drivers.length; i++) {
      const d = results.confidence_drivers[i];
      const maxMsg = W - 16;
      const msg = d.message.length > maxMsg
        ? d.message.substring(0, maxMsg - 1) + '…'
        : d.message;
      out.push(boxPad(
        dim(`${i + 1}.`) + white(` ${msg}`) + orange(` +${d.score_impact}`),
        W
      ));
    }
  }

  // Footer
  out.push(boxEmpty(W));
  const maxSummary = W - 5;
  const summaryText = results.summary.length > maxSummary
    ? results.summary.substring(0, maxSummary - 1) + '…'
    : results.summary;
  out.push(boxPad(dim(summaryText), W));
  out.push(boxEmpty(W));
  out.push(boxBot(W));

  // Link outside the box
  out.push('');
  const link = '\u001B]8;;https://isvibecoded.com\u0007' + dim('https://isvibecoded.com') + '\u001B]8;;\u0007';
  out.push('  ' + link);
  out.push('');

  console.log(out.join('\n'));
}
