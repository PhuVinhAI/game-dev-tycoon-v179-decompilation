/**
 * Trim remainder.js — remove leading modules already extracted to src/core/.
 *
 * Usage: node tools/splice-remainder.mjs <startMarker>
 * Example: node tools/splice-remainder.mjs "var ErrorReporting={};"
 */
import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const marker = process.argv[2];
if (!marker) {
  console.error('Usage: node splice-remainder.mjs "<startMarker>"');
  process.exit(1);
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const remainderPath = join(__dirname, '..', 'src', '_monolith', 'remainder.js');

const content = readFileSync(remainderPath, 'utf8');
const idx = content.indexOf(marker);

if (idx === -1) {
  console.error('Marker not found in remainder.js:', marker);
  process.exit(1);
}

const trimmed = content.slice(idx);
const removed = idx;
writeFileSync(remainderPath, trimmed, 'utf8');

console.log(`Spliced remainder: removed ${removed} bytes before marker`);
console.log(`Remainder now: ${trimmed.length} bytes`);
console.log(`Starts with: ${trimmed.slice(0, 60).replace(/\n/g, ' ')}...`);
