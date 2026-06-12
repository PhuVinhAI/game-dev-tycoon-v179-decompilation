import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as acorn from 'acorn';
import { expectNumberLiteralParity, expectStringLiteralParity } from '../helpers/literal-parity.js';
import { extractMonolithModule, repoRoot } from '../helpers/game-runtime.js';

const layer3RefactoredFiles = [
  'src/boot/game-flags.js',
  'src/boot/polyfills.js',
  'src/boot/splash-startup.js',
  'src/core/logger.js',
  'src/core/platform-shim.js',
  'src/core/error-reporting.js',
  'src/core/localization.js',
  'src/core/state-machine.js',
  'src/core/game-manager.js',
  'src/platform/steam.js',
  'src/persistence/data-store.js',
  'src/core/language-manager.js',
  'src/core/resource-keys.js',
  'src/presentation/ui/widgets/custom-alert.js',
  'src/core/sound.js',
  'src/presentation/visuals/canvas-manager.js',
  'src/core/resource-manager.js',
  'src/domain/models/booth.js',
  'src/domain/models/company.js',
  'src/domain/models/game.js',
  'src/domain/models/game-state.js',
  'src/domain/models/game-genre.js',
  'src/domain/models/genre.js',
  'src/domain/models/character.js',
  'src/domain/simulation/game-trends.js',
  'src/domain/models/notification.js',
  'src/persistence/save-game-data.js',
  'src/domain/simulation/general.js',
  'src/domain/simulation/media.js',
  'src/domain/simulation/missions.js',
  'src/domain/content/platforms.js',
  'src/domain/content/topics.js',
  'src/domain/simulation/reviews.js',
  'src/domain/simulation/sales.js',
  'src/domain/simulation/sales-events.js',
  'src/domain/content/decisions/core.js',
  'src/domain/content/decisions/early-game.js',
  'src/domain/content/decisions/milestones.js',
  'src/domain/content/decisions/staff-security.js',
  'src/domain/content/decisions/random-events.js',
  'src/domain/content/decisions/piracy-legal.js',
  'src/domain/content/decisions/office-upgrades.js',
  'src/domain/content/decisions/console-endgame.js',
  'src/domain/content/decisions/interviews-finance.js',
  'src/domain/simulation/project-contracts.js',
  'src/presentation/ui/widgets/flipping-counter.js',
  'src/domain/simulation/knowledge.js',
  'src/domain/content/company-names.js',
  'src/core/settings-gameplay.js',
  'src/presentation/ui/init.js',
  'src/presentation/ui/shell/main-menu.js',
  'src/presentation/ui/feedback/status-bar.js',
  'src/presentation/ui/company/conference.js',
  'src/presentation/ui/develop/develop-console.js',
  'src/presentation/ui/company/maintenance.js',
  'src/presentation/ui/modals.js',
  'src/presentation/ui/feedback/notifications-dialog.js',
  'src/presentation/ui/feedback/sidebar-notifications.js',
  'src/presentation/ui/develop/pickers.js',
  'src/presentation/ui/develop/game-definition.js',
  'src/presentation/ui/develop/features.js',
  'src/presentation/ui/develop/release-game.js',
  'src/presentation/ui/shell/cloud-save.js',
  'src/presentation/ui/shell/new-game-load-save.js',
  'src/presentation/ui/feedback/sales-cards.js',
  'src/presentation/ui/company/marketing.js',
  'src/presentation/ui/develop/create-engine.js',
  'src/presentation/ui/company/research-training.js',
  'src/presentation/ui/feedback/game-history.js',
  'src/presentation/ui/shell/game-end-trial.js',
  'src/presentation/ui/company/staff.js',
  'src/presentation/ui/company/boost-ui.js',
  'src/presentation/ui/develop/generic-project.js',
  'src/presentation/ui/company/contracts.js',
  'src/presentation/ui/feedback/achievements-panel.js',
  'src/presentation/ui/feedback/high-score-panel.js',
  'src/presentation/ui/feedback/reviews.js',
  'src/presentation/ui/widgets/context-menu.js',
  'src/presentation/ui/shell/support-us.js',
  'src/presentation/ui/widgets/jquery-typewrite.js',
  'src/presentation/ui/shell/newsletter-signup.js',
  'src/presentation/ui/shell/main-menu-banner.js',
  'src/presentation/ui/shell/mod-mismatch-dialog.js',
  'src/presentation/ui/shell/greenworks-workshop.js',
  'src/domain/simulation/media-trigger-notifications.js',
  'src/presentation/visuals/point-colors.js',
  'src/presentation/visuals/visuals-manager.js',
  'src/platform/windows-integration.js',
  'src/domain/simulation/tutorial.js',
  'src/domain/content/research/items.js',
  'src/domain/content/research/console.js',
  'src/domain/content/research/big-projects.js',
  'src/domain/content/training.js',
  'src/domain/simulation/achievements.js',
  'src/presentation/visuals/sprite-sheets/sprite-sheet-x.js',
  'src/presentation/visuals/sprite-sheets/animation-sprite-sheets.js',
  'src/presentation/visuals/sprite-sheets/animation-sprite-sheets-lowres.js',
  'src/presentation/visuals/sprite-sheets/animation-sprite-sheets-hires.js',
  'src/presentation/visuals/bitmap-animation-factory.js',
  'src/presentation/visuals/composite-bitmap-animation.js',
  'src/presentation/visuals/game-status-bar.js',
  'src/presentation/visuals/level-overlay.js',
  'src/presentation/visuals/points-display-visual.js',
  'src/presentation/visuals/progress-bar-visual.js',
  'src/presentation/visuals/character-overlay.js',
  'src/presentation/visuals/project-worker-visual.js',
  'src/presentation/visuals/hype-points-visual.js',
  'src/presentation/visuals/circular-progress-visual.js',
  'src/persistence/serializers/topics-serializer.js',
  'src/persistence/serializers/engine-parts-serializer.js',
  'src/persistence/serializers/engine-serializer.js',
  'src/persistence/serializers/feature-serializer.js',
  'src/persistence/serializers/platforms-serializer.js',
  'src/persistence/serializers/company-feature-serializer.js',
  'src/persistence/serializers/spawned-points-serializer.js',
  'src/domain/simulation/level-calculator.js',
  'src/presentation/ui/shell/update-notifications.js',
  'src/persistence/savegame-migrator.js',
  'src/persistence/savegame-converter.js',
  'src/platform/support-packs.js',
  'src/core/analytics.js',
  'src/core/update-checker.js',
  'src/platform/greenworks.js',
  'src/framework/feature-registry.js',
];

