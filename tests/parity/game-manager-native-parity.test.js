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

describe('Layer 2 P3 parity: GameManager safe helpers', () => {
  const runtimes = [
    {
      name: 'refactor',
      ctx: loadRefactorRuntime(['src/core/state-machine.js', 'src/core/game-manager.js'], createGameManagerGlobals()),
    },
    {
      name: 'monolith',
      ctx: loadMonolithRuntime(['GameManager'], createGameManagerGlobals()),
    },
  ];

  it('keeps pause, speed, progress, rank, budget, language, and save behavior in sync', () => {
    const snapshots = runtimes.map(({ ctx }) => snapshotGameManager(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0].speed).toMatchObject({
      slow: 0.5,
      fast: 2.5,
      superFastWithoutDebug: 2.5,
      superFastWithDebug: 10,
      modalQueuedSpeed: 0,
      oldTimeModifier: 0.5,
    });
    expect(snapshots[0].counts).toEqual({ devCount: 4, stages: [1, 2, 3, null] });
    expect(snapshots[0].uniqueRanks).toEqual([7, 101]);
    expect(snapshots[0].budgets).toEqual({ rnd: 2800000, hw: 2900000 });
    expect(snapshots[0].save.body.version).toBe(8);
    expect(snapshots[0].save.header).toMatchObject({
      name: 'Studio',
      cash: 123456,
      fans: 789,
      pirateMode: true,
    });
  });
});

describe('Layer 2 P3 parity: Steam wrapper', () => {
  it('keeps unavailable fallback behavior in sync', () => {
    const snapshots = getSteamRuntimes(createSteamUnavailableGlobals).map(({ ctx }) => snapshotSteamUnavailable(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toEqual({
      available: false,
      language: 'en',
      errors: ['no steam integration available', 'no steam integration available', 'no steam integration available'],
      api: null,
    });
  });

  it('keeps available API delegation and one-time init behavior in sync', () => {
    const snapshots = getSteamRuntimes(createSteamAvailableGlobals).map(({ ctx }) => snapshotSteamAvailable(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0].initCalls).toBe(1);
    expect(snapshots[0].calls).toEqual([
      ['require', './steamIntegration/greenworks-win'],
      ['initAPI'],
      ['saveTextToFile', 'slot.txt', 'body'],
      ['readTextFromFile', 'slot.txt'],
      ['activateAchievement', 'gold'],
      ['getCurrentGameLanguage'],
    ]);
    expect(snapshots[0].language).toBe('german');
  });
});

describe('Layer 2 P3 parity: WindowsIntegration native gate', () => {
  it('stays inert when WinRT is unavailable', () => {
    const snapshots = getWindowsIntegrationRuntimes().map(({ ctx }) =>
      vm.runInContext('JSON.stringify({ keys: Object.keys(WindowsIntegration), isWin8: PlatformShim.ISWIN8 })', ctx)
    ).map(JSON.parse);

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toEqual({ keys: [], isWin8: false });
  });
});

describe('Layer 2 P3 parity: Greenworks workshop wrapper', () => {
  it('stays absent when Steam is disabled', () => {
    const snapshots = getGreenworksRuntimes(createGreenworksDisabledGlobals).map(({ ctx }) =>
      vm.runInContext('JSON.stringify({ hasGreenworks: typeof Greenworks !== "undefined" })', ctx)
    ).map(JSON.parse);

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0].hasGreenworks).toBe(false);
  });

  it('keeps safe public helpers and fake API delegation in sync when Steam is enabled', () => {
    const snapshots = getGreenworksRuntimes(createGreenworksEnabledGlobals).map(({ ctx }) => snapshotGreenworks(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      available: true,
      filenames: ['123_mod.zip', '123_mod'],
      publishedItems: [{ fileName: '123_mod.zip', title: 'Mod' }],
      packageJson: { id: 'mod-id', name: 'Mod Name' },
      finished: true,
      skipped: true,
    });
  });
});

