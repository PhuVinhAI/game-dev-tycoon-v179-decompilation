/**
 * Extract line range from beautified.js into src/ file.
 * Usage: node extract-lines.mjs <relativePath> <startLine> <endLine>
 * Example: node extract-lines.mjs models/18-company.js 2110 2369
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const [, , outName, startStr, endStr] = process.argv;
if (!outName || !startStr || !endStr) {
  console.error('Usage: node extract-lines.mjs <path-under-src/> <startLine> <endLine>');
  process.exit(1);
}

const start = parseInt(startStr, 10);
const end = parseInt(endStr, 10);
const __dirname = dirname(fileURLToPath(import.meta.url));
const coreRoot = join(__dirname, '..');
const source = join(coreRoot, 'src', '_monolith', 'beautified.js');
const outPath = join(coreRoot, 'src', outName);

const lines = readFileSync(source, 'utf8').split('\n');
const chunk = lines.slice(start - 1, end).join('\n');
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, chunk + '\n', 'utf8');
console.log(`Extracted lines ${start}-${end} → ${outPath} (${chunk.length} bytes)`);
