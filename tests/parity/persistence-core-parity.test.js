import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { createGameSandbox, loadMonolithRuntime, loadRefactorRuntime, repoRoot } from '../helpers/game-runtime.js';

describe('Layer 2 P2 parity: savegame migration and conversion', () => {
  const runtimes = getPersistenceRuntimes();

  it.each(runtimes)('$name migrates v5 desktop saves to v8', ({ ctx }) => {
    const save = withArrayHelpers(createV5Save());
    const migrated = ctx.SavegameMigrator.migrate(save);

    expect(snapshotMigratedSave(migrated)).toEqual({
      version: 8,
      gameLogPlatforms: [['XboxOne']],
      trashedGamePlatforms: [['PC']],
      currentGamePlatforms: [['XboxSeriesX']],
      availablePlatforms: ['XboxOne'],
      licencedPlatforms: ['XboxOne', 'custom'],
      researchCompleted: ['Mouse', 'Controller', 'Game Tutorials', 'BetterUI', 'Mono sound'],
      researchPoints: 15,
      topics: ['Business'],
      publisherTopics: ['Business'],
      publisherPlatforms: ['XboxOne'],
      notificationHeaders: ['Updated Version'],
      customWeightings: {
        genre: [1, 0.9, 0.8, 0.7, 0.6, 1],
        audience: [1, 0.9, 0.8],
        hasGhg7: false,
        hasGhg8: false,
      },
      upgradePath: [
        [5, 6],
        [6, 7],
        [7, 8],
      ],
    });
  });

  it.each(runtimes)('$name roundtrips desktop and mobile save structures', ({ ctx }) => {
    const mobile = ctx.SavegameConverter.toMobileFormat(withArrayHelpers(createDesktopSave()));
    const mobileSnapshot = snapshotMobileSave(mobile);
    const desktop = ctx.SavegameConverter.fromMobileFormat(mobile);

    expect(mobileSnapshot).toEqual({
      enginePartsIds: ['Text Based', 'Basic Sound'],
      currentGamePlatforms: ['PC', 'C64'],
      notificationButtonText: ['OK'],
      sideNotifications: { spawned: 2, delayed: 0 },
      customIcon: 'custom2v3.png',
      projectContractKeys: ['contractspublisher', 'contractssmall'],
      findStaffTest: 'tech',
      platformDate: { year: '1', month: '1', week: '1' },
      platformWeightings: { weights: [0.9, 1], isInit: [true, true] },
    });
    expect(snapshotDesktopSave(desktop)).toEqual({
      engineParts: ['Text Based', 'Basic Sound'],
      currentGamePlatforms: ['PC', 'C64'],
      notificationButtonText: 'OK',
      sidebarNotificationCount: 1,
      activeNotificationHeaders: ['Mandatory'],
      customIcon: 'images/platforms/superb/CustomPlatform2V3.png',
      contractKeys: ['contractspublisher', 'contractssmall'],
      findStaffTests: ['tech'],
      staff: [{ sex: 'female', state: 'Training' }],
      state: 'CreateGame',
      platformDate: '1/1/1',
      platformWeightings: [0.9, 1],
    });
  });
});