function snapshotGameManager(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${gameManagerPrelude()}
      (${function () {
        installGameManagerScenario();

        var manager = GameManager;
        manager.setGameSpeed('slow');
        var slow = manager._timeModifier;
        manager.setGameSpeed('fast');
        var fast = manager._timeModifier;
        manager.setGameSpeed('super-fast');
        var superFastWithoutDebug = manager._timeModifier;
        GameFlags.ghg6 = true;
        manager.setGameSpeed('super-fast');
        var superFastWithDebug = manager._timeModifier;
        manager.pause(true);
        UI.modalOpen = true;
        manager.setGameSpeed('slow');
        var modalQueuedSpeed = manager._timeModifier;
        var oldTimeModifier = manager._oldTimeModifier;
        UI.modalOpen = false;
        manager.resume(true);
        manager.pause(false);
        var pausedByPlayer = {
          playerPause: manager.playerPause,
          systemPause: manager.systemPause,
          timeModifier: manager._timeModifier,
          isGamePaused: manager.isGamePaused(),
        };
        manager.resume(false);

        var counts = {
          devCount: manager.getDevFeatureLogCount(),
          stages: [
            stageForCount(0),
            stageForCount(3),
            stageForCount(6),
            stageForCount(9),
          ],
        };

        var progress = manager.getCurrentGameProgress();
        var hype = manager.updateCurrentHypePoints();
        var staffCount = manager.staffCountWorkingOnFeature({ id: 'Engine' });
        var animationSwitch = [
          manager.IsAnimationSwitchAllowed({}),
          (manager.currentEngineDev = { progress: 0.9 }, manager.IsAnimationSwitchAllowed({ currentResearch: { progress: 0.9 } })),
        ];
        manager.currentEngineDev = null;

        var uniqueRanks = [
          manager.getUniqueSalesRank(5, { id: 'target' }),
          manager.getUniqueSalesRank(101, { id: 'target' }),
        ];
        var budgets = {
          rnd: manager.getMaxRndBudget(),
          hw: manager.getMaxHwBudget(),
        };

        var languages = {
          preferredDefault: manager.getPreferredLanguage(),
          storedAfterDefault: DataStore.values.language,
        };
        manager.setPreferredLanguage('de');
        languages.preferredAfterSet = manager.getPreferredLanguage();
        DataStore.values.hintsEnabled = 'true';
        var hints = manager.areHintsEnabled();

        ModSupport.currentMods = [{ id: 'mod' }];
        var modsEnabled = manager.areModsEnabled();
        ModSupport.currentMods = [];
        var modsDisabled = manager.areModsEnabled();

        var saves = manager.getSaveGames();
        var continueGame = manager.getGameToContinue();
        manager.currentFeature = { id: 'Polish', progress: 0.5 };
        manager.plannedFeatures = [{ id: 'Next', type: 'feature' }];
        var saveCompleted = false;
        manager.save('slotA', function () { saveCompleted = true; });
        var saveBody = JSON.parse(DataStore.savedSlots.slotA);
        var saveHeader = JSON.parse(DataStore.values.slotA);
        saveHeader.date = Boolean(saveHeader.date);

        GameFlags.G782 = true;
        manager.company.getCurrentDate = function () { return { year: 11 }; };
        var autosaveSkipped = false;
        manager.autoSave(function () { autosaveSkipped = true; });

        return JSON.stringify({
          speed: {
            slow: slow,
            fast: fast,
            superFastWithoutDebug: superFastWithoutDebug,
            superFastWithDebug: superFastWithDebug,
            modalQueuedSpeed: modalQueuedSpeed,
            oldTimeModifier: oldTimeModifier,
            pausedByPlayer: pausedByPlayer,
          },
          counts: counts,
          progress: progress,
          hype: hype,
          statusBar: VisualsManager.gameStatusBar.calls,
          staffCount: staffCount,
          animationSwitch: animationSwitch,
          uniqueRanks: uniqueRanks,
          budgets: budgets,
          languages: languages,
          hints: hints,
          mods: { enabled: modsEnabled, disabled: modsDisabled },
          saves: saves,
          continueSlot: continueGame && continueGame.slot,
          save: {
            completed: saveCompleted,
            body: {
              version: saveBody.version,
              slot: saveBody.slot,
              state: saveBody.state,
              currentFeature: saveBody.currentFeature,
              plannedFeatures: saveBody.plannedFeatures,
              missionXP: saveBody.missionXP,
              featureXP: saveBody.featureXP,
              company: saveBody.company,
            },
            header: saveHeader,
            events: GDT.events,
            knowledgeSaved: Knowledge.saved,
            committed: DataStore.committed,
          },
          autosaveSkipped: autosaveSkipped,
        });
      }})()`,
      ctx
    )
  );
}

function snapshotSteamUnavailable(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        var errors = [];
        var available = Steam.isAvailable(function (error) { errors.push(error); });
        Steam.saveTextToFile('slot.txt', 'body', function () {}, function (error) { errors.push(error); });
        Steam.readTextFromFile('slot.txt', function () {}, function () {}, function (error) { errors.push(error); });
        return JSON.stringify({
          available: available,
          language: Steam.getCurrentGameLanguage(),
          errors: errors,
          api: Steam.api,
        });
      }})()`,
      ctx
    )
  );
}

