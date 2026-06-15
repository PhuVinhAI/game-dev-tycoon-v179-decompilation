import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

function loadReleasePlanningRuntime() {
  return loadRefactorRuntime(['src/domain/content/release-planning.js']);
}

function loadGameManagerRuntime(extraGlobals) {
  return loadRefactorRuntime([
    'src/core/state-machine.js',
    'src/core/game-manager.js'
  ], extraGlobals);
}

function gameManagerGlobals() {
  return {
    window: {
      setTimeout() {},
      requestAnimationFrame: null,
      webkitRequestAnimationFrame: null,
      mozRequestAnimationFrame: null,
      oRequestAnimationFrame: null,
      msRequestAnimationFrame: null
    },
    createjs: { Ticker: { setPaused() {} }, Tween: { tick() {} } },
    SettingsGameplay: { isFrameSkipEnabled: () => false },
    Notification: function(header, text, buttonText, weeksUntilFired) {
      this.header = header;
      this.text = text;
      this.buttonText = buttonText;
      this.weeksUntilFired = weeksUntilFired;
    },
    UI: {},
    TechTycoon: { eventKeys: { saves: {}, gameplay: {} }, fire() {} },
    GameDev: {},
    Missions: { getAllMissions: () => [] },
    Research: { getAllItems: () => [] },
    SavegameMigrator: { migrate: (data) => data },
    Company: { load: (data) => data },
    ResourceKeys: { getLevelResources: () => [] },
    FlippingCounter: { init() {} },
    VisualsManager: { reset() {}, gameStatusBar: { startDevelopment() {}, updateStatusMessage() {} } },
    SplashScreen: { removeSplashScreen: () => false },
    Sound: { playBackgroundMusic() {} },
    DataStore: {},
    CharacterState: { Researching: 'Researching' },
    Logger: { LogError() {} },
    CanvasManager: {}
  };
}

function fakeGame(platformIds) {
  return {
    platforms: (platformIds || []).map(function(id) { return { id: id, name: id } }),
    hypePoints: 0,
    configuredWeek: 0
  };
}

function fakeCompany(currentWeek, gameLog) {
  return {
    currentWeek: currentWeek || 0,
    gameLog: gameLog || []
  };
}