describe('Layer 2 P2 parity: core small modules', () => {
  it('keeps Localization lookup and HTML processing in sync', () => {
    const runtimes = getRuntimePairManual({
      refactorPaths: ['src/core/localization.js'],
      monolithModules: ['Localization'],
      extraGlobals: createLocalizationGlobals(),
    });
    const snapshots = runtimes.map(({ ctx }) => {
      ctx.Localization.invalidateLanguage('vi');
      const htmlElement = createHtmlElement('ll:{Action},lc:{genre} / ll:{Plain}');
      ctx.Localization.processHtml(htmlElement);
      return {
        exact: ctx.Localization.localize('Action', 'genre'),
        fallbackNoComment: ctx.Localization.localize('Plain', 'missing'),
        prefixFallback: ctx.Localization.localize('Prefix'),
        english: (ctx.Localization.invalidateLanguage('en'), ctx.Localization.localize('Action', 'genre')),
        rtl: ctx.Localization.isRTLLanguage('arsa'),
        html: htmlElement._html,
      };
    });

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toEqual({
      exact: 'Hanh dong',
      fallbackNoComment: 'Don gian',
      prefixFallback: 'Tien to',
      english: 'Action',
      rtl: true,
      html: 'Hanh dong / Don gian',
    });
  });

  it('keeps LanguageMgr Steam language mapping in sync', () => {
    const runtimes = getRuntimePairManual({
      refactorPaths: ['src/core/language-manager.js'],
      monolithModules: ['LanguageMgr'],
      extraGlobals: createLanguageGlobals(),
    });

    const snapshots = runtimes.map(({ ctx }) => ({
      gameLanguage: ctx.LanguageMgr.gameLanguage,
      steamLanguage: ctx.LanguageMgr.steamGameLanguage,
      storedSteamLanguage: ctx.LanguageMgr.storedSteamGameLanguage,
      preferredLanguage: ctx.GameManager.preferredLanguage,
      storedValue: ctx.DataStore.values.steamlanguage,
      localizationCalls: ctx.Localization.calls,
      russianMap: ctx.LanguageMgr.map.russian,
    }));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      gameLanguage: 'ptbr',
      steamLanguage: 'brazilian',
      storedSteamLanguage: 'brazilian',
      preferredLanguage: 'ptbr',
      storedValue: 'brazilian',
      russianMap: 'ru',
    });
  });

  it('keeps SettingsGameplay defaults and toggles in sync', () => {
    const runtimes = getSettingsGameplayRuntimes();
    const snapshots = runtimes.map(({ ctx }) => ({
      tutorialMode: ctx.SettingsGameplay.tutorialMode,
      animationMode: ctx.SettingsGameplay.animationMode,
      always: ctx.SettingsGameplay.alwaysShowTutorials(),
      off: ctx.SettingsGameplay.isTutorialOff(),
      textCache: ctx.SettingsGameplay.isTextCacheEnabled(),
      frameSkip: ctx.SettingsGameplay.isFrameSkipEnabled(),
    }));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toEqual({
      tutorialMode: 'always',
      animationMode: 'performance',
      always: true,
      off: false,
      textCache: true,
      frameSkip: true,
    });
  });

  it('keeps UpdateChecker and analytics no-op behavior in sync under stubs', () => {
    const runtimes = getRuntimePairManual({
      refactorPaths: ['src/core/analytics.js', 'src/core/update-checker.js'],
      monolithModules: ['ghg4', 'UpdateChecker'],
      extraGlobals: createUpdateAnalyticsGlobals(),
    });

    const snapshots = runtimes.map(({ ctx }) => ({
      version: ctx.UpdateChecker.VERSION,
      releaseUrl: ctx.__getCalls[0],
      openedUrls: ctx.__openedUrls,
      analyticsEnabled: ctx.ANALYTICS_ENABLED,
      ghg5: ctx.ghg4.ghg5('event', { ok: true }),
    }));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      version: '1.7.9',
      releaseUrl: 'http://www.greenheartgames.com/utils/releases/gdt/win',
      openedUrls: ['http://download.example/gdt', 'http://download.example/gdt'],
      analyticsEnabled: false,
    });
  });
});

function getPersistenceRuntimes() {
  return getRuntimePairManual({
    refactorPaths: ['src/persistence/savegame-migrator.js', 'src/persistence/savegame-converter.js'],
    monolithModules: ['SavegameMigrator', 'SavegameConverter'],
    extraGlobals: createPersistenceGlobals(),
  });
}

function getRuntimePairManual({ refactorPaths, monolithModules, extraGlobals }) {
  return [
    { name: 'refactor', ctx: loadRefactorRuntime(refactorPaths, extraGlobals) },
    { name: 'monolith', ctx: loadMonolithRuntime(monolithModules, extraGlobals) },
  ];
}

function getSettingsGameplayRuntimes() {
  const globals = {
    DataStore: { settings: { tutorialMode: 'always', animationMode: 'performance' }, saveSettings() {} },
    GameFlags: { ghg6: false, TEXT_CACHING: false, SKIP_FRAME: false },
  };
  const refactor = loadRefactorRuntime(['src/core/settings-gameplay.js'], globals);
  const monolith = createGameSandbox(globals);
  const source = readFileSync(join(repoRoot, 'src/_monolith/beautified.js'), 'utf8');
  const start = source.indexOf('SettingsGameplay = {};');
  const end = source.indexOf('\nvar UI = {};', start);
  vm.runInContext(source.slice(start, end), monolith);
  return [
    { name: 'refactor', ctx: refactor },
    { name: 'monolith', ctx: monolith },
  ];
}

