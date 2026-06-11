/**
 * Extract line range from beautified.js into src/core/ file.
 * Usage: node extract-lines.mjs <outName> <startLine> <endLine>
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const [, , outName, startStr, endStr] = process.argv;
if (!outName || !startStr || !endStr) {
  console.error('Usage: node extract-lines.mjs <filename.js> <startLine> <endLine>');
  process.exit(1);
}

const start = parseInt(startStr, 10);
const end = parseInt(endStr, 10);
const __dirname = dirname(fileURLToPath(import.meta.url));
const source = join(__dirname, '..', 'src', '_monolith', 'beautified.js');
const outDir = join(__dirname, '..', 'src', 'core');
const outPath = join(outDir, outName);

const lines = readFileSync(source, 'utf8').split('\n');
const chunk = lines.slice(start - 1, end).join('\n');
mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, chunk + '\n', 'utf8');
console.log(`Extracted lines ${start}-${end} → ${outPath} (${chunk.length} bytes)`);
