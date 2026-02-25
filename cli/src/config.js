import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const configPath = join(__dirname, '..', '..', 'shared', 'config.json');

export const config = JSON.parse(readFileSync(configPath, 'utf-8'));