function snapshotSteamAvailable(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        Steam.isAvailable();
        Steam.isAvailable();
        Steam.saveTextToFile('slot.txt', 'body', function () {}, function () {});
        Steam.readTextFromFile('slot.txt', function () {}, function () {}, function () {});
        Steam.activateAchievement('gold', function () {});
        var language = Steam.getCurrentGameLanguage();
        return JSON.stringify({
          language: language,
          initCalls: fakeSteamApi.initCalls,
          calls: fakeSteamApi.calls,
          apiIsSet: Steam.api === fakeSteamApi,
        });
      }})()`,
      ctx
    )
  );
}

function snapshotGreenworks(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        var publishedItems = null;
        var unsubscribeResult = null;
        var filenames = [
          Greenworks.extractFilename('C:\\\\mods\\\\123_mod.zip', false),
          Greenworks.extractFilename('C:\\\\mods\\\\123_mod.zip', true),
        ];
        Greenworks.showOverlay();
        Greenworks.showOverlay('item-1');
        Greenworks.getPublishedItems(function (items) { publishedItems = items; });
        Greenworks.unsubscribe('item-2', function (result) { unsubscribeResult = result; }, function () {});
        var packageJson = Greenworks.readPackageJsonAsObject('C:/mods/123_mod');
        Greenworks.skipSync();
        return JSON.stringify({
          available: Greenworks.available,
          filenames: filenames,
          publishedItems: publishedItems,
          unsubscribeResult: unsubscribeResult,
          packageJson: packageJson,
          finished: Greenworks.finished,
          skipped: Greenworks.skipped,
          modSupportInit: ModSupport.initCount,
          steamCalls: Steam.api.calls,
          fsReads: fakeFs.reads,
        });
      }})()`,
      ctx
    )
  );
}

function getSteamRuntimes(createGlobals) {
  return [
    { name: 'refactor', ctx: loadRefactorRuntime(['src/platform/steam.js'], createGlobals()) },
    { name: 'monolith', ctx: loadMonolithRuntime(['Steam'], createGlobals()) },
  ];
}

function getWindowsIntegrationRuntimes() {
  return [
    { name: 'refactor', ctx: loadRefactorRuntime(['src/platform/windows-integration.js'], createWindowsIntegrationDisabledGlobals()) },
    { name: 'monolith', ctx: loadMonolithRuntime(['WindowsIntegration'], createWindowsIntegrationDisabledGlobals()) },
  ];
}

function getGreenworksRuntimes(createGlobals) {
  return [
    { name: 'refactor', ctx: loadRefactorRuntime(['src/platform/greenworks.js'], createGlobals()) },
    { name: 'monolith', ctx: loadMonolithGreenworksRuntime(createGlobals()) },
  ];
}

function loadMonolithGreenworksRuntime(extraGlobals) {
  const sandbox = createGameSandbox(extraGlobals);
  vm.runInContext(extractGreenworksSlice(), sandbox, {
    filename: 'src/_monolith/beautified.js#Greenworks',
  });
  return sandbox;
}

function extractGreenworksSlice() {
  const source = readFileSync(join(repoRoot, 'src/_monolith/beautified.js'), 'utf8');
  const greenworksVar = source.indexOf('var Greenworks = {}');
  const start = greenworksVar >= 0 ? source.lastIndexOf('if (GameFlags.IS_STEAM', greenworksVar) : -1;
  const end = source.length;
  if (start < 0 || end < 0) throw new Error('Cannot find Greenworks slice');
  return source.slice(start, end);
}

