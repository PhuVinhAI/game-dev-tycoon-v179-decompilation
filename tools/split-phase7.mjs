/**
 * Phase 7 splits: save-game-data, media/missions, animations, decision-notifications, research, state.
 * Usage: node tools/split-phase7.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, unlinkSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content.endsWith('\n') ? content : content + '\n', 'utf8');
}

function wrapDecisionEvents(body) {
  return `(function() {\n  var a = DecisionNotifications;\n${body}\n})();\n`;
}

function splitLines(relPath, ranges, outDir, prefix) {
  const lines = readFileSync(join(root, relPath), 'utf8').split('\n');
  const parts = [];
  for (let i = 0; i < ranges.length; i++) {
    const { slug, start, end, wrap } = ranges[i];
    const body = lines.slice(start - 1, end).join('\n');
    const name = `${prefix}-${String(i + 1).padStart(2, '0')}-${slug}.js`;
    let content = wrap === false ? body + '\n' : wrapDecisionEvents(body);
    if (wrap === false && slug === 'core') content += '})();\n';
    const rel = `${outDir}/${name}`;
    write(join(root, rel), content);
    parts.push(rel);
  }
  return parts;
}

// --- 1. SaveGameData / Character / General ---
const saveLines = readFileSync(join(root, 'src/gameplay/25-save-game-data.js'), 'utf8').split('\n');
write(join(root, 'src/gameplay/25-save-game-data.js'), saveLines.slice(0, 11).join('\n'));
write(join(root, 'src/models/23-character.js'), saveLines.slice(11, 436).join('\n'));
write(join(root, 'src/gameplay/25-general.js'), saveLines.slice(436).join('\n'));
console.log('Split 25-save-game-data → character + general');

// --- 2. Media / Missions ---
const mediaLines = readFileSync(join(root, 'src/gameplay/26-media.js'), 'utf8').split('\n');
write(join(root, 'src/gameplay/26-media.js'), mediaLines.slice(0, 544).join('\n'));
write(join(root, 'src/gameplay/26-missions.js'), mediaLines.slice(544).join('\n'));
console.log('Split 26-media → missions');

// --- 3. GameManager State ---
const gmLines = readFileSync(join(root, 'src/core/07-game-manager.js'), 'utf8').split('\n');
write(join(root, 'src/core/07-state.js'), gmLines[1] + '\n');
write(join(root, 'src/core/07-game-manager.js'), 'var GameManager = { VERSION: 8 };\n' + gmLines.slice(2).join('\n'));
console.log('Extracted 07-state.js');

// --- 4. Research (3 IIFEs) ---
const resLines = readFileSync(join(root, 'src/gameplay/44-research.js'), 'utf8').split('\n');
write(join(root, 'src/gameplay/44-research-items.js'), resLines.slice(0, 428).join('\n'));
write(join(root, 'src/gameplay/44-research-console.js'), resLines.slice(428, 429).join('\n'));
write(join(root, 'src/gameplay/44-research-big-projects.js'), resLines.slice(429).join('\n'));
unlinkSync(join(root, 'src/gameplay/44-research.js'));
console.log('Split 44-research → 3 parts');

// --- 5. Decision notifications ---
mkdirSync(join(root, 'src/gameplay/decision-notifications'), { recursive: true });
const dnParts = splitLines(
  'src/gameplay/32-decision-notifications.js',
  [
    { slug: 'core', start: 1, end: 33, wrap: false },
    { slug: 'early-game', start: 34, end: 128 },
    { slug: 'milestones', start: 129, end: 343 },
    { slug: 'staff-security', start: 344, end: 390 },
    { slug: 'random-events', start: 391, end: 513 },
    { slug: 'piracy-legal', start: 514, end: 682 },
    { slug: 'office-upgrades', start: 683, end: 808 },
    { slug: 'console-endgame', start: 809, end: 904 },
    { slug: 'interviews-finance', start: 905, end: 1105 },
  ],
  'src/gameplay/decision-notifications',
  '32',
);
unlinkSync(join(root, 'src/gameplay/32-decision-notifications.js'));
write(join(root, 'tools/decision-notifications-parts.json'), JSON.stringify(dnParts, null, 2));
console.log(`Split decision-notifications → ${dnParts.length} parts`);

// --- 6. Animation sprite sheets ---
const animFull = readFileSync(join(root, 'src/visuals/48-animation-sprite-sheets.js'), 'utf8');
const lowresStart = animFull.indexOf('PlatformShim.ISLOWRES ? (');
const elsePos = animFull.indexOf(') : (a.typingScreenL1');
if (lowresStart < 0 || elsePos < 0) throw new Error('Could not find animation ternary branches');
const lowresBody = animFull.slice(lowresStart + 'PlatformShim.ISLOWRES ? ('.length, elsePos);
let hiresBody = animFull.slice(elsePos + ') : ('.length, animFull.lastIndexOf('})'));
hiresBody = hiresBody.replace(/\)\s*$/, '');

write(join(root, 'src/visuals/48-animation-sprite-sheets.js'), `var AnimationSpriteSheets = {};
(function() {
  var a = AnimationSpriteSheets;
  a.getAllImages = function() { return [] };
  if (PlatformShim.ISLOWRES) {
`);
write(join(root, 'src/visuals/48-animation-sprite-sheets-lowres.js'), lowresBody);
write(join(root, 'src/visuals/48-animation-sprite-sheets-hires.js'), `  } else {
${hiresBody}
  }
})();
`);
write(join(root, 'tools/animation-sprite-parts.json'), JSON.stringify([
  'src/visuals/48-animation-sprite-sheets.js',
  'src/visuals/48-animation-sprite-sheets-lowres.js',
  'src/visuals/48-animation-sprite-sheets-hires.js',
], null, 2));
console.log('Split 48-animation-sprite-sheets → lowres + hires');
console.log('Phase 7 complete.');
