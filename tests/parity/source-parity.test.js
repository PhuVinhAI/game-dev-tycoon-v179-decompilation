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
  'src/core/game-manager-labs.js',
  'src/core/game-manager-contracts.js',
  'src/persistence/data-store.js',
  'src/core/language-manager.js',
  'src/core/resource-keys.js',
  'src/presentation/ui/widgets/custom-alert.js',
  'src/core/sound.js',
  'src/presentation/visuals/canvas-manager.js',
  'src/core/resource-manager.js',
  'src/domain/models/booth.js',
  'src/domain/workstation/workstation-service.js',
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
  'src/presentation/ui/shell/new-game-load-save.js',
  'src/presentation/ui/feedback/sales-cards.js',
  'src/presentation/ui/company/marketing.js',
  'src/presentation/ui/develop/create-engine.js',
  'src/presentation/ui/company/research-training.js',
  'src/presentation/ui/feedback/game-history.js',
  'src/presentation/ui/shell/game-end.js',
  'src/presentation/ui/company/staff.js',
  'src/presentation/ui/company/boost-ui.js',
  'src/presentation/ui/develop/generic-project.js',
  'src/presentation/ui/company/contracts.js',
  'src/presentation/ui/feedback/achievements-panel.js',
  'src/presentation/ui/feedback/high-score-panel.js',
  'src/presentation/ui/feedback/reviews.js',
  'src/presentation/ui/widgets/context-menu.js',
  'src/presentation/ui/widgets/jquery-typewrite.js',
  'src/presentation/ui/shell/mod-mismatch-dialog.js',
  'src/domain/simulation/media-trigger-notifications.js',
  'src/presentation/visuals/point-colors.js',
  'src/presentation/visuals/visuals-manager.js',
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
  'src/persistence/savegame-migrator.js',
  'src/persistence/savegame-converter.js',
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

  it('keeps CanvasManager free of GameManager lab/contract extensions', () => {
    const source = readFileSync('src/presentation/visuals/canvas-manager.js', 'utf8');
    expect(source).not.toContain('manager.startProject');
    expect(source).not.toContain('manager.finishProject');
    expect(source).not.toContain('manager.enableContracts');
    expect(source).not.toContain('manager.startContract');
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
  literalPair('ErrorReporting', ['src/core/error-reporting.js']),
  literalPairFromSources(
    () => sliceMonolithSource('State = { GameStarting:', ';\n(function()', 1),
    () => readSourceFiles(['src/core/state-machine.js'])
  ),
  literalPairFromSources(
    () => sliceMonolithSource('var CanvasManager =', '\n(function() {\n  var a = GameManager;'),
    () => readSourceFiles(['src/presentation/visuals/canvas-manager.js'])
  ),
  literalPairFromSources(
    () => withoutLegacyProjectAnalytics(
      sliceMonolithSource('\n(function() {\n  var a = GameManager;', '\nvar GameDev = { ResourceManager: {} };')
    ),
    () => readSourceFiles(['src/core/game-manager-labs.js', 'src/core/game-manager-contracts.js'])
  ),
  literalPair('GameDev', ['src/core/resource-manager.js']),
  literalPair('Booth', ['src/domain/models/booth.js']),
  literalPair('Game', ['src/domain/models/game.js']),
  literalPair('NotificationType', ['src/domain/models/notification.js']),
  literalPair('SPAWN_POINTS_DURATION', ['src/domain/models/character.js']),
  literalPair('SaveGameData', ['src/persistence/save-game-data.js']),
  literalPair('LevelCalculator', ['src/domain/simulation/level-calculator.js']),
  literalPair('GameTrends', ['src/domain/simulation/game-trends.js']),
  literalPair('Reviews', ['src/domain/simulation/reviews.js']),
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
  literalPairFromSources(
    () => extractMonolithModule(monolithSource, 'Topics').replace(/"Game Dev"/g, '"Tech Industry"'),
    () => readSourceFiles(['src/domain/content/topics.js'])
  ),
  literalPair('Missions', ['src/domain/simulation/missions.js']),
  literalPair('SalesEvents', ['src/domain/simulation/sales-events.js']),
  literalPair('Knowledge', ['src/domain/simulation/knowledge.js']),
  literalPair('SavegameConverter', ['src/persistence/savegame-converter.js']),
  literalPair('Tutorial', ['src/domain/simulation/tutorial.js']),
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
  'src/presentation/ui/shell/new-game-load-save.js',
  'src/presentation/ui/feedback/sales-cards.js',
  'src/presentation/ui/company/marketing.js',
  'src/presentation/ui/develop/create-engine.js',
  'src/presentation/ui/company/research-training.js',
  'src/presentation/ui/feedback/game-history.js',
  'src/presentation/ui/shell/game-end.js',
  'src/presentation/ui/company/staff.js',
  'src/presentation/ui/company/boost-ui.js',
  'src/presentation/ui/develop/generic-project.js',
  'src/presentation/ui/company/contracts.js',
  'src/presentation/ui/feedback/achievements-panel.js',
  'src/presentation/ui/feedback/high-score-panel.js',
  'src/presentation/ui/feedback/reviews.js',
  'src/presentation/ui/widgets/context-menu.js',
  'src/presentation/ui/widgets/jquery-typewrite.js',
  'src/presentation/ui/shell/mod-mismatch-dialog.js',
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

function withoutLegacyProjectAnalytics(source) {
  return source.replace(', ghg4.ghg5("project complete", { id: b.id })', '');
}

function sliceMonolithSource(startMarker, endMarker, endOffset = 0) {
  const start = findLineEndingAgnostic(monolithSource, startMarker);
  if (start < 0) throw new Error(`Cannot find monolith slice start: ${startMarker}`);
  const end = findLineEndingAgnostic(monolithSource, endMarker, start);
  if (end < 0) throw new Error(`Cannot find monolith slice end: ${endMarker}`);
  return monolithSource.slice(start, end + endOffset);
}

function sliceMonolithSourceAfter(startMarker, endMarker) {
  const startMatch = findLineEndingAgnosticMatch(monolithSource, startMarker);
  const start = startMatch.index;
  if (start < 0) throw new Error(`Cannot find monolith slice start: ${startMarker}`);
  const end = findLineEndingAgnostic(monolithSource, endMarker, start);
  if (end < 0) throw new Error(`Cannot find monolith slice end: ${endMarker}`);
  return monolithSource.slice(start + startMatch.marker.length, end);
}

function findLineEndingAgnostic(source, marker, fromIndex = 0) {
  return findLineEndingAgnosticMatch(source, marker, fromIndex).index;
}

function findLineEndingAgnosticMatch(source, marker, fromIndex = 0) {
  var index = source.indexOf(marker, fromIndex);
  if (index >= 0) return { index, marker };
  var crlfMarker = marker.replace(/\n/g, '\r\n');
  return { index: source.indexOf(crlfMarker, fromIndex), marker: crlfMarker };
}