describe('Layer 2 source parity baseline', () => {
  it('tracks every Layer 3 refactored file in build/parts.json', () => {
    const parts = JSON.parse(readFileSync('build/parts.json', 'utf8'));
    for (const file of layer3RefactoredFiles) {
      expect(parts).toContain(file);
    }
  });

  it('keeps all Layer 3 refactored source files syntax-valid', () => {
    for (const file of layer3RefactoredFiles) {
      acorn.parse(readFileSync(file, 'utf8'), {
        ecmaVersion: 2020,
        allowReturnOutsideFunction: true,
      });
    }
  });

  it('keeps string literals unchanged for current Layer 2 work', () => {
    for (const pair of currentLayer2LiteralPairs) {
      expectStringLiteralParity(pair.monolithSource(), pair.refactorSource());
    }
  });

  it('keeps number literals unchanged for current Layer 2 work', () => {
    for (const pair of currentLayer2LiteralPairs) {
      expectNumberLiteralParity(pair.monolithSource(), pair.refactorSource());
    }
  });
});

const monolithSource = readFileSync(join(repoRoot, 'src/_monolith/beautified.js'), 'utf8');

const currentLayer2LiteralPairs = [
  literalPairFromSources(
    () => sliceMonolithSourceAfter('GameFlags = Object.freeze(GameFlags);', '\nvar Logger ='),
    () => readSourceFiles(['src/boot/polyfills.js'])
  ),
  literalPair('GameGenre', ['src/domain/models/game-genre.js']),
  literalPair('Genre', ['src/domain/models/genre.js']),
  literalPair('GameState', ['src/domain/models/game-state.js']),
  literalPair('Logger', ['src/core/logger.js']),
  literalPair('PlatformShim', ['src/core/platform-shim.js']),
  literalPair('ErrorReporting', ['src/core/error-reporting.js']),
  literalPairFromSources(
    () => sliceMonolithSource('State = { GameStarting:', ';\n(function()', 1),
    () => readSourceFiles(['src/core/state-machine.js'])
  ),
  literalPair('GameManager', ['src/core/state-machine.js', 'src/core/game-manager.js']),
  literalPair('Steam', ['src/platform/steam.js']),
  literalPair('SplashScreen', ['src/boot/splash-startup.js']),
  literalPair('CustomAlert', ['src/presentation/ui/widgets/custom-alert.js']),
  literalPair('Sound', ['src/core/sound.js']),
  literalPair('CanvasManager', ['src/presentation/visuals/canvas-manager.js']),
  literalPair('GameDev', ['src/core/resource-manager.js']),
  literalPair('Booth', ['src/domain/models/booth.js']),
  literalPair('Company', ['src/domain/models/company.js']),
  literalPair('Game', ['src/domain/models/game.js']),
  literalPair('NotificationType', ['src/domain/models/notification.js']),
  literalPair('SPAWN_POINTS_DURATION', ['src/domain/models/character.js']),
  literalPair('SaveGameData', ['src/persistence/save-game-data.js']),
  literalPair('LevelCalculator', ['src/domain/simulation/level-calculator.js']),
  literalPair('GameTrends', ['src/domain/simulation/game-trends.js']),
  literalPair('LOGWEEKSALES', ['src/domain/simulation/general.js']),
  literalPair('Media', ['src/domain/simulation/media.js']),
  literalPair('Reviews', ['src/domain/simulation/reviews.js']),
  literalPair('Sales', ['src/domain/simulation/sales.js']),
  literalPair('Achievements', ['src/domain/simulation/achievements.js']),
  literalPair('ResourceKeys', ['src/core/resource-keys.js']),
  literalPair('AnimationSpriteSheets', [
    'src/presentation/visuals/sprite-sheets/animation-sprite-sheets.js',
    'src/presentation/visuals/sprite-sheets/animation-sprite-sheets-lowres.js',
    'src/presentation/visuals/sprite-sheets/animation-sprite-sheets-hires.js',
  ]),
  literalPair('TopicsSerializer', ['src/persistence/serializers/topics-serializer.js']),
  literalPair('EnginePartsSerializer', ['src/persistence/serializers/engine-parts-serializer.js']),
  literalPair('EngineSerializer', ['src/persistence/serializers/engine-serializer.js']),
  literalPair('FeatureSerializer', ['src/persistence/serializers/feature-serializer.js']),
  literalPair('PlatformsSerializer', ['src/persistence/serializers/platforms-serializer.js']),
  literalPair('CompanyFeatureSerializer', ['src/persistence/serializers/company-feature-serializer.js']),
  literalPair('SpawnedPointsSerializer', ['src/persistence/serializers/spawned-points-serializer.js']),
  literalPair('Topics', ['src/domain/content/topics.js']),
  literalPair('Platforms', ['src/domain/content/platforms.js']),
  literalPair('Research', [
    'src/domain/content/research/items.js',
    'src/domain/content/research/console.js',
    'src/domain/content/research/big-projects.js',
  ]),
  literalPair('Training', ['src/domain/content/training.js']),
  literalPair('Missions', ['src/domain/simulation/missions.js']),
  literalPair('SalesEvents', ['src/domain/simulation/sales-events.js']),
  literalPair('Knowledge', ['src/domain/simulation/knowledge.js']),
  literalPair('ProjectContracts', ['src/domain/simulation/project-contracts.js']),
  literalPairFromSources(
    () => sliceMonolithSource('var CompanyNames =', '\nvar UI ='),
    () => readSourceFiles(['src/domain/content/company-names.js', 'src/core/settings-gameplay.js'])
  ),
  literalPairFromSources(
    () => sliceMonolithSource('var UI = {}', '\nvar DESIGN_POINTS_COLOR'),
    () => readSourceFiles(uiSourcePaths)
  ),
  literalPairFromSources(
    () => sliceMonolithSource('var DESIGN_POINTS_COLOR', '\nvar WindowsIntegration ='),
    () => readSourceFiles(visualsManagerSourcePaths)
  ),
  literalPair('LanguageMgr', ['src/core/language-manager.js']),
  literalPair('DataStore', ['src/persistence/data-store.js']),
  literalPair('SavegameMigrator', ['src/persistence/savegame-migrator.js']),
  literalPair('SavegameConverter', ['src/persistence/savegame-converter.js']),
  literalPair('SupportPacks', ['src/platform/support-packs.js']),
  literalPair('ghg4', ['src/core/analytics.js']),
  literalPair('WindowsIntegration', ['src/platform/windows-integration.js']),
  literalPair('Tutorial', ['src/domain/simulation/tutorial.js']),
  literalPairFromSources(
    () => sliceMonolithSource('var SpriteSheetX', '\nvar TopicsSerializer ='),
    () => readSourceFiles(visualClassSourcePaths)
  ),
  literalPair('UpdateNotifications', ['src/presentation/ui/shell/update-notifications.js']),
  literalPairFromSources(
    () => sliceMonolithSource('var UpdateChecker = {}', '\nif (GameFlags.IS_STEAM'),
    () => readSourceFiles(['src/core/update-checker.js'])
  ),
  literalPairFromSources(
    () => extractGreenworksSource(),
    () => readSourceFiles(['src/platform/greenworks.js'])
  ),
];

