/**
 * Splits codeNw.source.js into:
 *   - remainder.js (from var Logger onward)
 * Run once after extracting game-flags + polyfills.
 */
import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const coreRoot = join(__dirname, '..');
const sourcePath = join(coreRoot, 'src', '_monolith', 'codeNw.source.js');
const outPath = join(coreRoot, 'src', '_monolith', 'remainder.js');

const MARKER = '})();var Logger={};';

const source = readFileSync(sourcePath, 'utf8');
const idx = source.indexOf(MARKER);

if (idx === -1) {
  console.error('Could not find remainder marker:', MARKER);
  process.exit(1);
}

const remainder = source.slice(idx + '})();'.length);
writeFileSync(outPath, remainder, 'utf8');

console.log(`Remainder: ${remainder.length} bytes`);
console.log(`       → ${outPath}`);
console.log(`Removed prefix: ${idx + '})();'.length} bytes from source start`);