describe('ReleasePlanning MVP', () => {
  it('storefront dataset chỉ hiện theo đúng platform', () => {
    const ctx = loadReleasePlanningRuntime();

    const pc = ctx.ReleasePlanning.getStorefrontsForPlatform({ id: 'PC', name: 'PC' });
    expect(pc.map((s) => s.id)).toEqual(['steam', 'epic', 'gog', 'microsoft', 'itchio']);

    const ios = ctx.ReleasePlanning.getStorefrontsForPlatform({ id: 'iOS', name: 'iOS' });
    expect(ios.map((s) => s.id)).toEqual(['appstore']);

    const android = ctx.ReleasePlanning.getStorefrontsForPlatform({ id: 'Android', name: 'Android' });
    expect(android.map((s) => s.id)).toEqual(['googleplay', 'amazon', 'samsung', 'huawei', 'taptap']);

    const switchStore = ctx.ReleasePlanning.getStorefrontsForPlatform({ id: 'Switch', name: 'Switch' });
    expect(switchStore.map((s) => s.id)).toEqual(['nintendoeshop']);

    const ps5 = ctx.ReleasePlanning.getStorefrontsForPlatform({ id: 'PS5', name: 'PlayStation 5' });
    expect(ps5.map((s) => s.id)).toEqual(['playstationstore']);

    const xbox = ctx.ReleasePlanning.getStorefrontsForPlatform({ id: 'XboxSeriesX', name: 'Xbox Series X' });
    expect(xbox.map((s) => s.id)).toEqual(['xboxstore']);

    const vr = ctx.ReleasePlanning.getStorefrontsForPlatform({ id: 'VR', name: 'VR' });
    expect(vr.map((s) => s.id)).toEqual(['steamvr', 'metahorizon', 'playstationstore']);

    const steamDeck = ctx.ReleasePlanning.getStorefrontsForPlatform({ id: 'SteamDeck', name: 'Steam Deck' });
    expect(steamDeck.map((s) => s.id)).toEqual(['steam', 'epic', 'gog', 'microsoft', 'itchio']);

    const snes = ctx.ReleasePlanning.getStorefrontsForPlatform({ id: 'SNES', name: 'SNES' });
    expect(snes.map((s) => s.id)).toEqual(['nintendoeshop']);
  });

  it('region dataset có đầy đủ preset vùng và coverage đúng', () => {
    const ctx = loadReleasePlanningRuntime();
    const byId = {};
    for (const region of ctx.ReleasePlanning.regions) byId[region.id] = region;

    expect(byId['northAmerica'].coverage).toBe(0.28);
    expect(byId['europe'].coverage).toBe(0.3);
    expect(byId['japan'].coverage).toBe(0.1);
    expect(byId['southKorea'].coverage).toBe(0.06);
    expect(byId['china'].coverage).toBe(0.18);
    expect(byId['southEastAsia'].coverage).toBe(0.1);
    expect(byId['latinAmerica'].coverage).toBe(0.1);
    expect(byId['australia'].coverage).toBe(0.03);
    expect(byId['mena'].coverage).toBe(0.05);
    expect(byId['worldwide'].coverage).toBe(1);
  });

  it('storefrontReach cộng diminishing returns và cap 1.25', () => {
    const ctx = loadReleasePlanningRuntime();

    expect(ctx.ReleasePlanning.calculateStorefrontReach(['steam'])).toBeCloseTo(1.0, 2);
    expect(ctx.ReleasePlanning.calculateStorefrontReach(['steam', 'epic'])).toBeCloseTo(1 + 0.35 * 0.35, 3);
    expect(ctx.ReleasePlanning.calculateStorefrontReach(['steam', 'epic', 'gog'])).toBeCloseTo(1 + 0.35 * 0.35 + 0.35 * 0.18, 3);
    expect(ctx.ReleasePlanning.calculateStorefrontReach(['steam', 'epic', 'gog', 'microsoft', 'itchio'])).toBeCloseTo(1.25, 2);
  });

  it('regionReach cộng coverage và cap 1.00', () => {
    const ctx = loadReleasePlanningRuntime();

    expect(ctx.ReleasePlanning.calculateRegionReach(['worldwide'])).toBe(1);
    expect(ctx.ReleasePlanning.calculateRegionReach(['northAmerica'])).toBeCloseTo(0.28, 2);
    expect(ctx.ReleasePlanning.calculateRegionReach(['northAmerica', 'europe'])).toBeCloseTo(0.58, 2);
    expect(ctx.ReleasePlanning.calculateRegionReach(['northAmerica', 'europe', 'japan', 'china', 'southEastAsia', 'latinAmerica', 'southKorea', 'australia', 'mena'])).toBe(1);
  });

  it('timing factor đúng theo các mốc MVP', () => {
    const ctx = loadReleasePlanningRuntime();
    const game = fakeGame(['PC']);

    expect(ctx.ReleasePlanning.calculateTimingFactor(game, fakeCompany(0), 'now', 0)).toBe(1);
    expect(ctx.ReleasePlanning.calculateTimingFactor(game, fakeCompany(10), 'scheduled', 11)).toBe(1); // 1 tuần, không hype
    game.hypePoints = 10;
    expect(ctx.ReleasePlanning.calculateTimingFactor(game, fakeCompany(10), 'scheduled', 11)).toBe(1.03); // 1 tuần, có hype
    expect(ctx.ReleasePlanning.calculateTimingFactor(game, fakeCompany(10), 'scheduled', 15)).toBe(1.05); // 5 tuần, có hype
    expect(ctx.ReleasePlanning.calculateTimingFactor(game, fakeCompany(10), 'scheduled', 25)).toBeCloseTo(0.907, 2); // 15 tuần, có decay nhẹ
  });

  it('timing factor bị penalty khi đã release game trong 4 tuần gần nhất', () => {
    const ctx = loadReleasePlanningRuntime();
    const game = fakeGame(['PC']);
    game.hypePoints = 10;
    const company = fakeCompany(20, [{ releaseWeek: 18 }]);

    expect(ctx.ReleasePlanning.calculateTimingFactor(game, company, 'now', 0)).toBeCloseTo(0.95, 2);
  });

  it('default release plan chọn primary storefront và Worldwide', () => {
    const ctx = loadReleasePlanningRuntime();
    const game = fakeGame(['PC', 'Android']);
    const plan = ctx.ReleasePlanning.getDefaultReleasePlan(game);

    expect(plan.storefronts).toContain('steam');
    expect(plan.storefronts).toContain('googleplay');
    expect(plan.regions).toEqual(['worldwide']);
    expect(plan.releaseMode).toBe('now');
  });

  it('validateReleasePlan yêu cầu ít nhất 1 storefront và 1 region', () => {
    const ctx = loadReleasePlanningRuntime();
    const game = fakeGame(['PC']);

    const empty = { storefronts: [], regions: [], releaseMode: 'now', scheduledWeek: 0 };
    expect(ctx.ReleasePlanning.validateReleasePlan(game, empty).length).toBeGreaterThan(0);

    const onlyRegion = { storefronts: [], regions: ['worldwide'], releaseMode: 'now', scheduledWeek: 0 };
    expect(ctx.ReleasePlanning.validateReleasePlan(game, onlyRegion).length).toBeGreaterThan(0);

    const onlyStorefront = { storefronts: ['steam'], regions: [], releaseMode: 'now', scheduledWeek: 0 };
    expect(ctx.ReleasePlanning.validateReleasePlan(game, onlyStorefront).length).toBeGreaterThan(0);

    const valid = { storefronts: ['steam'], regions: ['worldwide'], releaseMode: 'now', scheduledWeek: 0 };
    expect(ctx.ReleasePlanning.validateReleasePlan(game, valid).length).toBe(0);
  });

  it('validateReleasePlan yêu cầu storefront cho từng platform', () => {
    const ctx = loadReleasePlanningRuntime();
    const game = fakeGame(['PC', 'iOS']);
    const plan = { storefronts: ['steam'], regions: ['worldwide'], releaseMode: 'now', scheduledWeek: 0 };
    const errors = ctx.ReleasePlanning.validateReleasePlan(game, plan);

    expect(errors.some((e) => e.indexOf('iOS') !== -1 || e.indexOf('App Store') !== -1)).toBe(true);
  });

  it('validateReleasePlan chỉ cho hẹn phát hành trong 24 tuần tới', () => {
    const ctx = loadRefactorRuntime(['src/domain/content/release-planning.js'], {
      GameManager: { company: { currentWeek: 40 } }
    });
    const game = fakeGame(['PC']);

    expect(ctx.ReleasePlanning.validateReleasePlan(game, {
      storefronts: ['steam'],
      regions: ['worldwide'],
      releaseMode: 'scheduled',
      scheduledWeek: 40
    })).toContain('Select a valid release week');

    expect(ctx.ReleasePlanning.validateReleasePlan(game, {
      storefronts: ['steam'],
      regions: ['worldwide'],
      releaseMode: 'scheduled',
      scheduledWeek: 65
    })).toContain('Select a valid release week');

    expect(ctx.ReleasePlanning.validateReleasePlan(game, {
      storefronts: ['steam'],
      regions: ['worldwide'],
      releaseMode: 'scheduled',
      scheduledWeek: 64
    })).toEqual([]);
  });

  it('calculateReleaseFactor kết hợp storefront, region và timing', () => {
    const ctx = loadReleasePlanningRuntime();
    const game = fakeGame(['PC']);
    game.releasePlan = {
      storefronts: ['steam'],
      regions: ['worldwide'],
      releaseMode: 'now',
      scheduledWeek: 0
    };
    const company = fakeCompany(0);

    expect(ctx.ReleasePlanning.calculateReleaseFactor(game, company)).toBeCloseTo(1.0, 2);
  });

  it('releasePlan được lưu và tải lại qua Game.save/load', () => {
    const ctx = loadRefactorRuntime([
      'src/domain/models/game.js',
      'src/domain/content/release-planning.js'
    ], {
      GameManager: { getGUID: () => 'test-guid', company: null },
      GameState: { notStarted: 0, released: 1 },
      GameGenre: { getAll: () => [] },
      Topics: { topics: [] },
      Platforms: { allPlatforms: [], getPlatformById: () => null },
      Missions: { getAllMissions: () => [] },
      Sales: { getUnitPrice: () => 10 },
      SalesEvents: {},
      Media: {},
      CompanyFeatureSerializer: { save: (x) => x, load: (x) => x },
      FeatureSerializer: { load: (x) => x },
      Company: function() {}
    });

    const game = new ctx.Game({});
    game.title = 'Test Game';
    game.platforms = [];
    game.releasePlan = {
      storefronts: ['steam', 'epic'],
      regions: ['northAmerica', 'europe'],
      releaseMode: 'scheduled',
      scheduledWeek: 50,
      configuredWeek: 10
    };

    const saved = game.save();
    expect(saved.releasePlan).toEqual(game.releasePlan);

    const loaded = ctx.Game.load(saved, { licencedPlatforms: [], engines: [] });
    expect(loaded.releasePlan).toEqual(game.releasePlan);
  });

  it('reload khôi phục notification GameDefinition khi đang mở cấu hình game', () => {
    const ctx = loadGameManagerRuntime(gameManagerGlobals());

    ctx.GameManager.company = {
      currentGame: { flags: {} },
      notifications: [],
      activeNotifications: []
    };
    ctx.GameManager.state = ctx.State.GameDefinition;
    ctx.GameManager._restoreTransientDialogNotifications();

    expect(ctx.GameManager.company.activeNotifications.map((n) => n.header)).toEqual(['{GameDefinition}']);
  });

  it('reload khôi phục đúng dialog phát hành hoặc cấu hình phát hành', () => {
    const ctx = loadGameManagerRuntime(gameManagerGlobals());

    ctx.GameManager.company = {
      currentGame: { flags: {} },
      notifications: [],
      activeNotifications: []
    };
    ctx.GameManager.state = ctx.State.ReleaseGame;
    ctx.GameManager._restoreTransientDialogNotifications();
    expect(ctx.GameManager.company.activeNotifications.map((n) => n.header)).toEqual(['{ReleaseGame}']);

    ctx.GameManager.company.activeNotifications = [];
    ctx.GameManager.company.currentGame.flags.releaseDialogStage = 'releasePlanning';
    ctx.GameManager._restoreTransientDialogNotifications();
    expect(ctx.GameManager.company.activeNotifications.map((n) => n.header)).toEqual(['{ReleasePlanning}']);
  });
});