function createGameManagerGlobals() {
  return {
    window: {
      setTimeout() {},
      requestAnimationFrame: null,
    },
    document: {
      getElementById() {
        return null;
      },
    },
    requestAnimFrame() {},
    createjs: {
      Ticker: { setPaused() {} },
      Tween: { tick() {} },
    },
    GameFlags: {
      ghg6: false,
      ghg7: false,
      G782: false,
      SHOW_FPS: false,
      IS_STEAM: false,
      MAIN_MISSIONS_PER_GAME: 9,
    },
    PlatformShim: { ISWIN8: false },
    $: createJqueryStub(),
    jQuery: null,
    UI: {
      modalOpen: false,
      panelOpen: false,
      isTransitionVisible: false,
      _achievementsActiveTimeModifier: 1,
      isModalContentOpen() {
        return this.modalOpen;
      },
      isPanelOpen() {
        return this.panelOpen;
      },
      showLocalizationCredits() {},
    },
    CanvasManager: {
      backgroundCanvas: { height: 600 },
    },
    SettingsGameplay: {
      isFrameSkipEnabled() {
        return false;
      },
    },
    Logger: {
      LogInfo() {},
      LogWarning() {},
      LogError() {},
    },
    DataStore: createManagerDataStore(),
    GDT: {
      events: [],
      eventKeys: {
        saves: { saving: 'saving' },
        gameplay: {},
      },
      fire(target, eventKey) {
        this.events.push(eventKey);
      },
    },
    Missions: {
      BASE_DURATION: 1800,
      getAllMissions() {
        return [
          { id: 'Engine', experience: 10, percentage: 40 },
          { id: 'Gameplay', experience: 0, percentage: 30 },
        ];
      },
    },
    Research: {
      getAllItems() {
        return [
          { id: 'FeatureA', experience: 5 },
          { id: 'FeatureB', experience: 0 },
        ];
      },
    },
    FeatureSerializer: {
      save(item) {
        return { id: item.id, xp: item.experience };
      },
    },
    CompanyFeatureSerializer: {
      save(item) {
        return { id: item.id };
      },
    },
    Knowledge: {
      saved: 0,
      savePlayerKnowledge() {
        this.saved++;
      },
    },
    SaveGameData: {
      parseFromHeaderData(slot, raw) {
        const data = JSON.parse(raw);
        return { slot, name: data.name, saveTime: data.saveTime };
      },
    },
    General: {
      getGameSizeDurationFactor() {
        return 1;
      },
      getMultiPlatformDurationFactor() {
        return 1;
      },
    },
    VisualsManager: {
      gameStatusBar: {
        calls: [],
        updateProgress(value) {
          this.calls.push(['progress', value]);
        },
        updateHypePoints(value) {
          this.calls.push(['hype', value]);
        },
      },
    },
    Tutorial: {
      hypePoints() {},
    },
    ModSupport: {
      currentMods: [],
    },
    ghg4: {
      ghg5() {},
    },
  };
}

