/**
 * Structure migration v2 — "Layer 1.5"
 *
 * Refines the Layer 1 semantic layout:
 *   - moves misplaced modules to their conceptual layer
 *     (DataStore → persistence, CanvasManager → visuals, …)
 *   - fixes misleading file names
 *     (post-mortem.js was the newsletter signup widget, …)
 *   - groups the 36-file flat presentation/ui/ into
 *     shell/ develop/ company/ feedback/ widgets/
 *   - groups sprite-sheet data and savegame serializers
 *
 * Moves files with `git mv` (history preserved) and rewrites
 * build/parts.json paths IN PLACE — concat order is untouched,
 * so the build output stays byte-identical.
 *
 * Run once from gdt-core root: node tools/migrate-structure-v2.mjs
 */
import { spawnSync } from 'child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** old path → new path (relative to gdt-core root) */
const MOVES = {
  // --- root: drop numeric prefix relic ---
  'src/99-bootstrap.js': 'src/bootstrap.js',

  // --- startup flow belongs to boot/ ---
  'src/core/splash-startup.js': 'src/boot/splash-startup.js',

  // --- storage belongs to persistence/ ---
  'src/core/data-store.js': 'src/persistence/data-store.js',

  // --- stage/canvas + alert dialog belong to presentation/ ---
  'src/core/canvas-manager.js': 'src/presentation/visuals/canvas-manager.js',
  'src/core/custom-alert.js': 'src/presentation/ui/widgets/custom-alert.js',

  // --- domain corrections ---
  // Notification + NotificationType are entities, not simulation
  'src/domain/simulation/notification.js': 'src/domain/models/notification.js',
  // LevelCalculator is pure XP/level math, not save I/O
  'src/persistence/level-calculator.js': 'src/domain/simulation/level-calculator.js',
  // "app updated" dialogs are app-shell UI, not persistence
  'src/persistence/update-notifications.js': 'src/presentation/ui/shell/update-notifications.js',

  // --- ui/shell: main menu, save slots, accounts, app lifecycle ---
  'src/presentation/ui/main-menu.js': 'src/presentation/ui/shell/main-menu.js',
  // contained UI.showModMismatchDialog, not the banner
  'src/presentation/ui/main-menu-banner.js': 'src/presentation/ui/shell/mod-mismatch-dialog.js',
  // contained the actual main-menu banner (gdt-banner.json feed)
  'src/presentation/ui/newsletter.js': 'src/presentation/ui/shell/main-menu-banner.js',
  // contained the newsletter signup widget, not a post-mortem
  'src/presentation/ui/post-mortem.js': 'src/presentation/ui/shell/newsletter-signup.js',
  'src/presentation/ui/support-us.js': 'src/presentation/ui/shell/support-us.js',
  'src/presentation/ui/new-game-load-save.js': 'src/presentation/ui/shell/new-game-load-save.js',
  'src/presentation/ui/cloud-save.js': 'src/presentation/ui/shell/cloud-save.js',
  'src/presentation/ui/greenworks-workshop.js': 'src/presentation/ui/shell/greenworks-workshop.js',
  'src/presentation/ui/game-end-trial.js': 'src/presentation/ui/shell/game-end-trial.js',

  // --- ui/develop: create → develop → release cycle ---
  'src/presentation/ui/game-definition.js': 'src/presentation/ui/develop/game-definition.js',
  'src/presentation/ui/features.js': 'src/presentation/ui/develop/features.js',
  'src/presentation/ui/pickers.js': 'src/presentation/ui/develop/pickers.js',
  'src/presentation/ui/create-engine.js': 'src/presentation/ui/develop/create-engine.js',
  'src/presentation/ui/develop-console.js': 'src/presentation/ui/develop/develop-console.js',
  'src/presentation/ui/release-game.js': 'src/presentation/ui/develop/release-game.js',
  'src/presentation/ui/generic-project.js': 'src/presentation/ui/develop/generic-project.js',

  // --- ui/company: running the studio ---
  'src/presentation/ui/staff.js': 'src/presentation/ui/company/staff.js',
  'src/presentation/ui/contracts.js': 'src/presentation/ui/company/contracts.js',
  'src/presentation/ui/marketing.js': 'src/presentation/ui/company/marketing.js',
  'src/presentation/ui/research-training.js': 'src/presentation/ui/company/research-training.js',
  'src/presentation/ui/conference.js': 'src/presentation/ui/company/conference.js',
  'src/presentation/ui/maintenance.js': 'src/presentation/ui/company/maintenance.js',
  'src/presentation/ui/boost-ui.js': 'src/presentation/ui/company/boost-ui.js',

  // --- ui/feedback: results, notifications, HUD ---
  'src/presentation/ui/reviews.js': 'src/presentation/ui/feedback/reviews.js',
  'src/presentation/ui/sales-cards.js': 'src/presentation/ui/feedback/sales-cards.js',
  'src/presentation/ui/game-history.js': 'src/presentation/ui/feedback/game-history.js',
  'src/presentation/ui/achievements-panel.js': 'src/presentation/ui/feedback/achievements-panel.js',
  // contained the high-score panel + closePanels coordination
  'src/presentation/ui/panels.js': 'src/presentation/ui/feedback/high-score-panel.js',
  'src/presentation/ui/notifications-dialog.js': 'src/presentation/ui/feedback/notifications-dialog.js',
  'src/presentation/ui/sidebar-notifications.js': 'src/presentation/ui/feedback/sidebar-notifications.js',
  'src/presentation/ui/status-bar.js': 'src/presentation/ui/feedback/status-bar.js',

  // --- ui/widgets: reusable primitives ---
  'src/presentation/ui/flipping-counter.js': 'src/presentation/ui/widgets/flipping-counter.js',
  'src/presentation/ui/jquery-typewrite.js': 'src/presentation/ui/widgets/jquery-typewrite.js',
  'src/presentation/ui/context-menu.js': 'src/presentation/ui/widgets/context-menu.js',

  // --- visuals/sprite-sheets: bulky animation data + loader ---
  'src/presentation/visuals/sprite-sheet-x.js': 'src/presentation/visuals/sprite-sheets/sprite-sheet-x.js',
  'src/presentation/visuals/animation-sprite-sheets.js': 'src/presentation/visuals/sprite-sheets/animation-sprite-sheets.js',
  'src/presentation/visuals/animation-sprite-sheets-lowres.js': 'src/presentation/visuals/sprite-sheets/animation-sprite-sheets-lowres.js',
  'src/presentation/visuals/animation-sprite-sheets-hires.js': 'src/presentation/visuals/sprite-sheets/animation-sprite-sheets-hires.js',

  // --- persistence/serializers: uniform save/load family ---
  'src/persistence/topics-serializer.js': 'src/persistence/serializers/topics-serializer.js',
  'src/persistence/engine-parts-serializer.js': 'src/persistence/serializers/engine-parts-serializer.js',
  'src/persistence/engine-serializer.js': 'src/persistence/serializers/engine-serializer.js',
  'src/persistence/feature-serializer.js': 'src/persistence/serializers/feature-serializer.js',
  'src/persistence/platforms-serializer.js': 'src/persistence/serializers/platforms-serializer.js',
  'src/persistence/company-feature-serializer.js': 'src/persistence/serializers/company-feature-serializer.js',
  'src/persistence/spawned-points-serializer.js': 'src/persistence/serializers/spawned-points-serializer.js',
};