function createPersistenceGlobals() {
  return {
    GameManager: {
      VERSION: 8,
      getGUID() {
        return 'guid';
      },
    },
    GameFlags: { ghg6: false },
    PlatformShim: {
      ISWIN8: false,
      getUserName() {
        return 'Player';
      },
      getVersion() {
        return '1.7.9';
      },
    },
    UI: {
      sideBarNotificationLifeTimeInSeconds: 10,
      createDefaultUISettings() {
        return { speed: 1 };
      },
    },
    Company: function Company(name) {
      this.name = name;
      this.gameLog = [];
      this.trashedGames = [];
      this.staff = [{}];
      this.activeNotifications = [];
      this.notifications = [];
      this.cashLog = [];
      this.flags = {};
      this.topics = [];
      this.researchCompleted = [];
      this.researchPoints = 0;
      this.licencedPlatforms = [];
      this.availablePlatforms = [];
    },
    Research: {
      GameTutorials: { id: 'Game Tutorials' },
      BetterUI: { id: 'BetterUI' },
      mono: { id: 'Mono sound' },
      getEngineCost(feature) {
        return feature.engineCost || 0;
      },
    },
    General: {
      getFeature(id) {
        return { id, engineCost: 1000 };
      },
    },
    $: {
      extend(...args) {
        const deep = args[0] === true;
        const target = deep ? args[1] : args[0];
        const sources = deep ? args.slice(2) : args.slice(1);
        for (const source of sources) deepMerge(target, source);
        return target;
      },
    },
  };
}

function createLocalizationGlobals() {
  return {
    Languages: {
      vi: {
        values: [
          { value: 'Action', comment: 'genre', translation: 'Hanh dong' },
          { value: 'Plain', translation: 'Don gian' },
          { value: 'Prefix', comment: 'specific', translation: 'Tien to' },
        ],
      },
    },
    PlatformShim: {
      toStaticHtml(value) {
        return value;
      },
      execUnsafeLocalFunction(fn) {
        fn();
      },
    },
    GameManager: {
      getPreferredLanguage() {
        return 'en';
      },
    },
    requireLoad() {},
    document: {
      createElement() {
        return { setAttribute() {} };
      },
      getElementsByTagName() {
        return [{ appendChild() {} }];
      },
    },
    ghg4: { ghg5() {} },
    $(element) {
      return element;
    },
  };
}

function createLanguageGlobals() {
  return {
    GameFlags: { IS_STEAM: true },
    GameManager: {
      preferredLanguage: 'en',
      getPreferredLanguage() {
        return this.preferredLanguage;
      },
      setPreferredLanguage(language) {
        this.preferredLanguage = language;
      },
    },
    DataStore: {
      values: { steamlanguage: 'english' },
      getValue(key) {
        return this.values[key];
      },
      setValue(key, value) {
        this.values[key] = value;
      },
    },
    Steam: {
      isAvailable() {
        return true;
      },
      getCurrentGameLanguage() {
        return 'brazilian';
      },
    },
    Localization: {
      calls: [],
      setLanguage(language) {
        this.calls.push(language);
      },
    },
  };
}

function createUpdateAnalyticsGlobals() {
  const globals = {
    GameFlags: { IS_STEAM: false, ghg7: false, G782: false },
    PlatformShim: {
      ISWIN8: false,
      openUrlExternal(url) {
        globals.__openedUrls.push(url);
      },
      alert(message) {
        globals.__alerts.push(message);
      },
    },
    GameManager: { ghg3() {} },
    navigator: { platform: 'Win32', cpuClass: 'x64', userLanguage: 'en' },
    document: {
      addEventListener() {},
    },
    LocalyticsSession() {
      return { open() {}, upload() {}, close() {}, tagEvent() {} };
    },
    require() {
      return { App: { clearCache() {} } };
    },
    Sound: { click() {} },
    __getCalls: [],
    __openedUrls: [],
    __alerts: [],
  };
  globals.$ = function jquery() {
    return {
      find() {
        return this;
      },
      clickExclOnce(handler) {
        handler();
        return this;
      },
      dialog() {
        return this;
      },
      gdDialog() {
        return this;
      },
      on() {
        return this;
      },
    };
  };
  globals.$.get = function get(url, callback) {
    globals.__getCalls.push(url);
    callback('1.7.9;http://download.example/gdt');
  };
  return globals;
}

