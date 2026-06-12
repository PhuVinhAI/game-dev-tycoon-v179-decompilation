import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import {
  createGameSandbox,
  loadMonolithRuntime,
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
  const runtimes = getDataStoreRuntimes();

  it('keeps local storage, settings, remote settings, scores, and slots in sync', () => {
    const snapshots = runtimes.map(({ ctx }) => snapshotDataStore(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      mismatchStrategy: {
        AskPlayer: 'AskPlayer',
        UseLocal: 'UseLocal',
        UseCloud: 'UseCloud',
      },
      events: ['save-ok', 'load:slot body', 'canvas-error'],
      highScores: [
        { name: 'Old', score: 20 },
        { name: 'Higher', score: 50 },
      ],
      gameManagerSaves: [{ slot: 'b', data: null }],
      remoteSettings: {
        id: 4,
        supporterPacksEnabled: true,
        ignoreHashMismatch: false,
        enableSteamKey: true,
      },
    });
  });
});

describe('Layer 2 P3 parity: SupportPacks', () => {
  const runtimes = getRuntimePairManual({
    refactorPaths: ['src/platform/support-packs.js'],
    monolithModules: ['SupportPacks'],
  });

  it('keeps pack caching, license lookup, purchase success, and failure dialog behavior in sync', () => {
    const snapshots = runtimes.map(({ ctx }) => snapshotSupportPacks(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      listings: ['Support Pack', 'Support Pack'],
      listingLoads: 1,
      hasBought: true,
      analytics: [['feature purchased', { id: 'supporter' }], ['feature purchase unsuccessful']],
      achievements: ['supporter2'],
      checks: 1,
      purchased: 1,
      dialogs: [
        {
          title: 'purchase not validated',
          shown: true,
        },
        {
          title: 'Store Error',
          shown: true,
        },
      ],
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

function getRuntimePairManual({ refactorPaths, monolithModules }) {
  return [
    { name: 'refactor', ctx: loadRefactorRuntime(refactorPaths) },
    { name: 'monolith', ctx: loadMonolithRuntime(monolithModules) },
  ];
}

function getDataStoreRuntimes() {
  return [
    {
      name: 'refactor',
      ctx: loadRefactorRuntime(['src/persistence/data-store.js'], createDataStoreGlobals()),
    },
    {
      name: 'monolith',
      ctx: loadMonolithRuntime(['DataStore'], createDataStoreGlobals()),
    },
  ];
}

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
        DataStore.setValue(
          'remote-settings',
          JSON.stringify({ id: 4, supporterPacksEnabled: true, ignoreHashMismatch: false })
        );
        DataStore.initRemoteSettings();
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
          mismatchStrategy: SaveMismatchStrategy,
          events: events,
          achievements: DataStore.getAchievements(),
          tutorialSettings: DataStore.getTutorialSettings(),
          messageSettings: DataStore.getMessageSettings(),
          settingsJson: DataStore.getValue('settings'),
          remoteSettings: DataStore.remoteSettings,
          highScores: DataStore.getHighScoreList(),
          slot2: DataStore.getValue('slot_2'),
          gameManagerSaves: GameManager.saves,
        });
      }})()`,
      ctx
    )
  );
}

function snapshotSupportPacks(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        var listingLoads = 0;
        var dialogs = [];
        var analytics = [];
        var purchased = 0;
        var productLicenses = {
          values: { supporter: true, unvalidated: false },
          lookup: function (productId) {
            return this.values[productId] || false;
          },
        };
        var store = {
          licenseInformation: { productLicenses: productLicenses },
          loadListingInformationAsync: function () {
            return {
              done: function (success) {
                listingLoads++;
                success({ name: 'Support Pack', productListings: { supporter: { formattedPrice: '$1' } } });
              },
            };
          },
          requestProductPurchaseAsync: function (productId) {
            return {
              done: function (success, error) {
                if (productId === 'store-error') error({ number: 5 });
                else success({ transactionId: 'tx-' + productId });
              },
            };
          },
        };
        GameManager = {
          ghg3: function () {
            return store;
          },
          checks: 0,
          checkAchievements: function () {
            this.checks++;
          },
        };
        ghg4 = {
          ghg5: function (eventName, data) {
            analytics.push(data ? [eventName, data] : [eventName]);
          },
        };
        Achievements = {
          supporter2: { id: 'supporter2' },
          activated: [],
          activate: function (achievement) {
            this.activated.push(achievement.id);
          },
        };
        Windows = {
          UI: {
            Popups: {
              MessageDialog: function (message, title) {
                return {
                  message: message,
                  title: title,
                  showAsync: function () {
                    dialogs.push({ title: this.title, message: this.message, shown: true });
                  },
                };
              },
            },
          },
        };

        var listings = [];
        SupportPacks.getPacks(function (listing) {
          listings.push(listing.name);
        });
        SupportPacks.getPacks(function (listing) {
          listings.push(listing.name);
        });
        var hasBought = SupportPacks.hasBought('supporter');
        SupportPacks.buy('supporter', function () {
          purchased++;
        });
        SupportPacks.buy('unvalidated');
        SupportPacks.buy('store-error');

        return JSON.stringify({
          listings: listings,
          listingLoads: listingLoads,
          hasBought: hasBought,
          analytics: analytics,
          achievements: Achievements.activated,
          checks: GameManager.checks,
          purchased: purchased,
          dialogs: dialogs,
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
    Steam: {
      isAvailable() {
        return false;
      },
    },
    PlatformShim: {
      ISWIN8: false,
      xhr() {},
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
  const end = source.indexOf(';\n(function()', start);
  if (start < 0 || end < 0) throw new Error('Cannot find State slice in monolith');
  return source.slice(start, end + 1);
}
