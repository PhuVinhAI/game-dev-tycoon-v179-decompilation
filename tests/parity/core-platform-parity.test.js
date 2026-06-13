import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import {
  createGameSandbox,
  loadRefactorRuntime,
  repoRoot,
} from '../helpers/game-runtime.js';

describe('Layer 2 P3 parity: State enum', () => {
  it('keeps state machine enum values in sync', () => {
    const refactor = loadRefactorRuntime(['src/core/state-machine.js']);
    const monolith = createGameSandbox();
    vm.runInContext(extractStateSlice(), monolith);

    expect(refactor.State).toEqual(monolith.State);
    expect(refactor.State).toEqual({
      GameStarting: 'GameStarting',
      Idle: 'Idle',
      CreateGame: 'CreateGame',
      GameDefinition: 'GameDefinition',
      PickWorkItems: 'PickWorkItems',
      ExecuteWorkItems: 'ExecuteWorkItems',
      ReleaseGame: 'ReleaseGame',
    });
  });
});

describe('Layer 2 P3 parity: DataStore local backend', () => {
  it('keeps settings, scores, and slots on localStorage only', () => {
    const ctx = loadRefactorRuntime(['src/persistence/data-store.js'], createDataStoreGlobals());
    const snapshot = snapshotDataStore(ctx);

    expect(snapshot).toMatchObject({
      events: ['save-ok', 'load:slot body', 'canvas-error'],
      highScores: [
        { name: 'Old', score: 20 },
        { name: 'Higher', score: 50 },
      ],
      gameManagerSaves: [{ slot: 'b', data: null }],
      hasRemoteSettings: false,
      hasMismatchStrategy: false,
    });
    expect(JSON.parse(snapshot.settingsJson)).toMatchObject({
      achievements: { achieved: ['old', 'new'] },
      messageSettings: { SalesReports: false, GameReports: true },
      tutorialSettings: { 'tutorials-shown': ['intro'] },
    });
  });
});

describe('Layer 2 regression: FeatureRegistry extension point', () => {
  it('registers unique entries, calls hooks, and applies visible research only', () => {
    const ctx = loadRefactorRuntime(['src/framework/feature-registry.js'], {
      Logger: createFeatureRegistryLogger(),
      Research: {},
    });
    const snapshot = snapshotFeatureRegistry(ctx);

    expect(snapshot).toEqual({
      allIds: ['visible', 'hidden'],
      hookCalls: ['visible', 'hidden'],
      researchKeys: ['visibleResearch'],
      errors: ['FeatureRegistry.register: entry must have id'],
      infos: ['FeatureRegistry: skipping duplicate id visible'],
      copyIsolated: true,
    });
  });
});

function snapshotDataStore(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        var events = [];
        DataStore.setValue(
          'settings',
          JSON.stringify({
            achievements: { achieved: ['old'] },
            highScore: { a: { name: 'Old', score: 20 } },
            messageSettings: { SalesReports: false },
          })
        );
        DataStore.initSettings();
        DataStore.getAchievements().achieved.push('new');
        DataStore.getTutorialSettings()['tutorials-shown'].push('intro');
        DataStore.getMessageSettings().GameReports = true;
        DataStore.saveSettings();
        DataStore.saveToSlotAsync(
          2,
          'slot body',
          function () {
            events.push('save-ok');
          },
          function () {
            events.push('save-error');
          }
        );
        DataStore.loadSlotAsync(
          2,
          function (content) {
            events.push('load:' + content);
          },
          function () {
            events.push('load-error');
          }
        );
        DataStore.saveCanvasToFile(
          {},
          'canvas.png',
          function () {
            events.push('canvas-ok');
          },
          function () {
            events.push('canvas-error');
          }
        );
        DataStore.setScore('a', 'Lower', 10);
        DataStore.setScore('b', 'Higher', 50);
        return JSON.stringify({
          hasMismatchStrategy: typeof SaveMismatchStrategy !== 'undefined',
          events: events,
          achievements: DataStore.getAchievements(),
          tutorialSettings: DataStore.getTutorialSettings(),
          messageSettings: DataStore.getMessageSettings(),
          settingsJson: DataStore.getValue('settings'),
          hasRemoteSettings: Object.prototype.hasOwnProperty.call(DataStore, 'remoteSettings'),
          highScores: DataStore.getHighScoreList(),
          slot2: DataStore.getValue('slot_2'),
          gameManagerSaves: GameManager.saves,
        });
      }})()`,
      ctx
    )
  );
}

function snapshotFeatureRegistry(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        var hookCalls = [];
        FeatureRegistry.register(null);
        FeatureRegistry.register({
          id: 'visible',
          onRegister: function () {
            hookCalls.push('visible');
          },
          research: {
            id: 'visibleResearch',
            canSee: function () {
              return true;
            },
          },
        });
        FeatureRegistry.register({
          id: 'visible',
          onRegister: function () {
            hookCalls.push('duplicate');
          },
        });
        FeatureRegistry.register({
          id: 'hidden',
          onRegister: function () {
            hookCalls.push('hidden');
          },
          research: {
            id: 'hiddenResearch',
            canSee: function () {
              return false;
            },
          },
        });
        var copy = FeatureRegistry.getAll();
        copy.push({ id: 'mutated-copy' });
        FeatureRegistry.applyResearch({});

        return JSON.stringify({
          allIds: FeatureRegistry.getAll().map(function (entry) {
            return entry.id;
          }),
          hookCalls: hookCalls,
          researchKeys: Object.keys(Research).sort(),
          errors: Logger.errors,
          infos: Logger.infos,
          copyIsolated: !FeatureRegistry.getAll().some(function (entry) {
            return entry.id === 'mutated-copy';
          }),
        });
      }})()`,
      ctx
    )
  );
}

function createDataStoreGlobals() {
  const storage = {};
  return {
    window: {
      localStorage: {
        setItem(key, value) {
          storage[key] = String(value);
        },
        getItem(key) {
          return Object.prototype.hasOwnProperty.call(storage, key) ? storage[key] : null;
        },
      },
    },
    PlatformShim: {
      ISWIN8: false,
    },
    GameManager: {
      saves: [],
      save(slot, data) {
        this.saves.push({ slot, data });
      },
    },
    Logger: {
      LogInfo() {},
      LogWarning() {},
      LogError() {},
    },
  };
}

function createFeatureRegistryLogger() {
  return {
    errors: [],
    infos: [],
    LogError(message) {
      this.errors.push(message);
    },
    LogInfo(message) {
      this.infos.push(message);
    },
  };
}

function extractStateSlice() {
  const source = readFileSync(join(repoRoot, 'src/_monolith/beautified.js'), 'utf8');
  const start = source.indexOf('State = { GameStarting:');
  const end = findLineEndingAgnostic(source, ';\n(function()', start);
  if (start < 0 || end < 0) throw new Error('Cannot find State slice in monolith');
  return source.slice(start, end + 1);
}

function findLineEndingAgnostic(source, marker, fromIndex = 0) {
  return source.indexOf(marker, fromIndex) >= 0
    ? source.indexOf(marker, fromIndex)
    : source.indexOf(marker.replace(/\n/g, '\r\n'), fromIndex);
}