const uiSourcePaths = [
  'src/presentation/ui/init.js',
  'src/presentation/ui/shell/main-menu.js',
  'src/presentation/ui/feedback/status-bar.js',
  'src/presentation/ui/company/conference.js',
  'src/presentation/ui/develop/develop-console.js',
  'src/presentation/ui/company/maintenance.js',
  'src/presentation/ui/modals.js',
  'src/presentation/ui/feedback/notifications-dialog.js',
  'src/presentation/ui/feedback/sidebar-notifications.js',
  'src/presentation/ui/develop/pickers.js',
  'src/presentation/ui/develop/game-definition.js',
  'src/presentation/ui/develop/features.js',
  'src/presentation/ui/develop/release-game.js',
  'src/presentation/ui/shell/cloud-save.js',
  'src/presentation/ui/shell/new-game-load-save.js',
  'src/presentation/ui/feedback/sales-cards.js',
  'src/presentation/ui/company/marketing.js',
  'src/presentation/ui/develop/create-engine.js',
  'src/presentation/ui/company/research-training.js',
  'src/presentation/ui/feedback/game-history.js',
  'src/presentation/ui/shell/game-end-trial.js',
  'src/presentation/ui/company/staff.js',
  'src/presentation/ui/company/boost-ui.js',
  'src/presentation/ui/develop/generic-project.js',
  'src/presentation/ui/company/contracts.js',
  'src/presentation/ui/feedback/achievements-panel.js',
  'src/presentation/ui/feedback/high-score-panel.js',
  'src/presentation/ui/feedback/reviews.js',
  'src/presentation/ui/widgets/context-menu.js',
  'src/presentation/ui/shell/support-us.js',
  'src/presentation/ui/widgets/jquery-typewrite.js',
  'src/presentation/ui/shell/newsletter-signup.js',
  'src/presentation/ui/shell/main-menu-banner.js',
  'src/presentation/ui/shell/mod-mismatch-dialog.js',
  'src/presentation/ui/shell/greenworks-workshop.js',
  'src/domain/simulation/media-trigger-notifications.js',
];

