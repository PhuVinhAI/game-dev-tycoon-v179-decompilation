import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime, runRuntimeFile } from '../helpers/game-runtime.js';

function loadReleasePlanningRuntime(extraGlobals) {
  return loadRefactorRuntime([
    'src/domain/simulation/general.js',
    'src/domain/content/release-planning.js'
  ], extraGlobals);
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

describe('Kế hoạch phát hành', () => {
  it('chỉ hiện kênh bán phù hợp với hệ máy và mốc lịch đã giãn', () => {
    const ctx = loadReleasePlanningRuntime({ GameManager: { flags: { gameLengthModifier: 1.4 } } });
    const { ReleasePlanning, General } = ctx;
    const ids = (id, week) => ReleasePlanning.getStorefrontsForPlatform({ id }, week).map((store) => store.id);
    const late = General.getWeekFromDateString('30/1/1');
    const steamLaunch = General.getWeekFromDateString('14/9/2');

    expect(ids('PC', steamLaunch - 1)).toEqual(['retail', 'localShops', 'mailOrder']);
    expect(ids('PC', steamLaunch)).toEqual(['steam', 'retail', 'localShops', 'mailOrder']);
    expect(ids('PC', late)).toContain('epic');
    expect(ReleasePlanning.getStorefrontsForPlatform({ id: 'PC' }, late)
      .find((store) => store.id === 'retail').reachWeight).toBeLessThan(1);
    for (const platform of ['C64', 'Genesis', 'NES', 'PS2', 'Dreamcast', 'custom']) {
      expect(ids(platform, late)).toEqual(['retail', 'localShops', 'mailOrder']);
    }
    expect(ids('Switch', late)).toEqual(['nintendoeshop', 'retail']);
    expect(ids('PS5', late)).toEqual(['playstationstore', 'retail']);
    expect(ids('Xbox360', late)).toEqual(['xboxlivearcade', 'retail']);
    expect(ids('XboxSeriesX', late)).toEqual(['xboxstore', 'retail']);
    expect(ids('iOS', late)).toEqual(['appstore']);
    expect(ids('Android', late)).toContain('googleplay');
    expect(ids('VR', late)).toEqual(['steamvr', 'metahorizon', 'playstationstore']);
    expect(ids('SteamDeck', late)).toEqual(['steam']);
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

  it('tính phần khách mới từ kênh bổ sung và khử trùng kênh bán', () => {
    const ctx = loadReleasePlanningRuntime();

    expect(ctx.ReleasePlanning.calculateStorefrontReach(['steam'])).toBeCloseTo(1.0, 2);
    expect(ctx.ReleasePlanning.calculateStorefrontReach(['steam', 'epic'])).toBeCloseTo(1 + 0.16 * 0.35, 3);
    expect(ctx.ReleasePlanning.calculateStorefrontReach(['steam', 'steam'])).toBe(1);
  });

  it('regionReach cộng coverage và cap 1.00', () => {
    const ctx = loadReleasePlanningRuntime();

    expect(ctx.ReleasePlanning.calculateRegionReach(['worldwide'])).toBe(1);
    expect(ctx.ReleasePlanning.calculateRegionReach(['northAmerica'])).toBeCloseTo(0.28, 2);
    expect(ctx.ReleasePlanning.calculateRegionReach(['northAmerica', 'europe'])).toBeCloseTo(0.58, 2);
    expect(ctx.ReleasePlanning.calculateRegionReach(['northAmerica', 'europe', 'japan', 'china', 'southEastAsia', 'latinAmerica', 'southKorea', 'australia', 'mena'])).toBe(1);
  });

  it('gói Toàn cầu đạt cùng độ phủ với chi phí thấp hơn mua từng vùng', () => {
    const { ReleasePlanning } = loadReleasePlanningRuntime();
    const global = { storefronts: ['retail'], regions: ['worldwide'] };
    const regional = {
      storefronts: ['retail'],
      regions: ['northAmerica', 'europe', 'china', 'japan', 'southEastAsia', 'latinAmerica']
    };
    expect(ReleasePlanning.calculateRegionReach(regional.regions)).toBe(1);
    expect(ReleasePlanning.calculateReleaseCost(null, global)).toBe(22000);
    expect(ReleasePlanning.calculateReleaseCost(null, regional)).toBeGreaterThan(22000);
    expect(ReleasePlanning.calculateReleaseCost(null, {
      storefronts: ['retail', 'retail'],
      regions: ['worldwide', 'europe']
    })).toBe(22000);
  });

  it('đặt lịch cho thêm thời gian quảng bá ngay cả khi chưa có hype', () => {
    const ctx = loadReleasePlanningRuntime();
    const game = fakeGame(['PC']);

    expect(ctx.ReleasePlanning.calculateTimingFactor(game, fakeCompany(0), 'now', 0)).toBe(1);
    expect(ctx.ReleasePlanning.calculateTimingFactor(game, fakeCompany(10), 'scheduled', 11)).toBe(1.01);
    expect(ctx.ReleasePlanning.calculateTimingFactor(game, fakeCompany(10), 'scheduled', 15)).toBe(1.05);
    expect(ctx.ReleasePlanning.calculateTimingFactor(game, fakeCompany(10), 'scheduled', 34)).toBe(1.12);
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
    const game = fakeGame(['PC', 'C64']);
    const plan = ctx.ReleasePlanning.getDefaultReleasePlan(game);

    expect(plan.storefronts).toEqual(['retail']);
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

    const onlyStorefront = { storefronts: ['retail'], regions: [], releaseMode: 'now', scheduledWeek: 0 };
    expect(ctx.ReleasePlanning.validateReleasePlan(game, onlyStorefront).length).toBeGreaterThan(0);

    const valid = { storefronts: ['retail'], regions: ['worldwide'], releaseMode: 'now', scheduledWeek: 0 };
    expect(ctx.ReleasePlanning.validateReleasePlan(game, valid).length).toBe(0);
  });

  it('validateReleasePlan yêu cầu storefront cho từng platform', () => {
    const ctx = loadReleasePlanningRuntime();
    const game = fakeGame(['PC', 'iOS']);
    const company = fakeCompany(ctx.General.getWeekFromDateString('20/1/1'));
    const plan = { storefronts: ['steam'], regions: ['worldwide'], releaseMode: 'now', scheduledWeek: 0 };
    const errors = ctx.ReleasePlanning.validateReleasePlan(game, plan, company);

    expect(errors.some((e) => e.indexOf('iOS') !== -1 || e.indexOf('App Store') !== -1)).toBe(true);
  });

  it('validateReleasePlan chỉ cho hẹn phát hành trong 24 tuần tới', () => {
    const ctx = loadReleasePlanningRuntime({
      GameManager: { company: { currentWeek: 40 } }
    });
    const game = fakeGame(['PC']);

    expect(ctx.ReleasePlanning.validateReleasePlan(game, {
      storefronts: ['retail'],
      regions: ['worldwide'],
      releaseMode: 'scheduled',
      scheduledWeek: 40
    })).toContain('Select a valid release week');

    expect(ctx.ReleasePlanning.validateReleasePlan(game, {
      storefronts: ['retail'],
      regions: ['worldwide'],
      releaseMode: 'scheduled',
      scheduledWeek: 65
    })).toContain('Select a valid release week');

    expect(ctx.ReleasePlanning.validateReleasePlan(game, {
      storefronts: ['retail'],
      regions: ['worldwide'],
      releaseMode: 'scheduled',
      scheduledWeek: 64
    })).toEqual([]);
  });

  it('calculateReleaseFactor kết hợp storefront, region và timing', () => {
    const ctx = loadReleasePlanningRuntime();
    const game = fakeGame(['PC']);
    game.releasePlan = {
      storefronts: ['retail'],
      regions: ['worldwide'],
      releaseMode: 'now',
      scheduledWeek: 0
    };
    const company = fakeCompany(0);

    expect(ctx.ReleasePlanning.calculateReleaseFactor(game, company)).toBeCloseTo(1.0, 2);
  });

  it('bản lưu cũ chuyển sang kênh vật lý khi kênh số chưa mở', () => {
    const { ReleasePlanning } = loadReleasePlanningRuntime();
    const game = fakeGame(['PC']);
    game.releasePlan = { storefronts: ['steam', 'epic'], regions: ['worldwide'], releaseMode: 'now' };
    const company = fakeCompany(10);
    expect(ReleasePlanning.validateReleasePlan(game, game.releasePlan, company))
      .toContain('Some storefronts are unavailable on the selected release date.');
    expect(ReleasePlanning.calculateReleaseFactor(game, company)).toBe(1);
  });

  it('kênh VR đủ độ phủ cơ bản và kênh riêng chỉ ảnh hưởng thị trường tương ứng', () => {
    const { ReleasePlanning, General } = loadReleasePlanningRuntime();
    const company = fakeCompany(General.getWeekFromDateString('30/1/1'));
    const game = fakeGame(['PC', 'VR']);
    const plan = { storefronts: ['steam', 'steamvr'], regions: ['worldwide'], releaseMode: 'now' };
    game.releasePlan = plan;
    expect(ReleasePlanning.calculateReleaseFactor(game, company, { platformWeights: [0, 1] })).toBe(1.12);
    const extraVR = { ...plan, storefronts: ['steam', 'steamvr', 'metahorizon'] };
    expect(ReleasePlanning.calculateReleaseFactor(game, company, { plan: extraVR, platformWeights: [1, 0] }))
      .toBe(ReleasePlanning.calculateReleaseFactor(game, company, { platformWeights: [1, 0] }));
  });

  it('kênh bán vật lý trên PC giảm cả độ phủ chính lẫn phần khách bổ sung vào cuối ván', () => {
    const { ReleasePlanning, General } = loadReleasePlanningRuntime();
    const early = fakeCompany(0);
    const late = fakeCompany(General.getWeekFromDateString('30/1/1'));
    const game = fakeGame(['PC']);
    const plan = { storefronts: ['steam'], regions: ['worldwide'], releaseMode: 'now' };
    const preview = (company, storefronts) =>
      ReleasePlanning.calculateReleaseFactor(game, company, { plan: { ...plan, storefronts }, preview: true });
    expect(preview(early, ['retail'])).toBe(1);
    const retail = ReleasePlanning.getStorefrontsForPlatform(game.platforms[0], late.currentWeek)
      .find((store) => store.id === 'retail');
    expect(retail.reachWeight).toBeCloseTo(0.35);
    expect(retail.additionalReach).toBeCloseTo(0.15 * 0.35);
    expect(preview(late, ['steam', 'retail'])).toBeLessThan(preview(late, ['steam', 'gog']));
  });

  it('chỉ mở Grid trên console tự sản xuất của công ty đã nghiên cứu Grid', () => {
    const { ReleasePlanning } = loadReleasePlanningRuntime({
      GameManager: { company: { flags: { grid: false } } },
    });
    const game = fakeGame(['own-console']);
    game.platforms[0].isCustom = true;
    const locked = { ...fakeCompany(1100), flags: { grid: false } };
    const unlocked = { ...locked, flags: { grid: true } };
    const defaultPlan = ReleasePlanning.getDefaultReleasePlan(game, unlocked);
    expect(defaultPlan.storefronts).toEqual(['grid']);
    expect(ReleasePlanning.getDefaultReleasePlan(game, locked).storefronts).toEqual(['retail']);
    expect(ReleasePlanning.validateReleasePlan(game, defaultPlan, unlocked)).toEqual([]);
    expect(ReleasePlanning.validateReleasePlan(game, defaultPlan, locked)).not.toEqual([]);
    expect(ReleasePlanning.validateReleasePlan(fakeGame(['PC']), defaultPlan, unlocked)).not.toEqual([]);
    expect(ReleasePlanning.calculateReleaseFactor(game, unlocked, { plan: defaultPlan })).toBe(1.08);
  });

  it('phát hành game đến hạn trong khi dự án mới và hợp đồng khác vẫn chạy', () => {
    const published = [];
    const settled = [];
    const publisher = { type: 'gameContract', minScore: 8 };
    const activeContract = { isGenericContract: true };
    const ctx = loadReleasePlanningRuntime({
      GameState: { publishing: 3, released: 4 },
      GameManager: {
        currentContract: publisher,
        finishContract: (failed, contract) => settled.push({ failed, contract }),
      },
      TechTycoon: { eventKeys: { gameplay: {} }, fire() {} },
      Notification: function (data) { Object.assign(this, data); },
      NotificationType: { Others: 'Others' },
      Tutorial: { gameReleased() {} },
      Reviews: { reviewGame: (company, game) => { game.score = 9; } },
      Sales: { calculateSales: (company, game) => published.push(game) },
    });
    const firstGame = { title: 'Game A', flags: { staffContribution: {}, featureResponsibility: {} } };
    const nextGame = { title: 'Game B' };
    const company = {
      currentGame: firstGame, scheduledReleases: [], currentWeek: 10, notifications: [],
      staff: [], flags: { contractsEnabled: true }, gameLog: [{}],
      getDate: () => ({ year: 1, month: 4, week: 1 }),
    };
    ctx.General.scheduleRelease(company, { releaseMode: 'scheduled', scheduledWeek: 12 });
    expect(company.currentGame).toBeNull();
    expect(ctx.GameManager.currentContract).toBeNull();
    expect(company.scheduledReleases).toEqual([firstGame]);

    company.currentGame = nextGame;
    ctx.GameManager.currentContract = activeContract;
    ctx.General.checkAndReleaseScheduledGame(company, 11);
    expect(published).toEqual([]);
    company.currentWeek = 12;
    ctx.General.checkAndReleaseScheduledGame(company, 12);
    ctx.General.checkAndReleaseScheduledGame(company, 13);
    expect(published).toEqual([firstGame]);
    expect(firstGame.releaseWeek).toBe(12);
    expect(company.currentGame).toBe(nextGame);
    expect(ctx.GameManager.currentContract).toBe(activeContract);
    expect(settled).toEqual([{ failed: false, contract: publisher }]);
    expect(company.scheduledReleases).toEqual([]);
  });

  it('hợp đồng làm thuê hết hạn đúng giờ khi game đang nằm trong hàng đợi', () => {
    const ctx = loadGameManagerRuntime(gameManagerGlobals());
    runRuntimeFile(ctx, 'src/core/game-manager-contracts.js');
    const manager = ctx.GameManager;
    const outcomes = [];
    manager.company = { currentGame: null, scheduledReleases: [{ title: 'Game đã hoàn tất' }] };
    manager.currentContract = { weeksToFinish: 2, startTime: 0, visualDRemaining: 10, visualTRemaining: 10 };
    manager.finishContract = (failed) => outcomes.push(failed);
    manager.gameTime = 2 * manager.SECONDS_PER_WEEK * 1000;
    manager.updateContractProgress();
    expect(outcomes).toEqual([true]);
  });

  it('di chuyển game chờ phát hành trong bản lưu cũ sang hàng đợi', () => {
    const ctx = loadReleasePlanningRuntime({ GameState: { publishing: 3 } });
    const game = {
      state: 3,
      flags: {},
      releasePlan: { releaseMode: 'scheduled', scheduledWeek: 25 },
    };
    const company = { currentGame: game, scheduledReleases: [], flags: {} };
    ctx.General.restoreScheduledGame(company);
    ctx.General.restoreScheduledGame(company);
    expect(company.currentGame).toBeNull();
    expect(company.scheduledReleases).toEqual([game]);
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

describe('Cảnh báo tiền mặt và ngân sách phòng lab', () => {
  it.each([[2, 40000], [3, 40000], [4, 150000]])('cảnh báo ở văn phòng %s khi còn %s rồi cảnh báo riêng khi âm', (level, threshold) => {
    const { GameManager } = loadGameManagerRuntime({
      ...gameManagerGlobals(),
      NotificationType: { AutoPopup: 'AutoPopup' },
    });
    const company = { currentLevel: level, cash: threshold + 1, flags: {}, notifications: [] };
    GameManager.company = company;
    GameManager.checkGameOver();
    expect(company.notifications).toHaveLength(0);
    company.cash = threshold;
    GameManager.checkGameOver();
    GameManager.checkGameOver();
    expect(company.notifications).toHaveLength(1);
    expect(company.notifications[0].text).toContain('cash reserves');
    company.cash = -1;
    GameManager.checkGameOver();
    GameManager.checkGameOver();
    expect(company.notifications).toHaveLength(2);
    expect(company.notifications[1].text).toContain('in the red');
  });

  it('chỉ kết thúc giai đoạn sửa lỗi sau khi các điểm đang bay được áp dụng', () => {
    const { GameManager } = loadGameManagerRuntime(gameManagerGlobals());
    const feature = { id: 'BugFixing', progress: 1, lastUpdate: 10 };
    GameManager.currentFeature = feature;
    GameManager.company = {
      currentGame: { flags: {} },
      staff: [{ id: 0, currentFeature: feature, efficiency: 1, isWorking: () => true }],
    };
    GameManager.updateGameProgress = () => {};
    let completed = 0;
    GameManager.finishCurrentMission = () => { completed++; };
    GameManager.gameTime = 20;
    GameManager.spawnedPoints = 1;
    GameManager.updateFeatures();
    expect(completed).toBe(0);
    GameManager.gameTime = 30;
    GameManager.spawnedPoints = 0;
    GameManager.updateFeatures();
    expect(completed).toBe(1);
  });

  it('mỗi chuyên gia bổ sung giảm ngân sách lab tương ứng đến sàn 500.000', () => {
    const ctx = loadGameManagerRuntime(gameManagerGlobals());
    runRuntimeFile(ctx, 'src/core/game-manager-labs.js');
    const manager = ctx.GameManager;
    manager.company = { staff: [] };
    for (const [flag, getBudget] of [
      ['designSpecialist', manager.getMaxRndBudget],
      ['technologySpecialist', manager.getMaxHwBudget],
    ]) {
      const specialists = Array.from({ length: 7 }, () => ({ flags: { [flag]: true } }));
      manager.company.staff = specialists.slice(0, 1);
      expect(getBudget()).toBe(3000000);
      manager.company.staff = specialists.slice(0, 2);
      expect(getBudget()).toBe(2575000);
      manager.company.staff = specialists;
      expect(getBudget()).toBe(500000);
    }
  });
});