// ---------------------------------------------------------------------------

function fail(msg) {
  console.error(`[error] ${msg}`);
  process.exit(1);
}

// Preflight: sources exist, destinations don't
const problems = [];
for (const [from, to] of Object.entries(MOVES)) {
  if (!existsSync(join(root, from))) problems.push(`missing source: ${from}`);
  if (existsSync(join(root, to))) problems.push(`destination already exists: ${to}`);
}
if (problems.length) fail(`preflight failed\n  ${problems.join('\n  ')}`);

// Move files via git mv (preserves history)
let moved = 0;
for (const [from, to] of Object.entries(MOVES)) {
  mkdirSync(dirname(join(root, to)), { recursive: true });
  const r = spawnSync('git', ['mv', from, to], { cwd: root, stdio: 'pipe' });
  if (r.status !== 0) fail(`git mv ${from} → ${to}\n${r.stderr}`);
  console.log(`  ${from}\n    → ${to}`);
  moved++;
}

// Rewrite build/parts.json (same order, new paths)
const partsFile = join(root, 'build', 'parts.json');
const parts = JSON.parse(readFileSync(partsFile, 'utf8'));
const updated = parts.map((p) => MOVES[p] ?? p);
updated.forEach((p) => {
  if (!existsSync(join(root, p))) fail(`parts.json entry not found on disk: ${p}`);
});
writeFileSync(partsFile, JSON.stringify(updated, null, 2) + '\n', 'utf8');

console.log(`\n[done] ${moved} files moved, parts.json rewritten (${updated.length} entries, order unchanged).`);
console.log('Next: node build.mjs --no-deploy && compare output hash with previous build.');
