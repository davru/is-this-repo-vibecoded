import simpleGit from 'simple-git';
import { existsSync } from 'fs';
import { basename } from 'path';
import { config } from './config.js';
import { analyzeCommits } from './analyzers/commits.js';
import { analyzeCode } from './analyzers/code.js';
import { analyzeMetadata } from './analyzers/metadata.js';

const WEIGHTS = config.weights;
const RISK = config.risk_thresholds;
const SEV = config.severity_thresholds;

export async function analyzeRepo(repoPath, onProgress = () => {}) {
  if (!existsSync(repoPath)) {
    throw new Error(`Path does not exist: ${repoPath}`);
  }

  const git = simpleGit(repoPath);
  const isRepo = await git.checkIsRepo();
  if (!isRepo) {
    throw new Error('Not a git repository. Run this inside a git repo or pass a path to one.');
  }

  onProgress('Analyzing commit patterns...');
  const commitResult = await analyzeCommits(repoPath);

  onProgress('Analyzing code structure...');
  const codeResult = await analyzeCode(repoPath);

  onProgress('Analyzing repository metadata...');
  const metadataResult = await analyzeMetadata(repoPath);

  // Combine scores
  const confidenceScore = Math.round(
    commitResult.score * WEIGHTS.commits +
    codeResult.score * WEIGHTS.code +
    metadataResult.score * WEIGHTS.metadata
  );

  // Risk level
  let riskLevel, summary;
  if (confidenceScore >= RISK.high) {
    riskLevel = 'high';
    summary = 'This repository shows strong indicators of AI-generated code';
  } else if (confidenceScore >= RISK.medium) {
    riskLevel = 'medium';
    summary = 'This repository shows some indicators of AI-generated code';
  } else {
    riskLevel = 'low';
    summary = 'This repository shows minimal indicators of AI-generated code';
  }

  // Build findings
  const findings = [];
  const addFindings = (result, category, weight) => {
    for (const signal of result.signals) {
      let severity;
      if (result.score > SEV.critical) severity = 'critical';
      else if (result.score > SEV.warning) severity = 'warning';
      else severity = 'info';

      if (signal.includes('Multiple badges in README')) severity = 'info';

      findings.push({
        severity,
        category,
        message: signal,
        score_impact: Math.round(result.score * weight),
      });
    }
  };

  addFindings(commitResult, 'commits', WEIGHTS.commits);
  addFindings(codeResult, 'code', WEIGHTS.code);
  addFindings(metadataResult, 'metadata', WEIGHTS.metadata);

  const severityOrder = { critical: 0, warning: 1, info: 2 };
  findings.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  const confidenceDrivers = [...findings]
    .sort((a, b) => b.score_impact - a.score_impact)
    .slice(0, 3)
    .map(({ category, message, score_impact }) => ({ category, message, score_impact }));

  return {
    repo_name: basename(repoPath),
    risk_level: riskLevel,
    confidence_score: confidenceScore,
    summary,
    findings,
    breakdown: {
      commit_score: commitResult.score,
      code_score: codeResult.score,
      metadata_score: metadataResult.score,
    },
    confidence_drivers: confidenceDrivers,
  };
}
