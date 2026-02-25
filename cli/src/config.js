import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// When published: config.json lives at cli/config.json (one level up from src/)
// In the monorepo: also try shared/config.json as fallback
let configPath = join(__dirname, '..', 'config.json');

export const config = JSON.parse(readFileSync(configPath, 'utf-8'));
