/**
 * Split src/ui/38-ui.js into one file per IIFE block (split on `})();` boundaries).
 * Usage: node tools/split-ui-iife.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, unlinkSync, existsSync, readdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const coreRoot = join(__dirname, '..');
const src = join(coreRoot, 'src', 'ui', '38-ui.js');
const outDir = join(coreRoot, 'src', 'ui');

const lines = readFileSync(src, 'utf8').split('\n');

const closeLines = [];
for (let i = 0; i < lines.length; i++) {
  if (lines[i] === '})();') closeLines.push(i);
}

if (closeLines.length === 0) {
  console.error('No })(); boundaries found');
  process.exit(1);
}

const SLUGS = [
  'init',
  'main-menu',
  'status-bar',
  'conference',
  'develop-console',
  'maintenance',
  'modals',
  'notifications-dialog',
  'sidebar-notifications',
  'pickers',
  'game-definition',
  'features',
  'release-game',
  'cloud-save',
  'new-game-load-save',
  'sales-cards',
  'marketing',
  'create-engine',
  'research-training',
  'game-history',
  'game-end-trial',
  'staff',
  'boost-ui',
  'generic-project',
  'contracts',
  'achievements',
  'panels',
  'reviews',
  'context-menu',
  'support-us',
  'jquery-typewrite',
  'post-mortem',
  'newsletter',
  'main-menu-banner',
  'mod-mismatch',
  'greenworks',
];

function slugFromChunk(chunk) {
  const m = chunk.match(/^\s*UI\.(\w+)\s*=/m);
  if (m) return m[1].replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, '');
  if (chunk.includes('UI._prepareGreenworks')) return 'greenworks';
  if (chunk.includes('toggleMainMenu')) return 'main-menu';
  if (chunk.includes('.fn.typewrite')) return 'jquery-typewrite';
  return 'block';
}

// Remove prior split files
for (const f of readdirSync(outDir)) {
  if (f.startsWith('38-ui-') && f !== '38-ui.js') unlinkSync(join(outDir, f));
}

mkdirSync(outDir, { recursive: true });

const outputs = [];
let start = 0;
for (let b = 0; b < closeLines.length; b++) {
  const end = closeLines[b];
  let chunk = lines.slice(start, end + 1).join('\n');
  // Trim blank lines between chunks (except first)
  if (b > 0) chunk = chunk.replace(/^\n+/, '');
  const slug = SLUGS[b] || slugFromChunk(chunk);
  const name = `38-ui-${String(b + 1).padStart(2, '0')}-${slug}.js`;
  const outPath = join(outDir, name);
  writeFileSync(outPath, chunk + '\n', 'utf8');
  outputs.push(`src/ui/${name}`);
  console.log(`${name} (${end - start + 1} lines)`);
  start = end + 1;
}

if (start < lines.length) {
  const tail = lines.slice(start).join('\n').trim();
  if (tail) {
    console.error('Warning: trailing content after last })();:', tail.length, 'chars');
  }
}

unlinkSync(src);
console.log('Removed src/ui/38-ui.js');

writeFileSync(join(coreRoot, 'tools', 'ui-split-parts.json'), JSON.stringify(outputs, null, 2), 'utf8');
console.log(`\n${outputs.length} parts → tools/ui-split-parts.json`);
