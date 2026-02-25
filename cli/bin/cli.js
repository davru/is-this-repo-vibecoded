#!/usr/bin/env node

import chalk from 'chalk';
import { Command } from 'commander';
import { existsSync } from 'fs';
import ora from 'ora';
import { resolve } from 'path';
import { analyzeRepo } from '../src/index.js';
import { renderResults } from '../src/ui.js';

const green  = chalk.hex('#22c55e');
const dim    = chalk.hex('#6b7280');
const red    = chalk.hex('#ef4444');

const program = new Command();

program
  .name('is-this-vibecoded')
  .description('Detect AI-generated code patterns in any git repository')
  .version('1.0.0')
  .argument('[path]', 'path to the git repository', '.')
  .option('-j, --json', 'output raw JSON instead of styled output')
  .action(async (repoPath, options) => {
    const targetPath = resolve(repoPath);

    if (!existsSync(targetPath)) {
      console.error(red(`\n  Path not found: ${targetPath}\n`));
      process.exit(1);
    }

    const spinner = ora({
      text: dim('Scanning repository...'),
      spinner: 'dots',
      prefixText: ' ',
    }).start();

    try {
      const results = await analyzeRepo(targetPath, (step) => {
        spinner.text = dim(step);
      });

      spinner.stop();

      if (options.json) {
        console.log(JSON.stringify(results, null, 2));
      } else {
        renderResults(results, targetPath);
      }
    } catch (err) {
      spinner.fail(red(err.message));
      process.exit(1);
    }
  });

program.parse();