function createV5Save() {
  return {
    version: 5,
    flags: {},
    company: {
      name: 'Studio',
      currentWeek: 100,
      cash: 0,
      cashLog: [],
      staff: [{ id: 0 }],
      activeNotifications: [],
      notifications: [],
      scheduledStoriesShown: ['XboxSeriesX'],
      flags: {
        contractspublisher: {
          topics: ['Startups'],
          researchedTopics: ['Startups'],
          platforms: ['XboxSeriesX'],
        },
      },
      gameLog: [{ topic: 'Startups', platform: 'XboxSeriesX', missionLog: [] }],
      trashedGames: [{ topic: 'Other', platform: 'PC', missionLog: [] }],
      currentGame: { topic: 'Startups', platform: 'XboxSeriesX' },
      licencedPlatforms: [
        { id: 'XboxSeriesX' },
        { id: 'custom', isCustom: true, ghg7: [1, 0.9, 0.8, 0.7, 0.6, 1], ghg8: [1, 0.9, 0.8] },
      ],
      availablePlatforms: [{ id: 'XboxSeriesX' }],
      topics: [{ id: 'Startups' }, { id: 'Business' }],
      researchCompleted: ['Mouse', 'Controller'],
      researchPoints: 5,
    },
  };
}

function createDesktopSave() {
  return {
    version: 8,
    state: 2,
    gameTime: 12345,
    uiSettings: { findStaffData: { tests: ['tech'] } },
    currentHwProject: {
      Id: 'custom console',
      iconUri: '012345678901234567890123456789012345672930',
    },
    company: {
      engines: [{ parts: [{ id: 'Text Based' }, { id: 'Basic Sound' }] }],
      engineParts: [{ id: 'Text Based' }, { id: 'Basic Sound' }],
      currentGame: { platforms: [{ id: 'PC' }, { id: 'C64' }] },
      gameLog: [{ platforms: [{ id: 'PC' }] }],
      trashedGames: [{ platforms: [{ id: 'C64' }] }],
      knowledge: {
        platformKnowledge: [{ id: 'PC', genreWeightings: [0.9, 1], audienceWeightings: [1, 0.9] }],
      },
      notifications: [{ buttonText: 'OK' }],
      activeNotifications: [],
      sidebarNotifications: [{ dismissTime: 20000 }, { dismissTime: 21000, isMandatory: true, header: 'Mandatory' }],
      licencedPlatforms: [
        {
          id: 'custom',
          isCustom: true,
          iconUri: '012345678901234567890123456789012345672930',
          published: '1/1/1',
          platformRetireDate: '2/2/2',
          marketKeyPoints: [{ date: '1/2/3', amount: 1 }],
          genreWeightings: [0.9, 1],
          audienceWeightings: [1, 0.9],
        },
      ],
      availablePlatforms: [{ id: 'PC', published: '1/1/1', genreWeightings: [0.9, 1] }],
      flags: {
        contractspublisher: { seed: 1 },
        contractssmall: { seed: 2 },
      },
      staff: [{ sex: 1, state: 5 }],
    },
  };
}

function snapshotMigratedSave(save) {
  const custom = save.company.licencedPlatforms.find((platform) => platform.id === 'custom');
  return {
    version: save.version,
    gameLogPlatforms: save.company.gameLog.map((game) => game.platforms.map((platform) => platform.id)),
    trashedGamePlatforms: save.company.trashedGames.map((game) => game.platforms.map((platform) => platform.id)),
    currentGamePlatforms: [save.company.currentGame.platforms.map((platform) => platform.id)],
    availablePlatforms: save.company.availablePlatforms.map((platform) => platform.id),
    licencedPlatforms: save.company.licencedPlatforms.map((platform) => platform.id),
    researchCompleted: save.company.researchCompleted,
    researchPoints: save.company.researchPoints,
    topics: save.company.topics.map((topic) => topic.id),
    publisherTopics: save.company.flags.contractspublisher.topics,
    publisherPlatforms: save.company.flags.contractspublisher.platforms,
    notificationHeaders: save.company.activeNotifications.map((notification) => notification.header),
    customWeightings: {
      genre: custom.genreWeightings,
      audience: custom.audienceWeightings,
      hasGhg7: Object.prototype.hasOwnProperty.call(custom, 'ghg7'),
      hasGhg8: Object.prototype.hasOwnProperty.call(custom, 'ghg8'),
    },
    upgradePath: save.upgradeHistory.map((entry) => [entry.from, entry.to]),
  };
}

