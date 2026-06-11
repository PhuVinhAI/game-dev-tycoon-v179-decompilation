/**
 * Layer 1: rename/move src files to semantic paths. Writes build/parts.json.
 * Usage: node tools/migrate-rename-files.mjs
 *
 * HISTORICAL — already executed; superseded by tools/migrate-structure-v2.mjs.
 * Re-running would overwrite build/parts.json with stale (pre-v2) paths.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'fs';

console.error('[abort] Layer 1 migration already applied — see tools/migrate-structure-v2.mjs.');
process.exit(1);
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

/** @type {Record<string, string>} */
const FILE_MAP = {
  'src/core/00-header.js': 'src/boot/copyright.js',
  'src/core/01-game-flags.js': 'src/boot/game-flags.js',
  'src/core/02-polyfills.js': 'src/boot/polyfills.js',
  'src/core/03-logger.js': 'src/core/logger.js',
  'src/core/04-platform-shim.js': 'src/core/platform-shim.js',
  'src/core/05-error-reporting.js': 'src/core/error-reporting.js',
  'src/core/06-localization.js': 'src/core/localization.js',
  'src/core/07-state.js': 'src/core/state-machine.js',
  'src/core/07-game-manager.js': 'src/core/game-manager.js',
  'src/core/08-steam.js': 'src/platform/steam.js',
  'src/core/09-data-store.js': 'src/core/data-store.js',
  'src/core/10-language-mgr.js': 'src/core/language-manager.js',
  'src/core/11-resource-keys.js': 'src/core/resource-keys.js',
  'src/core/12-custom-alert.js': 'src/core/custom-alert.js',
  'src/core/13-splash-startup.js': 'src/core/splash-startup.js',
  'src/core/14-sound.js': 'src/core/sound.js',
  'src/core/15-canvas-manager.js': 'src/core/canvas-manager.js',
  'src/core/16-resource-manager.js': 'src/core/resource-manager.js',
  'src/models/17-booth.js': 'src/domain/models/booth.js',
  'src/models/18-company.js': 'src/domain/models/company.js',
  'src/models/19-game.js': 'src/domain/models/game.js',
  'src/models/20-game-state.js': 'src/domain/models/game-state.js',
  'src/models/21-game-genre.js': 'src/domain/models/game-genre.js',
  'src/models/22-genre.js': 'src/domain/models/genre.js',
  'src/models/23-character.js': 'src/domain/models/character.js',
  'src/gameplay/23-game-trends.js': 'src/domain/simulation/game-trends.js',
  'src/gameplay/24-notification.js': 'src/domain/simulation/notification.js',
  'src/gameplay/25-save-game-data.js': 'src/persistence/save-game-data.js',
  'src/gameplay/25-general.js': 'src/domain/simulation/general.js',
  'src/gameplay/26-media.js': 'src/domain/simulation/media.js',
  'src/gameplay/26-missions.js': 'src/domain/simulation/missions.js',
  'src/gameplay/27-platforms.js': 'src/domain/content/platforms.js',
  'src/gameplay/28-topics.js': 'src/domain/content/topics.js',
  'src/gameplay/29-reviews.js': 'src/domain/simulation/reviews.js',
  'src/gameplay/30-sales.js': 'src/domain/simulation/sales.js',
  'src/gameplay/31-sales-events.js': 'src/domain/simulation/sales-events.js',
  'src/gameplay/decision-notifications/32-01-core.js': 'src/domain/content/decisions/core.js',
  'src/gameplay/decision-notifications/32-02-early-game.js': 'src/domain/content/decisions/early-game.js',
  'src/gameplay/decision-notifications/32-03-milestones.js': 'src/domain/content/decisions/milestones.js',
  'src/gameplay/decision-notifications/32-04-staff-security.js': 'src/domain/content/decisions/staff-security.js',
  'src/gameplay/decision-notifications/32-05-random-events.js': 'src/domain/content/decisions/random-events.js',
  'src/gameplay/decision-notifications/32-06-piracy-legal.js': 'src/domain/content/decisions/piracy-legal.js',
  'src/gameplay/decision-notifications/32-07-office-upgrades.js': 'src/domain/content/decisions/office-upgrades.js',
  'src/gameplay/decision-notifications/32-08-console-endgame.js': 'src/domain/content/decisions/console-endgame.js',
  'src/gameplay/decision-notifications/32-09-interviews-finance.js': 'src/domain/content/decisions/interviews-finance.js',
  'src/gameplay/33-project-contracts.js': 'src/domain/simulation/project-contracts.js',
  'src/gameplay/34-flipping-counter.js': 'src/presentation/ui/flipping-counter.js',
  'src/gameplay/35-knowledge.js': 'src/domain/simulation/knowledge.js',
  'src/gameplay/36-company-names.js': 'src/domain/content/company-names.js',
  'src/gameplay/37-settings-gameplay.js': 'src/core/settings-gameplay.js',
  'src/ui/38-ui-01-init.js': 'src/presentation/ui/init.js',
  'src/ui/38-ui-02-main-menu.js': 'src/presentation/ui/main-menu.js',
  'src/ui/38-ui-03-status-bar.js': 'src/presentation/ui/status-bar.js',
  'src/ui/38-ui-04-conference.js': 'src/presentation/ui/conference.js',
  'src/ui/38-ui-05-develop-console.js': 'src/presentation/ui/develop-console.js',
  'src/ui/38-ui-06-maintenance.js': 'src/presentation/ui/maintenance.js',
  'src/ui/38-ui-07-modals.js': 'src/presentation/ui/modals.js',
  'src/ui/38-ui-08-notifications-dialog.js': 'src/presentation/ui/notifications-dialog.js',
  'src/ui/38-ui-09-sidebar-notifications.js': 'src/presentation/ui/sidebar-notifications.js',
  'src/ui/38-ui-10-pickers.js': 'src/presentation/ui/pickers.js',
  'src/ui/38-ui-11-game-definition.js': 'src/presentation/ui/game-definition.js',
  'src/ui/38-ui-12-features.js': 'src/presentation/ui/features.js',
  'src/ui/38-ui-13-release-game.js': 'src/presentation/ui/release-game.js',
  'src/ui/38-ui-14-cloud-save.js': 'src/presentation/ui/cloud-save.js',
  'src/ui/38-ui-15-new-game-load-save.js': 'src/presentation/ui/new-game-load-save.js',
  'src/ui/38-ui-16-sales-cards.js': 'src/presentation/ui/sales-cards.js',
  'src/ui/38-ui-17-marketing.js': 'src/presentation/ui/marketing.js',
  'src/ui/38-ui-18-create-engine.js': 'src/presentation/ui/create-engine.js',
  'src/ui/38-ui-19-research-training.js': 'src/presentation/ui/research-training.js',
  'src/ui/38-ui-20-game-history.js': 'src/presentation/ui/game-history.js',
  'src/ui/38-ui-21-game-end-trial.js': 'src/presentation/ui/game-end-trial.js',
  'src/ui/38-ui-22-staff.js': 'src/presentation/ui/staff.js',
  'src/ui/38-ui-23-boost-ui.js': 'src/presentation/ui/boost-ui.js',
  'src/ui/38-ui-24-generic-project.js': 'src/presentation/ui/generic-project.js',
  'src/ui/38-ui-25-contracts.js': 'src/presentation/ui/contracts.js',
  'src/ui/38-ui-26-achievements.js': 'src/presentation/ui/achievements-panel.js',
  'src/ui/38-ui-27-panels.js': 'src/presentation/ui/panels.js',
  'src/ui/38-ui-28-reviews.js': 'src/presentation/ui/reviews.js',
  'src/ui/38-ui-29-context-menu.js': 'src/presentation/ui/context-menu.js',
  'src/ui/38-ui-30-support-us.js': 'src/presentation/ui/support-us.js',
  'src/ui/38-ui-31-jquery-typewrite.js': 'src/presentation/ui/jquery-typewrite.js',
  'src/ui/38-ui-32-post-mortem.js': 'src/presentation/ui/post-mortem.js',
  'src/ui/38-ui-33-newsletter.js': 'src/presentation/ui/newsletter.js',
  'src/ui/38-ui-34-main-menu-banner.js': 'src/presentation/ui/main-menu-banner.js',
  'src/ui/38-ui-35-mod-mismatch.js': 'src/presentation/ui/greenworks-workshop.js',
  'src/gameplay/39-media-trigger-notifications.js': 'src/domain/simulation/media-trigger-notifications.js',
  'src/visuals/40-point-colors.js': 'src/presentation/visuals/point-colors.js',
  'src/visuals/41-visuals-manager.js': 'src/presentation/visuals/visuals-manager.js',
  'src/core/42-windows-integration.js': 'src/platform/windows-integration.js',
  'src/gameplay/43-tutorial.js': 'src/domain/simulation/tutorial.js',
  'src/gameplay/44-research-items.js': 'src/domain/content/research/items.js',
  'src/gameplay/44-research-console.js': 'src/domain/content/research/console.js',
  'src/gameplay/44-research-big-projects.js': 'src/domain/content/research/big-projects.js',
  'src/gameplay/45-training.js': 'src/domain/content/training.js',
  'src/gameplay/46-achievements.js': 'src/domain/simulation/achievements.js',
  'src/visuals/47-sprite-sheet-x.js': 'src/presentation/visuals/sprite-sheet-x.js',
  'src/visuals/48-animation-sprite-sheets.js': 'src/presentation/visuals/animation-sprite-sheets.js',
  'src/visuals/48-animation-sprite-sheets-lowres.js': 'src/presentation/visuals/animation-sprite-sheets-lowres.js',
  'src/visuals/48-animation-sprite-sheets-hires.js': 'src/presentation/visuals/animation-sprite-sheets-hires.js',
  'src/visuals/49-bitmap-animation-factory.js': 'src/presentation/visuals/bitmap-animation-factory.js',
  'src/visuals/50-composite-bitmap-animation.js': 'src/presentation/visuals/composite-bitmap-animation.js',
  'src/visuals/51-game-status-bar.js': 'src/presentation/visuals/game-status-bar.js',
  'src/visuals/52-level-overlay.js': 'src/presentation/visuals/level-overlay.js',
  'src/visuals/53-points-display-visual.js': 'src/presentation/visuals/points-display-visual.js',
  'src/visuals/54-progress-bar-visual.js': 'src/presentation/visuals/progress-bar-visual.js',
  'src/visuals/55-character-overlay.js': 'src/presentation/visuals/character-overlay.js',
  'src/visuals/56-project-worker-visual.js': 'src/presentation/visuals/project-worker-visual.js',
  'src/visuals/57-hype-points-visual.js': 'src/presentation/visuals/hype-points-visual.js',
  'src/visuals/58-circular-progress-visual.js': 'src/presentation/visuals/circular-progress-visual.js',
  'src/persistence/59-topics-serializer.js': 'src/persistence/topics-serializer.js',
  'src/persistence/60-engine-parts-serializer.js': 'src/persistence/engine-parts-serializer.js',
  'src/persistence/61-engine-serializer.js': 'src/persistence/engine-serializer.js',
  'src/persistence/62-feature-serializer.js': 'src/persistence/feature-serializer.js',
  'src/persistence/63-platforms-serializer.js': 'src/persistence/platforms-serializer.js',
  'src/persistence/64-company-feature-serializer.js': 'src/persistence/company-feature-serializer.js',
  'src/persistence/65-spawned-points-serializer.js': 'src/persistence/spawned-points-serializer.js',
  'src/persistence/66-level-calculator.js': 'src/persistence/level-calculator.js',
  'src/persistence/67-update-notifications.js': 'src/persistence/update-notifications.js',
  'src/persistence/68-savegame-migrator.js': 'src/persistence/savegame-migrator.js',
  'src/persistence/69-savegame-converter.js': 'src/persistence/savegame-converter.js',
  'src/core/70-support-packs.js': 'src/platform/support-packs.js',
  'src/core/71-analytics.js': 'src/core/analytics.js',
  'src/core/72-update-checker.js': 'src/core/update-checker.js',
  'src/core/73-greenworks.js': 'src/platform/greenworks.js',
  'src/framework/74-feature-registry.js': 'src/framework/feature-registry.js',
};