const visualsManagerSourcePaths = [
  'src/presentation/visuals/point-colors.js',
  'src/presentation/visuals/visuals-manager.js',
];

const visualClassSourcePaths = [
  'src/presentation/visuals/sprite-sheets/sprite-sheet-x.js',
  'src/presentation/visuals/sprite-sheets/animation-sprite-sheets.js',
  'src/presentation/visuals/sprite-sheets/animation-sprite-sheets-lowres.js',
  'src/presentation/visuals/sprite-sheets/animation-sprite-sheets-hires.js',
  'src/presentation/visuals/bitmap-animation-factory.js',
  'src/presentation/visuals/composite-bitmap-animation.js',
  'src/presentation/visuals/game-status-bar.js',
  'src/presentation/visuals/level-overlay.js',
  'src/presentation/visuals/points-display-visual.js',
  'src/presentation/visuals/progress-bar-visual.js',
  'src/presentation/visuals/character-overlay.js',
  'src/presentation/visuals/project-worker-visual.js',
  'src/presentation/visuals/hype-points-visual.js',
  'src/presentation/visuals/circular-progress-visual.js',
];

function literalPair(monolithModule, refactorPaths) {
  return literalPairFromSources(
    () => extractMonolithModule(monolithSource, monolithModule),
    () => readSourceFiles(refactorPaths)
  );
}

function literalPairFromSources(monolithSourceFn, refactorSourceFn) {
  return {
    monolithSource: monolithSourceFn,
    refactorSource: refactorSourceFn,
  };
}

function readSourceFiles(paths) {
  return paths.map((file) => readFileSync(file, 'utf8')).join('\n');
}

function sliceMonolithSource(startMarker, endMarker, endOffset = 0) {
  const start = monolithSource.indexOf(startMarker);
  if (start < 0) throw new Error(`Cannot find monolith slice start: ${startMarker}`);
  const end = monolithSource.indexOf(endMarker, start);
  if (end < 0) throw new Error(`Cannot find monolith slice end: ${endMarker}`);
  return monolithSource.slice(start, end + endOffset);
}

function sliceMonolithSourceAfter(startMarker, endMarker) {
  const start = monolithSource.indexOf(startMarker);
  if (start < 0) throw new Error(`Cannot find monolith slice start: ${startMarker}`);
  const end = monolithSource.indexOf(endMarker, start);
  if (end < 0) throw new Error(`Cannot find monolith slice end: ${endMarker}`);
  return monolithSource.slice(start + startMarker.length, end);
}

function extractGreenworksSource() {
  const greenworksVar = monolithSource.indexOf('var Greenworks = {}');
  const start = greenworksVar >= 0 ? monolithSource.lastIndexOf('if (GameFlags.IS_STEAM', greenworksVar) : -1;
  if (start < 0) throw new Error('Cannot find Greenworks source');
  return monolithSource.slice(start);
}