function gameManagerPrelude() {
  return `
    function installGameManagerScenario() {
      CharacterState = { Idle: 'Idle', Working: 'Working', Researching: 'Researching', CreateEngine: 'CreateEngine' };
      GameManager.MAX_RND_COST = 3000000;
      GameManager.RND_DECREASE_PER_SPECIALIST = 100000;
      GameManager.MAX_HW_COST = 3000000;
      GameManager.HW_DECREASE_PER_SPECIALIST = 100000;
      GameManager.gameTime = 5000;
      GameManager._timeModifier = 1;
      GameManager._oldTimeModifier = 1;
      GameManager.playerPause = false;
      GameManager.systemPause = false;
      GameManager.state = State.Idle;
      GameManager.flags = { gameLengthModifier: 1, pirateMode: true };
      GameManager.currentMission = { id: 'Mission' };
      GameManager.currentResearches = [{ id: 'Research', staffId: 2 }];
      GameManager.currentEngineDev = null;
      GameManager.currentHwProject = { id: 'Hw' };
      GameManager.currentRnDProject = { id: 'Rnd' };
      GameManager.currentContract = { id: 'Contract' };
      GameManager.uiSettings = { selectedChar: 1 };
      GameManager.spawnedPoints = 2;
      GameManager.plannedFeatures = [{ id: 'Planned', type: 'feature' }];
      GameManager.currentFeature = null;
      VisualsManager.gameStatusBar.calls = [];
      GDT.events = [];
      Knowledge.saved = 0;
      DataStore.reset();
      DataStore.values.auto = JSON.stringify({ name: 'Auto', saveTime: 10 });
      DataStore.values['1'] = JSON.stringify({ name: 'Slot1', saveTime: 30 });
      DataStore.values['3'] = JSON.stringify({ name: 'Slot3', saveTime: 20 });

      var currentGame = {
        title: 'Current',
        gameSize: 'small',
        hypePoints: 20,
        flags: { staffContribution: {} },
        featureLog: [
          { id: 'Preparation', missionType: 'preparation', duration: 1000, progress: 1 },
          { id: 'Engine', missionType: 'mission', duration: 1800, progress: 0.5 },
          { id: 'Gameplay', missionType: 'mission', duration: 1800, progress: 1 },
          { id: 'Feature', missionType: 'feature', duration: 500, progress: 1 },
          { id: 'BugFixing', missionType: 'BugFixing', duration: 900, progress: 0.25 },
        ],
        missionLog: [{ id: 'Preparation' }, { id: 'Engine' }],
      };
      var staff = [
        {
          id: 1,
          state: CharacterState.Working,
          flags: { designSpecialist: true },
          currentFeature: { id: 'Engine' },
          isWorking: function () { return this.state === CharacterState.Working; },
        },
        {
          id: 2,
          state: CharacterState.Working,
          flags: { designSpecialist: true, technologySpecialist: true },
          currentFeature: { id: 'Engine' },
          isWorking: function () { return this.state === CharacterState.Working; },
        },
        {
          id: 3,
          state: CharacterState.Idle,
          flags: { designSpecialist: true, technologySpecialist: true },
          currentFeature: { id: 'Story' },
          isWorking: function () { return this.state === CharacterState.Working; },
        },
      ];
      GameManager.company = {
        slot: 'slotA',
        name: 'Studio',
        cash: 123456,
        fans: 789,
        currentWeek: 42.5,
        currentGame: currentGame,
        staff: staff,
        gameLog: [
          { id: 'other-a', currentSalesCash: 0, totalSalesCash: 10, nextSalesRank: 5 },
          { id: 'other-b', currentSalesCash: 0, totalSalesCash: 10, nextSalesRank: 6 },
          { id: 'sold-out', currentSalesCash: 10, totalSalesCash: 10, nextSalesRank: 7 },
        ],
        flags: { pirateMode: true },
        mods: [{ id: 'mod-a' }],
        save: function () {
          return { name: this.name, currentGame: this.currentGame.title };
        },
        getCurrentDate: function () {
          return { year: 10 };
        },
      };
    }

    function stageForCount(count) {
      var original = GameManager.company.currentGame.featureLog;
      GameManager.company.currentGame.featureLog = [];
      for (var i = 0; i < count; i++) GameManager.company.currentGame.featureLog.push({ missionType: 'mission' });
      var stage = GameManager.getCurrentDevStage();
      GameManager.company.currentGame.featureLog = original;
      return stage === undefined ? null : stage;
    }
  `;
}

function createSteamUnavailableGlobals() {
  return {
    PlatformShim: { ISWIN8: false, alert() {} },
    GameFlags: { ghg6: false },
    Logger: { LogWarning() {} },
    require(path) {
      throw new Error('missing ' + path);
    },
  };
}

function createSteamAvailableGlobals() {
  const calls = [];
  const fakeSteamApi = {
    calls,
    initCalls: 0,
    initAPI() {
      this.initCalls++;
      this.calls.push(['initAPI']);
      return true;
    },
    saveTextToFile(fileName, content, onSuccess) {
      this.calls.push(['saveTextToFile', fileName, content]);
      onSuccess && onSuccess();
    },
    readTextFromFile(fileName, onSuccess) {
      this.calls.push(['readTextFromFile', fileName]);
      onSuccess && onSuccess('body');
    },
    activateAchievement(id, onSuccess) {
      this.calls.push(['activateAchievement', id]);
      onSuccess && onSuccess();
    },
    getCurrentGameLanguage() {
      this.calls.push(['getCurrentGameLanguage']);
      return 'german';
    },
  };
  return {
    fakeSteamApi,
    PlatformShim: { ISWIN8: false, alert() {} },
    GameFlags: { ghg6: false },
    Logger: { LogWarning() {} },
    require(path) {
      calls.push(['require', path]);
      return fakeSteamApi;
    },
  };
}

function createWindowsIntegrationDisabledGlobals() {
  return {
    PlatformShim: { ISWIN8: false },
    $: createJqueryStub(),
  };
}