const BUILD_ORDER = Object.values(FILE_MAP).concat(['src/_monolith/remainder.js']);

function moveFile(from, to) {
  const fromAbs = join(root, from);
  const toAbs = join(root, to);
  if (!existsSync(fromAbs)) {
    if (existsSync(toAbs)) {
      console.log(`  skip (already migrated): ${to}`);
      return;
    }
    throw new Error(`Missing source: ${from}`);
  }
  mkdirSync(dirname(toAbs), { recursive: true });
  renameSync(fromAbs, toAbs);
  console.log(`  ${from} → ${to}`);
}

// Migrate files in dependency-safe order (sources first)
for (const from of Object.keys(FILE_MAP)) {
  moveFile(from, FILE_MAP[from]);
}

// Remove empty legacy directories
for (const dir of [
  'src/ui',
  'src/models',
  'src/visuals',
  'src/gameplay/decision-notifications',
  'src/gameplay',
]) {
  const abs = join(root, dir);
  if (existsSync(abs)) {
    try {
      rmSync(abs, { recursive: true, force: true });
      console.log(`  removed empty: ${dir}`);
    } catch {
      /* may still have files */
    }
  }
}

// Remove leftover numbered core files if any
for (const dir of ['src/core']) {
  const abs = join(root, dir);
  if (!existsSync(abs)) continue;
}

mkdirSync(join(root, 'build'), { recursive: true });
writeFileSync(
  join(root, 'build', 'parts.json'),
  JSON.stringify(BUILD_ORDER, null, 2) + '\n',
  'utf8',
);

// Remove old split manifests
for (const f of [
  'tools/ui-split-parts.json',
  'tools/decision-notifications-parts.json',
  'tools/animation-sprite-parts.json',
]) {
  const p = join(root, f);
  if (existsSync(p)) {
    rmSync(p);
    console.log(`  removed ${f}`);
  }
}

console.log(`\nWrote build/parts.json (${BUILD_ORDER.length} parts)`);
