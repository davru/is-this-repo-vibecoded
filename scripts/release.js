#!/usr/bin/env node

import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import readline from 'readline';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

// All package.json files to keep in sync
const PACKAGE_FILES = [
  'package.json',
  'cli/package.json',
  'frontend/package.json',
  'demo-video/package.json',
];

// ── Helpers ────────────────────────────────────────────────────────
function readPkg(rel) {
  const abs = resolve(ROOT, rel);
  return JSON.parse(readFileSync(abs, 'utf-8'));
}

function writePkg(rel, data) {
  const abs = resolve(ROOT, rel);
  writeFileSync(abs, JSON.stringify(data, null, 2) + '\n');
}

function run(cmd, opts = {}) {
  console.log(`  $ ${cmd}`);
  return execSync(cmd, { cwd: ROOT, stdio: 'inherit', ...opts });
}

function prompt(question, choices) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((res) => {
    const choiceStr = choices.map((c, i) => `  ${i + 1}) ${c}`).join('\n');
    rl.question(`\n${question}\n${choiceStr}\n\n  Choice: `, (answer) => {
      rl.close();
      const idx = parseInt(answer, 10) - 1;
      if (idx >= 0 && idx < choices.length) {
        res(choices[idx]);
      } else {
        // try matching by name
        const match = choices.find(c => c.toLowerCase() === answer.trim().toLowerCase());
        if (match) res(match);
        else { console.error('\n  Invalid choice. Aborting.'); process.exit(1); }
      }
    });
  });
}

function bumpVersion(current, type) {
  const [major, minor, patch] = current.split('.').map(Number);
  switch (type) {
    case 'major': return `${major + 1}.0.0`;
    case 'minor': return `${major}.${minor + 1}.0`;
    case 'patch': return `${major}.${minor}.${patch + 1}`;
    default: throw new Error(`Unknown bump type: ${type}`);
  }
}

// ── Main ───────────────────────────────────────────────────────────
async function main() {
  const rootPkg = readPkg('package.json');
  const currentVersion = rootPkg.version;

  console.log(`\n  Current version: ${currentVersion}`);

  const bumpType = await prompt('  What type of release?', ['patch', 'minor', 'major']);
  const newVersion = bumpVersion(currentVersion, bumpType);

  console.log(`\n  Bumping ${currentVersion} → ${newVersion}\n`);

  // Update all package.json files
  for (const file of PACKAGE_FILES) {
    const pkg = readPkg(file);
    pkg.version = newVersion;
    writePkg(file, pkg);
    console.log(`  ✓ ${file}`);
  }

  // Copy shared config into CLI package
  const sharedConfig = readFileSync(resolve(ROOT, 'shared', 'config.json'), 'utf-8');
  writeFileSync(resolve(ROOT, 'cli', 'config.json'), sharedConfig);
  console.log('  ✓ shared/config.json → cli/config.json');

  // Publish CLI
  console.log(`\n  Publishing is-this-vibecoded@${newVersion} to npm...\n`);
  run('npm publish --access public', { cwd: resolve(ROOT, 'cli') });

  console.log(`\n  ✓ Released v${newVersion}\n`);
}

main().catch((err) => {
  console.error(`\n  Error: ${err.message}\n`);
  process.exit(1);
});