function createGreenworksDisabledGlobals() {
  return {
    GameFlags: { IS_STEAM: false },
    Steam: null,
  };
}

function createGreenworksEnabledGlobals() {
  const fakeFs = createFakeFs();
  const fakePath = createFakePath();
  const steamApi = createFakeGreenworksApi();
  return {
    GameFlags: { IS_STEAM: true },
    Steam: {
      api: steamApi,
      isAvailable() {
        return true;
      },
    },
    fakeFs,
    process: { execPath: 'C:/GameDevTycoon/nw.exe' },
    require(moduleName) {
      if (moduleName === 'path') return fakePath;
      if (moduleName === 'fs') return fakeFs;
      throw new Error('unexpected require ' + moduleName);
    },
    mkdirP: {
      sync(path) {
        fakeFs.created.push(path);
      },
    },
    ModSupport: {
      initCount: 0,
      init() {
        this.initCount++;
      },
      disableMod() {},
    },
    DataStore: { commit() {} },
    CustomAlert: { warn() {} },
    $: createJqueryStub(),
    console,
  };
}

function createFakeGreenworksApi() {
  return {
    calls: [],
    Utils: {},
    initAPI() {
      this.calls.push(['initAPI']);
      return true;
    },
    ugcShowOverlay(id) {
      this.calls.push(['ugcShowOverlay', id || null]);
    },
    ugcGetUserItems(listType, matchingType, sortOrder, onSuccess) {
      this.calls.push(['ugcGetUserItems', listType, matchingType, sortOrder]);
      onSuccess({ items: [{ fileName: '123_mod.zip', title: 'Mod' }] });
    },
    ugcUnsubscribe(id, onSuccess) {
      this.calls.push(['ugcUnsubscribe', id]);
      onSuccess('unsubscribed:' + id);
    },
    getSteamId() {
      return { accountId: 123, isValid: true };
    },
  };
}

function createFakeFs() {
  return {
    reads: [],
    created: [],
    existsSync(path) {
      return String(path).endsWith('/package.json') || String(path).endsWith('\\package.json');
    },
    readFileSync(path, encoding) {
      this.reads.push([path, encoding]);
      return '\uFEFF{"id":"mod-id","name":"Mod Name"}';
    },
    readdirSync() {
      return [];
    },
    statSync() {
      return { isFile: () => false };
    },
    lstatSync() {
      return { isDirectory: () => false };
    },
    unlinkSync() {},
    unlink(path, callback) {
      callback && callback();
    },
    rmdirSync() {},
    rmdir(path, callback) {
      callback && callback();
    },
    writeFileSync() {},
    writeFile(path, data, callback) {
      callback && callback();
    },
  };
}

function createFakePath() {
  const normalize = (value) => String(value).replaceAll('\\', '/').replaceAll('//', '/');
  return {
    dirname(value) {
      const normalized = normalize(value);
      return normalized.slice(0, normalized.lastIndexOf('/'));
    },
    resolve(value) {
      return normalize(value);
    },
    join(...parts) {
      return normalize(parts.join('/'));
    },
  };
}

function createManagerDataStore() {
  return {
    values: {},
    savedSlots: {},
    committed: 0,
    reset() {
      this.values = {};
      this.savedSlots = {};
      this.committed = 0;
    },
    getValue(key) {
      return this.values[key];
    },
    setValue(key, value) {
      this.values[key] = value;
    },
    saveToSlotAsync(slot, data, onSuccess) {
      this.savedSlots[slot] = data;
      onSuccess && onSuccess();
    },
    commit() {
      this.committed++;
    },
  };
}

function createJqueryStub() {
  function jquery() {
    return jquery.api;
  }
  jquery.api = {
    length: 0,
    is() {
      return false;
    },
    find() {
      return this;
    },
    css() {
      return this;
    },
    show() {
      return this;
    },
    hide() {
      return this;
    },
    transit(options, duration, callback) {
      if (typeof duration === 'function') duration();
      if (callback) callback();
      return this;
    },
    remove() {
      return this;
    },
    removeClass() {
      return this;
    },
    addClass() {
      return this;
    },
    html() {
      return this;
    },
    ready(callback) {
      callback && callback();
      return this;
    },
  };
  jquery.extend = function (target, ...sources) {
    return Object.assign(target, ...sources);
  };
  return jquery;
}
