/**
 * Rebuild remainder.js from beautified.js from a given start line to EOF.
 * Usage: node rebuild-remainder.mjs <startLine>
 */
import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const startLine = parseInt(process.argv[2], 10);
if (!startLine) {
  console.error('Usage: node rebuild-remainder.mjs <startLine>');
  process.exit(1);
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = join(__dirname, '..', 'src', '_monolith', 'beautified.js');
const out = join(__dirname, '..', 'src', '_monolith', 'remainder.js');

const lines = readFileSync(source, 'utf8').split('\n');
const chunk = lines.slice(startLine - 1).join('\n');
writeFileSync(out, chunk, 'utf8');
console.log(`Rebuilt remainder from beautified line ${startLine}`);
console.log(`→ ${out} (${chunk.length} bytes, ${lines.length - startLine + 1} lines)`);