function snapshotMobileSave(save) {
  return {
    enginePartsIds: save.company.engineParts,
    currentGamePlatforms: save.company.currentGame.platforms,
    notificationButtonText: save.company.notifications[0].buttonText,
    sideNotifications: {
      spawned: save.company.sideNotifications.spawnedNotifications.length,
      delayed: save.company.sideNotifications.delayedNotifications.length,
    },
    customIcon: save.company.licencedPlatforms[0].iconUri,
    projectContractKeys: Object.keys(save.company.flags.projectContractSettings).sort(),
    findStaffTest: save.uiSettings.findStaffData.tests,
    platformDate: save.company.availablePlatforms[0].published,
    platformWeightings: save.company.availablePlatforms[0].genreWeightings,
  };
}

function snapshotDesktopSave(save) {
  return {
    engineParts: save.company.engineParts.map((part) => part.id),
    currentGamePlatforms: save.company.currentGame.platforms.map((platform) => platform.id),
    notificationButtonText: save.company.notifications[0].buttonText,
    sidebarNotificationCount: save.company.sidebarNotifications.length,
    activeNotificationHeaders: save.company.activeNotifications.map((notification) => notification.header),
    customIcon: save.company.licencedPlatforms[0].iconUri,
    contractKeys: Object.keys(save.company.flags).filter((key) => key.startsWith('contracts')).sort(),
    findStaffTests: save.uiSettings.findStaffData.tests,
    staff: save.company.staff.map((member) => ({ sex: member.sex, state: member.state })),
    state: save.state,
    platformDate: save.company.availablePlatforms[0].published,
    platformWeightings: save.company.availablePlatforms[0].genreWeightings,
  };
}

function createHtmlElement(html) {
  return {
    _html: html,
    html(value) {
      if (value === undefined) return this._html;
      this._html = value;
      return this;
    },
  };
}

function deepMerge(target, source) {
  for (const [key, value] of Object.entries(source || {})) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      if (!target[key] || typeof target[key] !== 'object' || Array.isArray(target[key])) target[key] = {};
      deepMerge(target[key], value);
    } else {
      target[key] = value;
    }
  }
}

function withArrayHelpers(value) {
  if (Array.isArray(value)) {
    runtimeArray(value);
    for (const item of value) withArrayHelpers(item);
    return value;
  }
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) withArrayHelpers(item);
  }
  return value;
}

function runtimeArray(items = []) {
  if (items.first && items.count && items.insertAt && items.remove) return items;
  return Object.defineProperties(items, {
    first: {
      configurable: true,
      value(predicate) {
        if (!predicate) return this.length ? this[0] : null;
        for (let i = 0; i < this.length; i++) if (predicate(this[i])) return this[i];
        return null;
      },
    },
    last: {
      configurable: true,
      value(predicate) {
        if (!predicate) return this.length ? this[this.length - 1] : null;
        for (let i = this.length - 1; i >= 0; i--) if (predicate(this[i])) return this[i];
        return null;
      },
    },
    count: {
      configurable: true,
      value(predicate) {
        return predicate ? this.filter(predicate).length : this.length;
      },
    },
    insertAt: {
      configurable: true,
      value(index, item) {
        this.splice(index, 0, item);
      },
    },
    remove: {
      configurable: true,
      value(item) {
        const index = this.indexOf(item);
        if (index < 0) return this;
        this.splice(index, 1);
      },
    },
    sum: {
      configurable: true,
      value(selector) {
        let total = 0;
        for (let i = 0; i < this.length; i++) total += selector ? selector(this[i]) : this[i];
        return total;
      },
    },
  });
}
