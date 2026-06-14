import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { getRuntimePair, loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Layer 2 P3 parity: Sales', () => {
  it('keeps core formulas, filters, and piracy calculations in sync', () => {
    const snapshots = getSalesRuntimes().map(({ ctx }) => snapshotSalesCore(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0].unitPrices).toEqual({ small: 7, medium: 11, large: 14, aaa: 18, unknown: 7 });
    expect(snapshots[0].lengths).toEqual({ small: 10, medium: 15, large: 20, aaa: 25 });
    expect(snapshots[0].targetFans).toEqual({ small: 1, medium: 100000, large: 250000, aaa: 1000000 });
    expect(snapshots[0].saleFilters.games).toEqual(['released']);
    expect(snapshots[0].saleFilters.consoles).toEqual(['console-live']);
  });

  it('keeps processSales extension handling and weekly sell state in sync', () => {
    const snapshots = getSalesRuntimes().map(({ ctx }) => snapshotSalesProcessing(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0].process.packSoldOut).toBe(true);
    expect(snapshots[0].process.parentTotalSalesCash).toBe(21000);
    expect(snapshots[0].sellGame.afterFirst.salesCashLog).toHaveLength(1);
    expect(snapshots[0].sellGame.afterSecond.cashLog[0].label).toBe('Space sales');
    expect(snapshots[0].console.maintenancePoints).toBeGreaterThan(0);
  });
});

describe('Layer 2 P3 parity: Reviews', () => {
  it('keeps generic review text, reviewer spread, and new-staff detection in sync', () => {
    const snapshots = getReviewRuntimes().map(({ ctx }) => snapshotReviewHelpers(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0].genericMessages).toHaveLength(11);
    expect(snapshots[0].reviews.map((review) => review.reviewerName)).toEqual([
      'Star Games',
      'Informed Gamer',
      'Game Hero',
      'All Games',
    ]);
    expect(snapshots[0].newStaffIds).toEqual([1, 2]);
  });

  it('keeps the rateGame scoring pipeline in sync for a deterministic release', () => {
    const snapshots = getReviewRuntimes().map(({ ctx }) => snapshotRateGame(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0].reviews).toHaveLength(4);
    expect(snapshots[0].gameScore).toBeGreaterThanOrEqual(1);
    expect(snapshots[0].gameScore).toBeLessThanOrEqual(10);
    expect(snapshots[0].events).toEqual(['beforeGameReview', 'afterGameReview']);
  });
});

describe('Layer 2 P3 parity: Achievements', () => {
  it('keeps local achievement catalog, activation queue, and completion behavior stable', () => {
    const ctx = loadRefactorRuntime(['src/domain/models/game-genre.js', 'src/domain/simulation/achievements.js'], createAchievementGlobals());
    const snapshot = snapshotAchievements(ctx);

    expect(snapshot.catalog.ids).toContain('fanboy');
    expect(snapshot.catalog.ids).not.toContain('supporter');
    expect(snapshot.catalog.ids).not.toContain('supporter2');
    expect(snapshot.catalog.count).toBe(34);
    expect(snapshot.manualNew).toEqual(['hireSomeoneFamous']);
    expect(snapshot.completedEntry).toEqual({ id: 'hireSomeoneFamous', time: 123456 });
    expect(snapshot.analyticsEvents).toEqual([]);
  });

  it('keeps local-only achievements free of Steam synchronization hooks', () => {
    const ctx = loadRefactorRuntime(['src/domain/models/game-genre.js', 'src/domain/simulation/achievements.js'], createAchievementGlobals());
    const snapshot = snapshotLocalOnlyAchievements(ctx);

    expect(snapshot).toEqual({
      completedEntry: { id: 'hireSomeoneFamous', time: 123456 },
      saves: 1,
      hasSteamResendHook: false,
      hasSteamAchievedHook: false,
    });
  });

  it('keeps selected isAchieved predicates and their original side effects in sync', () => {
    const snapshots = getAchievementRuntimes().map(({ ctx }) => snapshotAchievementPredicates(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      goodCombo: true,
      gold: true,
      platinum: true,
      diamond: true,
      professional: true,
      legend: true,
      diversity: true,
      fullHouse: true,
      piracyLevel2: true,
      perfectGame: true,
      perfectGame11AfterSharedFlag: false,
      inception: true,
      versatile: true,
    });
  });
});

describe('Layer 2 P3 parity: Media', () => {
  it('keeps scheduled, triggered, ETA, and story notification behavior in sync', () => {
    const snapshots = getMediaRuntimes().map(({ ctx }) => snapshotMedia(ctx));

    expect(snapshots[0]).toMatchObject({
      scheduledCatalog: {
        count: 49,
        firstIds: ['riseOf64', 'PCTakesOver', 'EndOfC64', 'NESRumour', 'NESRumour2'],
      },
      welcome: {
        headers: ['Welcome', '{enterCompanyName}'],
        types: ['AutoPopup', null],
      },
    });
    expect(snapshots[0].scheduled.ids).toEqual(['riseOf64']);
    expect(snapshots[0].triggered.headers).toContain('Dynamic');
    expect(snapshots[0].firstGameStories).toHaveLength(3);
    expect(snapshots[0].endOfGame.native).toEqual(['Native']);
    expect(snapshots[0].endOfGame.win8).toEqual(['Win8']);
  });
});

function getSalesRuntimes() {
  return getRuntimePair({
    refactorPaths: ['src/domain/simulation/sales.js'],
    monolithModules: ['Sales'],
    extraGlobals: createSalesGlobals(),
  });
}

function getReviewRuntimes() {
  return getRuntimePair({
    refactorPaths: ['src/domain/models/game-genre.js', 'src/domain/simulation/reviews.js'],
    monolithModules: ['GameGenre', 'Reviews'],
    extraGlobals: createReviewGlobals(),
  });
}

function getAchievementRuntimes() {
  return getRuntimePair({
    refactorPaths: ['src/domain/models/game-genre.js', 'src/domain/simulation/achievements.js'],
    monolithModules: ['GameGenre', 'Achievements'],
    extraGlobals: createAchievementGlobals(),
  });
}

function getMediaRuntimes() {
  return getRuntimePair({
    refactorPaths: ['src/domain/simulation/media.js'],
    monolithModules: ['Media'],
    extraGlobals: createMediaGlobals(),
  });
}

function snapshotSalesCore(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${salesPrelude()}
      (${function () {
        installSalesStubs();

        var unitPrices = {
          small: Sales.getUnitPrice({ gameSize: 'small' }),
          medium: Sales.getUnitPrice({ gameSize: 'medium' }),
          large: Sales.getUnitPrice({ gameSize: 'large' }),
          aaa: Sales.getUnitPrice({ gameSize: 'aaa' }),
          unknown: Sales.getUnitPrice({ gameSize: 'strange' }),
        };
        var lengths = {
          small: Sales.getSalesLengthInWeek({ gameSize: 'small' }),
          medium: Sales.getSalesLengthInWeek({ gameSize: 'medium' }),
          large: Sales.getSalesLengthInWeek({ gameSize: 'large' }),
          aaa: Sales.getSalesLengthInWeek({ gameSize: 'aaa' }),
        };
        var targetFans = {
          small: Sales.getTargetFans(null, { gameSize: 'small' }),
          medium: Sales.getTargetFans(null, { gameSize: 'medium' }),
          large: Sales.getTargetFans(null, { gameSize: 'large' }),
          aaa: Sales.getTargetFans(null, { gameSize: 'aaa' }),
        };

        var noPirate = Sales.calculatePiracyPenalty(createSalesCompany([0.2, 0.3]), createSalesGame({ features: [] }), 8);
        var noDrmCompany = createSalesCompany([0.1, 0.2, 0.8]);
        noDrmCompany.flags.pirateMode = true;
        var noDrmGame = createSalesGame({ features: [] });
        GameManager.company = noDrmCompany;
        var noDrm = Sales.calculatePiracyPenalty(noDrmCompany, noDrmGame, 8.4);
        var oldDrmCompany = createSalesCompany([0.3, 0.2, 0.8], 20);
        oldDrmCompany.flags.pirateMode = true;
        var oldDrmGame = createSalesGame({ features: [{ category: 'DRM', v: 2 }] });
        GameManager.company = oldDrmCompany;
        var oldDrm = Sales.calculatePiracyPenalty(oldDrmCompany, oldDrmGame, 8);
        var futureDrmCompany = createSalesCompany([0.3, 0.2, 0.8], 5);
        futureDrmCompany.flags.pirateMode = true;
        var futureDrmGame = createSalesGame({ features: [{ category: 'DRM', v: 12 }] });
        GameManager.company = futureDrmCompany;
        var futureDrm = Sales.calculatePiracyPenalty(futureDrmCompany, futureDrmGame, 8);

        var incomeCompany = createSalesCompany([0.25]);
        var incomeGame = createSalesGame({ gameSize: 'large', totalSalesCash: 100000, currentSalesCash: 20000 });
        var income = Sales.getIncome(incomeCompany, incomeGame);
        var mmoCompany = createSalesCompany([0.4]);
        var mmoGame = createSalesGame({ gameSize: 'aaa', totalSalesCash: 50000, currentSalesCash: 10000 });
        var mmoIncome = Sales.getMMOIncome(mmoCompany, mmoGame);

        var rankGame = createSalesGame({ score: 9.2, topic: {}, genre: {}, secondGenre: null });
        var rankCompany = createSalesCompany([0.3, 0.4, 0.9]);
        GameManager.company = rankCompany;
        var initialRank = Sales.getInitialSalesRank(rankCompany, rankGame);

        var saleCompany = {
          currentWeek: 12,
          gameLog: [
            createSalesGame({ id: 'pre', releaseWeek: 12, soldOut: false, flags: {} }),
            createSalesGame({ id: 'released', releaseWeek: 4, soldOut: false, flags: {} }),
            createSalesGame({ id: 'pack', releaseWeek: 4, soldOut: false, flags: { isExtensionPack: true } }),
            createSalesGame({ id: 'done', releaseWeek: 4, soldOut: true, flags: {} }),
          ],
          licencedPlatforms: [
            { id: 'console-future', isCustom: true, published: '1/4/1', soldOut: false },
            { id: 'console-live', isCustom: true, published: '1/1/1', soldOut: false },
            { id: 'PC', isCustom: false, published: '1/1/1', soldOut: false },
          ],
        };

        return JSON.stringify({
          constants: {
            smallUnitPrice: Sales.smallUnitPrice,
            mediumUnitPrice: Sales.mediumUnitPrice,
            largeUnitPrice: Sales.largeUnitPrice,
            aaaUnitPrice: Sales.aaaUnitPrice,
            consoleUnitPrice: Sales.consoleUnitPrice,
          },
          unitPrices: unitPrices,
          lengths: lengths,
          targetFans: targetFans,
          piracy: {
            noPirate: noPirate,
            noDrm: snapshotPiracy(noDrm, noDrmGame),
            oldDrm: snapshotPiracy(oldDrm, oldDrmGame),
            futureDrm: snapshotPiracy(futureDrm, futureDrmGame),
          },
          income: {
            regular: income,
            mmo: mmoIncome,
            mmoTotalSalesCash: mmoGame.totalSalesCash,
          },
          initialRank: initialRank,
          saleFilters: {
            games: Sales.getGamesToSell(saleCompany).map(function (game) { return game.id; }),
            consoles: Sales.getConsolesToSell(saleCompany).map(function (platform) { return platform.id; }),
          },
        });
      }})()`,
      ctx
    )
  );
}

function snapshotSalesProcessing(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${salesPrelude()}
      (${function () {
        installSalesStubs();

        var parent = createSalesGame({
          id: 'parent',
          title: 'Parent',
          releaseWeek: 1,
          totalSalesCash: 10000,
          fansChangeTarget: 10,
          initialSalesRank: 20,
          flags: {},
        });
        var pack = createSalesGame({
          id: 'pack',
          sequelTo: 'parent',
          releaseWeek: 3,
          totalSalesCash: 10000,
          fansChangeTarget: 5,
          initialSalesRank: 10,
          flags: { isExtensionPack: true },
        });
        var orphan = createSalesGame({
          id: 'orphan',
          sequelTo: 'missing',
          releaseWeek: 3,
          flags: { isExtensionPack: true },
        });
        var active = createSalesGame({ id: 'active', releaseWeek: 3, flags: {} });
        var consolePlatform = {
          id: 'custom-console',
          name: 'Custom Console',
          isCustom: true,
          published: '1/1/1',
          soldOut: false,
        };
        var company = createSalesCompany([0.5, 0.5, 0.5]);
        company.currentWeek = 12;
        company.gameLog = [parent, pack, orphan, active];
        company.licencedPlatforms = [consolePlatform];
        company.getGameById = function (id) {
          return this.gameLog.first(function (game) { return game.id === id; });
        };

        var originalSellGame = Sales.sellGame;
        var originalSellConsole = Sales.sellConsole;
        var soldGames = [];
        var soldConsoles = [];
        Sales.sellGame = function (targetCompany, game, week) {
          soldGames.push({ id: game.id, week: week });
        };
        Sales.sellConsole = function (targetCompany, platform, week) {
          soldConsoles.push({ id: platform.id, week: week });
        };
        Sales.processSales(company);
        Sales.sellGame = originalSellGame;
        Sales.sellConsole = originalSellConsole;

        UI.calls = [];
        var sellCompany = createSalesCompany([0.5, 0.5, 0.5, 0.5, 0.5]);
        sellCompany.currentWeek = 3;
        sellCompany.gameLog = [];
        var game = createSalesGame({
          id: 'g1',
          title: 'Space',
          gameSize: 'small',
          releaseWeek: 1,
          totalSalesCash: 100000,
          currentSalesCash: 0,
          unitPrice: Sales.smallUnitPrice,
          fansChangeTarget: 100,
          fansChanged: 0,
          initialSalesRank: 5,
          salesCashLog: [],
          flags: {},
        });
        sellCompany.gameLog = [game];
        Sales.sellGame(sellCompany, game, 3);
        var afterFirst = snapshotSoldGame(game, sellCompany);
        Sales.sellGame(sellCompany, game, 4);
        var afterSecond = snapshotSoldGame(game, sellCompany);

        UI.calls = [];
        var consoleCompany = createSalesCompany([0.5, 0.5, 0.5, 0.5]);
        consoleCompany.currentWeek = 12;
        consoleCompany.gameLog = [
          createSalesGame({
            id: 'hit',
            releaseWeek: 3,
            soldOut: false,
            currentSalesRank: 5,
            platforms: [{ id: 'box' }],
            flags: {},
          }),
        ];
        var box = {
          id: 'box',
          name: 'Box',
          isCustom: true,
          published: '1/1/1',
          unitsSold: 0.5,
          qF: 0.6,
          satisFaction: 0.8,
          currentSalesCash: 0,
          currentUnitsSold: 0,
          salesCashLog: [100000, 120000, 130000, 140000, 150000],
        };
        var consoleIncome = Sales.getConsoleIncome(consoleCompany, box);
        var consoleAnomaly = Sales.getSalesAnomalyForConsole(consoleCompany, box);
        Sales.generateMaintenancePoints(consoleCompany, box, 12);

        return JSON.stringify({
          process: {
            soldGames: soldGames,
            soldConsoles: soldConsoles,
            packSoldOut: pack.soldOut,
            orphanIsExtensionPack: orphan.flags.isExtensionPack,
            parentFansChangeTarget: parent.fansChangeTarget,
            parentInitialSalesRank: parent.initialSalesRank,
            parentTotalSalesCash: parent.totalSalesCash,
            parentConfAmount: parent.confAmount,
          },
          sellGame: {
            afterFirst: afterFirst,
            afterSecond: afterSecond,
            uiCalls: UI.calls,
          },
          console: {
            income: consoleIncome,
            anomaly: consoleAnomaly,
            maintenancePoints: box.maintenancePoints,
            maintenanceLog: box.maintenanceLog,
            uiCalls: UI.calls,
          },
        });
      }})()`,
      ctx
    )
  );
}

function snapshotReviewHelpers(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${reviewPrelude()}
      (${function () {
        installReviewStubs();

        var genericGame = { title: 'Game #1', flags: { hasCustomName: true } };
        GameManager.company = createReviewCompany([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
        var genericMessages = [];
        for (var score = 1; score <= 11; score++) genericMessages.push(Reviews.getGenericReviewMessage(genericGame, score));

        var reviewCompany = createReviewCompany([
          0.5, 0.1, 0.9,
          0.5, 0.9,
          0.5, 0.9,
          0.5, 0.9,
          0.5, 0.9,
        ]);
        GameManager.company = reviewCompany;
        var reviewGame = { title: 'Polished', flags: { hasCustomName: true, psEnabled: true } };
        var reviews = Reviews.getReviews(reviewGame, 9.6, ['Strong tech.'], ['Too many bugs.']);

        var staffGame = { flags: { staffContribution: { 1: 25, 2: 50, 3: 75 } } };
        GameManager.company = {
          staff: [
            { id: 0, flags: { gamesContributed: 10 } },
            { id: 1, flags: { gamesContributed: 0.2 } },
            { id: 2, flags: { gamesContributed: 2 } },
            { id: 3, flags: { gamesContributed: 3 } },
          ],
        };

        return JSON.stringify({
          genericMessages: genericMessages,
          reviews: reviews,
          newStaffIds: Reviews.getNewStaff(staffGame).map(function (staff) { return staff.id; }),
        });
      }})()`,
      ctx
    )
  );
}

function snapshotRateGame(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${reviewPrelude()}
      (${function () {
        installReviewStubs();
        TechTycoon.events = [];
        var company = createReviewCompany([
          0.05, 0.25, 0.45, 0.65, 0.85,
          0.15, 0.35, 0.55, 0.75, 0.95,
          0.12, 0.32, 0.52, 0.72, 0.92,
        ]);
        var game = createReviewGame();
        company.currentGame = game;
        GameManager.company = company;

        var reviews = Reviews.rateGame(company);

        return JSON.stringify({
          gameScore: game.score,
          trendModifier: game.flags.trendModifier,
          topScore: {
            achievements: company.topScoreAchievements,
            lastTopScore: company.lastTopScore,
            increase: company.lastTopScoreIncrease,
            week: company.lastTopScoreWeek,
            gameSize: company.lastTopScoreGameSize,
            gameFlag: game.flags.topScore || false,
          },
          reviews: reviews,
          events: TechTycoon.events,
        });
      }})()`,
      ctx
    )
  );
}

function snapshotAchievements(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${achievementPrelude()}
      (${function () {
        installAchievementStubs();
        Date.now = function () { return 123456; };

        var catalog = {
          count: Achievements.getAllItems().length,
          ids: Achievements.getAllItems().map(function (item) { return item.id; }),
          fanboyKeyId: Achievements.fanBoy.id,
          widthId: Achievements.getWidthId('fanboy').title,
        };

        Achievements.activate(Achievements.hireSomeoneFamous);
        var manualNew = Achievements.checkForNew(createAchievementCompany()).map(function (item) { return item.id; });

        Achievements.complete(Achievements.hireSomeoneFamous);
        var completedEntry = DataStore.getAchievements().achieved.first(function (entry) {
          return entry.id === 'hireSomeoneFamous';
        });

        return JSON.stringify({
          catalog: catalog,
          analyticsEvents: ghg4.events,
          manualNew: manualNew,
          completedEntry: completedEntry,
          saves: DataStore.saves,
        });
      }})()`,
      ctx
    )
  );
}

function snapshotLocalOnlyAchievements(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${achievementPrelude()}
      (${function () {
        installAchievementStubs();
        Date.now = function () { return 123456; };

        Achievements.complete(Achievements.hireSomeoneFamous);
        var completedEntry = DataStore.getAchievements().achieved.first(function (entry) {
          return entry.id === 'hireSomeoneFamous';
        });

        return JSON.stringify({
          completedEntry: completedEntry,
          saves: DataStore.saves,
          hasSteamResendHook: typeof Achievements.checkForAchievmentsNotCompletedOnSteam === 'function',
          hasSteamAchievedHook: typeof Achievements.achievedOnSteam === 'function',
        });
      }})()`,
      ctx
    )
  );
}

function snapshotAchievementPredicates(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${achievementPrelude()}
      (${function () {
        installAchievementStubs();

        var comboCompany = createAchievementCompany();
        comboCompany.gameLog = [createAchievementGame({ title: 'Combo', score: 8 })];

        var salesCompany = createAchievementCompany();
        salesCompany.gameLog = [
          createAchievementGame({ unitsSold: 500000, flags: {} }),
          createAchievementGame({ unitsSold: 1000000, flags: {} }),
          createAchievementGame({ unitsSold: 10000000, flags: {} }),
        ];

        var staffCompany = createAchievementCompany();
        staffCompany.staff = [
          { sex: 'male', qualityFactor: 0 },
          { sex: 'male', qualityFactor: 1 },
          { sex: 'female', qualityFactor: 2 },
          { sex: 'male', qualityFactor: 0 },
          { sex: 'male', qualityFactor: 0 },
          { sex: 'male', qualityFactor: 0 },
          { sex: 'female', qualityFactor: 0 },
        ];

        var perfectGame = createAchievementGame({
          reviews: [{ score: 10 }, { score: 10 }, { score: 10 }, { score: 10 }],
          flags: {},
          onSale: true,
        });
        var perfectCompany = createAchievementCompany();
        perfectCompany.gameLog = [perfectGame];

        var inceptionTitle = Achievements.finishedGame.title;
        var inceptionTopicId = "Tech Industry Tycoon" === inceptionTitle ? "Tech Industry" : "Game Dev";
        var inceptionCompany = createAchievementCompany();
        inceptionCompany.gameLog = [createAchievementGame({
          title: inceptionTitle,
          genre: GameGenre.Simulation,
          topic: { id: inceptionTopicId, genreWeightings: [1, 1, 1, 1, 1, 1] },
          onSale: true,
        })];

        var versatileCompany = createAchievementCompany();
        versatileCompany.gameLog = [GameGenre.Action, GameGenre.Adventure, GameGenre.RPG, GameGenre.Simulation, GameGenre.Strategy, GameGenre.Shooter].map(function (genre) {
          return createAchievementGame({ genre: genre, score: 7 });
        });
        versatileCompany.gameLog.push(createAchievementGame({ genre: GameGenre.Action, score: 7 }));
        var perfectGameResult = Achievements.perfectGame.isAchieved(perfectCompany);
        perfectGame.reviews = [{ score: 11 }, { score: 11 }, { score: 11 }, { score: 11 }];

        return JSON.stringify({
          goodCombo: Achievements.goodCombo.isAchieved(comboCompany),
          engine100K: Achievements.engine100K.isAchieved({ engines: [{ costs: 100001 }] }),
          engine500K: Achievements.engine500K.isAchieved({ engines: [{ costs: 500001 }] }),
          engine1M: Achievements.engine1M.isAchieved({ engines: [{ costs: 1000001 }] }),
          gold: Achievements.gold.isAchieved(salesCompany),
          platinum: Achievements.platinum.isAchieved(salesCompany),
          diamond: Achievements.diamond.isAchieved(salesCompany),
          professional: Achievements.professional.isAchieved(staffCompany),
          legend: Achievements.legend.isAchieved(staffCompany),
          diversity: Achievements.diversity.isAchieved(staffCompany),
          fullHouse: Achievements.fullHouse.isAchieved(staffCompany),
          piracyLevel2: Achievements.piracyLevel2.isAchieved({ flags: { pirateMode: true }, currentLevel: 2 }),
          perfectGame: perfectGameResult,
          perfectGameFlag: perfectGame.flags.pGAEarned,
          perfectGame11AfterSharedFlag: Achievements.perfectGame11.isAchieved(perfectCompany),
          inception: Achievements.inception.isAchieved(inceptionCompany),
          versatile: Achievements.versatile.isAchieved(versatileCompany),
        });
      }})()`,
      ctx
    )
  );
}

function snapshotMedia(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${mediaPrelude()}
      (${function () {
        installMediaStubs();
        Math.random = function () { return 0.25; };

        var company = createMediaCompany();
        GameManager.company = company;
        Media.TriggerNotifications = [
          {
            id: 'staticTrigger',
            trigger: function () { return true; },
            notification: new Notification({ id: 'staticNotification', header: 'Static', text: 'Static text' }),
          },
          {
            id: 'dynamicTrigger',
            trigger: function () { return true; },
            getNotification: function () { return new Notification({ id: 'dynamicNotification', header: 'Dynamic', text: 'Dynamic text' }); },
          },
          {
            id: 'hiddenTrigger',
            trigger: function () { return true; },
            notification: new Notification({ id: 'hiddenNotification', header: 'Hidden' }),
          },
        ];
        company.triggerNotificationsShown = ['hiddenTrigger'];
        company.currentWeek = General.getWeekFromDateString('1/6/3');
        var newNotifications = Media.getNewNotifications(company);

        var scheduledCompany = createMediaCompany();
        scheduledCompany.currentWeek = General.getWeekFromDateString('1/6/3');
        GameManager.company = scheduledCompany;
        var scheduled = Media.getScheduledNotifications(scheduledCompany);

        var storyCompany = createMediaCompany();
        GameManager.company = storyCompany;
        var firstGameStories = [2.5, 5.6, 8].map(function (score) {
          storyCompany.currentGame = { title: 'First ' + score, score: score };
          return Media.createFirstGameStory(storyCompany);
        });
        var sequelGame = {
          sequelTo: 'original',
          title: 'Sequel',
          score: 8,
          releaseWeek: 30,
          flags: { hasBetterEngineThanSequel: true, sequelsTooClose: true },
        };
        Media.createSequelStory(storyCompany, sequelGame);
        var packGame = {
          sequelTo: 'original',
          title: 'Pack',
          score: 4,
          releaseWeek: 26,
          flags: { sequelsTooClose: true },
        };
        Media.createExtensionPackStory(storyCompany, packGame);
        Media.generateAudienceMismatchStory(storyCompany, { title: 'Mismatch', score: 9 });
        var sameGenreLow = Media.createSameGenreTopicStory(storyCompany, {
          title: 'Repeat',
          score: 6,
          topic: { name: 'Space' },
          genre: { name: 'Action' },
        });
        var sameGenreHigh = Media.createSameGenreTopicStory(storyCompany, {
          title: 'Repeat Good',
          score: 8,
          topic: { name: 'Space' },
          genre: { name: 'Action' },
        });

        var welcomeCompany = createMediaCompany();
        GameManager.company = welcomeCompany;
        GameManager.ghg2 = function () { return true; };
        GameManager.ghg0 = function () { return false; };
        Media.createWelcomeNotifications();

        var officeCompany = createMediaCompany();
        GameManager.company = officeCompany;
        Media.createLevel2Notifications();
        Media.createLevel2OfficeStory();
        Media.createLevel4Notifications();
        Media.enterRndLab(officeCompany);
        Media.enterRndLab(officeCompany);
        Media.enterHwLab(officeCompany);

        var mmoCompany = createMediaCompany();
        GameManager.company = mmoCompany;
        var mmo = {
          id: 'mmo1',
          title: 'Old MMO',
          releaseWeek: 10,
          unitsSold: 200000,
          fansChanged: 1000,
          flags: { isProfitable: false, mmo: true },
        };
        mmoCompany.gameLog = [mmo];
        Media.createMMOEndStory(mmo);
        Media.createConsoleStartStory({ name: 'Box', iconUri: 'box.png', isGoodTech: true, featureFactor: 0.9, successFactor: 1, qF: 0.9 });
        Media.createConsoleEndStory({ name: 'Box', iconUri: 'box.png', version: 2 });
        Media.createFinishGameStories();

        var endCompany = createMediaCompany();
        GameManager.company = endCompany;
        PlatformShim.ISWIN8 = false;
        Media.createEndOfGameStories();
        var nativeEnd = endCompany.notifications.map(function (notification) { return notification.header; });
        endCompany.notifications = [];
        PlatformShim.ISWIN8 = true;
        Media.createEndOfGameStories();
        var win8End = endCompany.notifications.map(function (notification) { return notification.header; });

        return JSON.stringify({
          scheduledCatalog: {
            count: Media.allScheduledStories.length,
            firstIds: Media.allScheduledStories.slice(0, 5).map(function (story) { return story.id; }),
          },
          eta: [
            General.getETADescription('1/1/1', '1/1/4'),
            General.getETADescription('1/1/1', '1/2/1'),
            General.getETADescription('1/1/1', '1/12/1'),
            General.getETADescription('1/10/1', '2/2/1'),
            General.getETADescription('1/1/1', '3/1/1'),
          ],
          triggered: {
            headers: newNotifications.map(function (notification) { return notification.header; }),
            shown: company.triggerNotificationsShown,
          },
          scheduled: {
            ids: scheduledCompany.scheduledStoriesShown,
            headers: scheduled.map(function (notification) { return notification.header; }),
          },
          firstGameStories: firstGameStories,
          storyHeaders: storyCompany.notifications.map(function (notification) { return notification.header; }),
          sameGenreLow: sameGenreLow ? sameGenreLow.header : null,
          sameGenreHigh: sameGenreHigh ? sameGenreHigh.header : null,
          welcome: {
            headers: welcomeCompany.notifications.map(function (notification) { return notification.header; }),
            types: welcomeCompany.notifications.map(function (notification) { return notification.type || null; }),
          },
          office: {
            headers: officeCompany.notifications.map(function (notification) { return notification.header; }),
            flags: officeCompany.flags,
            tutorialCalls: Tutorial.calls,
            largeContractDelay: GameManager.largeContractDelay,
          },
          endStories: {
            headers: mmoCompany.notifications.map(function (notification) { return notification.header; }),
            fanAdjustments: mmoCompany.notifications.map(function (notification) { return notification.fanAdjustment || 0; }),
          },
          endOfGame: {
            native: nativeEnd,
            win8: win8End,
          },
        });
      }})()`,
      ctx
    )
  );
}

function createSalesGlobals() {
  return {
    GameFlags: { ghg6: false, G782: false },
    LOGWEEKSALES: true,
    GameGenre: {
      getGenreWeighting() {
        return 1;
      },
    },
    GameManager: {
      flags: { gameLengthModifier: 1 },
      company: null,
      getUniqueSalesRank(rank) {
        return rank;
      },
    },
    General: {
      getWeekFromDateString: weekFromDateString,
    },
    Platforms: {
      getPlatformsOnMarket() {
        return [];
      },
      getMarketSizeForWeek() {
        return 1000000;
      },
      getTotalMarketSizePercent() {
        return 10;
      },
    },
    Research: { sdk: { id: 'SDK' } },
    UI: createUiStub(),
    Notification: TestNotification,
    NotificationType: {
      AutoPopup: 'AutoPopup',
      CompanyMilestones: 'CompanyMilestones',
      SalesReports: 'SalesReports',
    },
    Tutorial: {
      firstSales() {},
      mmoOnSale() {},
    },
    TechTycoon: {
      eventKeys: { gameplay: { salesCalculated: 'salesCalculated' } },
      fire() {},
    },
  };
}

function salesPrelude() {
  return `
    function installSalesStubs() {
      GameManager.flags = { gameLengthModifier: 1 };
      GameManager.getUniqueSalesRank = function (rank) { return rank; };
      General.getWeekFromDateString = function (value) {
        var parts = String(value).split('/').map(function (part) { return Number(part); });
        if (parts.length !== 3 || parts.some(function (part) { return isNaN(part); })) return 0;
        return (parts[0] - 1) * 48 + (parts[1] - 1) * 4 + (parts[2] - 1);
      };
      GameGenre.getGenreWeighting = function () { return 1; };
      UI.calls = [];
      UI.addSalesCard = function () { this.calls.push(['addSalesCard'].concat(Array.prototype.slice.call(arguments))); };
      UI.updateSalesCard = function () { this.calls.push(['updateSalesCard'].concat(Array.prototype.slice.call(arguments))); };
      UI.removeSalesCard = function () { this.calls.push(['removeSalesCard'].concat(Array.prototype.slice.call(arguments))); };
      UI.updateMaintenanceCard = function (platform) { this.calls.push(['updateMaintenanceCard', platform.id]); };
      UI.removeMaintenanceCard = function (platform, animate) { this.calls.push(['removeMaintenanceCard', platform.id, animate]); };
      UI.getLongNumberString = function (value) { return String(value); };
      UI.getRandomMaleFirstName = function () { return 'Alex'; };
      UI.getRandomFemaleFirstName = function () { return 'Sam'; };
      Tutorial.firstSales = function () {};
      Tutorial.mmoOnSale = function () {};
    }

    function createSalesCompany(sequence, year) {
      sequence = sequence || [0.5];
      var index = 0;
      return {
        name: 'Studio',
        flags: {},
        staff: [{ name: 'Boss' }],
        notifications: [],
        cashLog: [],
        fanLog: [],
        fans: 0,
        currentWeek: 0,
        currentLevel: 2,
        gameLog: [],
        licencedPlatforms: [],
        getRandom: function () {
          var value = sequence[index % sequence.length];
          index++;
          return value;
        },
        getCurrentDate: function () {
          return { year: year || 10, month: 1, week: 1 };
        },
        isLaterOrEqualThan: function () {
          return true;
        },
        adjustCash: function (amount, label) {
          this.cashLog.push({ amount: amount, label: label });
        },
        adjustFans: function (amount) {
          this.fans += amount;
          this.fanLog.push(amount);
        },
        getGameById: function (id) {
          return this.gameLog.first(function (game) { return game.id === id; });
        },
      };
    }

    function createSalesGame(overrides) {
      var game = {
        id: 'game',
        title: 'Game',
        gameSize: 'small',
        score: 7,
        topic: { genreWeightings: [1, 1, 1, 1, 1, 1] },
        genre: { id: 'Action', name: 'Action' },
        secondGenre: null,
        platforms: [{ id: 'PC' }],
        features: [],
        flags: {},
        salesCashLog: [],
        maintenanceLog: [],
        releaseWeek: 0,
        soldOut: false,
        currentSalesCash: 0,
        totalSalesCash: 0,
        fansChangeTarget: 0,
        fansChanged: 0,
        unitsSold: 0,
        revenue: 0,
        costs: 0,
        currentSalesRank: -1,
        initialSalesRank: -1,
        getSalesAnomaly: function () {
          return this.salesAnomaly || 0;
        },
      };
      for (var key in overrides || {}) game[key] = overrides[key];
      return game;
    }

    function snapshotPiracy(result, game) {
      if (!result) return null;
      return {
        piracyFactor: result.piracyFactor,
        hasDrm: result.hasDrm || false,
        drmStrength: game.flags.drmStrength,
      };
    }

    function snapshotSoldGame(game, company) {
      return {
        currentSalesCash: game.currentSalesCash,
        totalSalesCash: game.totalSalesCash,
        unitsSold: game.unitsSold,
        revenue: game.revenue,
        costs: game.costs,
        nextSalesCash: game.nextSalesCash,
        nextSalesRank: game.nextSalesRank,
        nextfansChange: game.nextfansChange,
        currentSalesRank: game.currentSalesRank,
        firstSales: game.firstSales,
        salesCashLog: game.salesCashLog.slice(),
        cashLog: company.cashLog.slice(),
        fans: company.fans,
      };
    }
  `;
}

function createReviewGlobals() {
  return {
    GameManager: {
      company: null,
      eventKeys: { gameplay: { beforeGameReview: 'beforeGameReview', afterGameReview: 'afterGameReview' } },
    },
    TechTycoon: {
      events: [],
      fire(target, eventKey) {
        this.events.push(eventKey);
      },
    },
    General: {
      getGameSizeDurationFactor(size) {
        return size === 'medium' ? 2 : size === 'large' ? 3 : size === 'aaa' ? 6 : 1;
      },
      getMultiPlatformDurationFactor(game) {
        return game.platforms.length > 1 ? 1.2 : 1;
      },
      getGameSizePointsFactor(game) {
        return game.gameSize === 'medium' ? 1.2 : game.gameSize === 'large' ? 1.4 : game.gameSize === 'aaa' ? 1.8 : 1;
      },
      getAudienceWeighting(weightings, audience) {
        return weightings[audience === 'young' ? 0 : audience === 'mature' ? 2 : 1];
      },
      getAudienceLabel(audience) {
        return audience;
      },
      getOptimalTeamSize() {
        return 2;
      },
    },
    Missions: {
      BASE_DURATION: 1800,
      getAllMissions() {
        return [
          { id: 'Engine', name: 'Engine', missionType: 'dev', genreWeighting: 1 },
          { id: 'Gameplay', name: 'Gameplay', missionType: 'dev', genreWeighting: 1 },
          { id: 'Story', name: 'Story', missionType: 'dev', genreWeighting: 0.6 },
        ];
      },
      getGenreWeighting(mission) {
        return mission.genreWeighting === undefined ? 1 : mission.genreWeighting;
      },
      getMissionWithId(id) {
        return this.getAllMissions().first(function (mission) { return mission.id === id; }) || { id: id, name: id };
      },
    },
    Platforms: {
      getGenreWeighting(platforms) {
        return platforms.average(function (platform) {
          return platform.genreFactor === undefined ? 1 : platform.genreFactor;
        });
      },
      getNormGenreWeighting(weightings) {
        return weightings && weightings.length ? weightings[0] : 1;
      },
      getPlatformsAudienceWeighting(weightings, audience) {
        return weightings[audience === 'young' ? 0 : audience === 'mature' ? 2 : 1];
      },
    },
    GameTrends: {
      getCurrentTrendFactor() {
        return 1.1;
      },
    },
    Media: {
      createExtensionPackStory() {},
      createSequelStory() {},
    },
  };
}

function createAchievementGlobals() {
  return {
    GameFlags: { ghg6: false, IS_STEAM: false },
    GameManager: {
      flags: { achievementsDisabled: false },
      ghg2() {
        return false;
      },
    },
    DataStore: {
      store: { achieved: [{ id: 'supporter', time: 1, s: true }] },
      values: {},
      saves: 0,
      getAchievements() {
        return this.store;
      },
      getValue(key) {
        return this.values[key];
      },
      setValue(key, value) {
        this.values[key] = value;
      },
      saveSettings() {
        this.saves++;
      },
    },
    Steam: null,
    ghg4: {
      events: [],
      ghg5(name, data) {
        this.events.push({ name: name, id: data.id });
      },
    },
    Logger: { LogInfo() {} },
  };
}

function reviewPrelude() {
  return `
    function installReviewStubs() {
      GameManager.eventKeys = { gameplay: { beforeGameReview: 'beforeGameReview', afterGameReview: 'afterGameReview' } };
      TechTycoon.eventKeys = { gameplay: { beforeGameReview: 'beforeGameReview', afterGameReview: 'afterGameReview' } };
      TechTycoon.events = [];
      TechTycoon.fire = function (target, eventKey) { this.events.push(eventKey); };
      General.getGameSizeDurationFactor = function (size) {
        return size === 'medium' ? 2 : size === 'large' ? 3 : size === 'aaa' ? 6 : 1;
      };
      General.getMultiPlatformDurationFactor = function (game) {
        return game.platforms.length > 1 ? 1.2 : 1;
      };
      General.getGameSizePointsFactor = function (game) {
        return game.gameSize === 'medium' ? 1.2 : game.gameSize === 'large' ? 1.4 : game.gameSize === 'aaa' ? 1.8 : 1;
      };
      General.getAudienceWeighting = function (weightings, audience) {
        return weightings[audience === 'young' ? 0 : audience === 'mature' ? 2 : 1];
      };
      General.getAudienceLabel = function (audience) { return audience; };
      General.getOptimalTeamSize = function () { return 2; };
      Missions.BASE_DURATION = 1800;
      Missions.getAllMissions = function () {
        return [
          { id: 'Engine', name: 'Engine', missionType: 'dev', genreWeighting: 1 },
          { id: 'Gameplay', name: 'Gameplay', missionType: 'dev', genreWeighting: 1 },
          { id: 'Story', name: 'Story', missionType: 'dev', genreWeighting: 0.6 },
        ];
      };
      Missions.getGenreWeighting = function (mission) {
        return mission.genreWeighting === undefined ? 1 : mission.genreWeighting;
      };
      Missions.getMissionWithId = function (id) {
        return this.getAllMissions().first(function (mission) { return mission.id === id; }) || { id: id, name: id };
      };
      Platforms.getGenreWeighting = function (platforms) {
        return platforms.average(function (platform) {
          return platform.genreFactor === undefined ? 1 : platform.genreFactor;
        });
      };
      Platforms.getNormGenreWeighting = function (weightings) {
        return weightings && weightings.length ? weightings[0] : 1;
      };
      Platforms.getPlatformsAudienceWeighting = function (weightings, audience) {
        return weightings[audience === 'young' ? 0 : audience === 'mature' ? 2 : 1];
      };
      GameTrends.getCurrentTrendFactor = function () { return 1.1; };
      Media.createExtensionPackStory = function () {};
      Media.createSequelStory = function () {};
    }

    function createReviewCompany(sequence) {
      sequence = sequence || [0.5];
      var index = 0;
      return {
        name: 'Studio',
        currentWeek: 60,
        currentLevel: 2,
        fans: 500000,
        topScoreAchievements: 0,
        lastTopScore: 20,
        lastTopScoreIncrease: 4,
        previousTopScore: 20,
        lastTopScoreWeek: 30,
        lastTopScoreGameSize: 'small',
        staff: [
          { id: 0, flags: { gamesContributed: 10, expert: 'Engine' } },
          { id: 1, flags: { gamesContributed: 3, expert: 'Gameplay' } },
        ],
        gameLog: [],
        getRandom: function () {
          var value = sequence[index % sequence.length];
          index++;
          return value;
        },
        getCurrentDate: function () {
          return { year: 10, month: 1, week: 1 };
        },
        getGameById: function (id) {
          return this.gameLog.first(function (game) { return game.id === id; });
        },
      };
    }

    function createReviewGame() {
      return {
        id: 'new',
        title: 'Space Quest',
        gameSize: 'small',
        targetAudience: 'everyone',
        genre: GameGenre.Action,
        secondGenre: null,
        topic: { id: 'Space', name: 'Space', genreWeightings: [1, 1, 1, 1, 1, 1], audienceWeightings: [1, 1, 1] },
        platforms: [{ id: 'PC', name: 'PC', techLevel: 2, genreFactor: 1, genreWeightings: [1], audienceWeightings: [1, 1, 1] }],
        featureLog: [
          { id: 'Engine', missionType: 'mission', duration: 2200, genreWeighting: 1 },
          { id: 'Gameplay', missionType: 'mission', duration: 2200, genreWeighting: 1 },
          { id: 'Story', missionType: 'mission', duration: 200, genreWeighting: 0.6 },
        ],
        flags: {
          featureResponsibility: { Engine: 0, Gameplay: 1 },
          staffContribution: { 0: 50, 1: 50 },
          techLevel: 2,
          hasCustomName: true,
        },
        technologyPoints: 30,
        designPoints: 30,
        bugs: 0,
        getRatioWorked: function () { return 1; },
        getGenreDisplayName: function () { return this.genre.name; },
      };
    }
  `;
}

function achievementPrelude() {
  return `
    function installAchievementStubs() {
      DataStore.store = { achieved: [{ id: 'supporter', time: 1, s: true }] };
      DataStore.values = {};
      DataStore.saves = 0;
      ghg4.events = [];
      GameManager.flags = { achievementsDisabled: false };
      GameManager.ghg2 = function () { return false; };
    }

    function createAchievementCompany() {
      return {
        name: 'Studio',
        flags: {},
        currentLevel: 2,
        topScoreAchievements: 3,
        engines: [],
        staff: [{ sex: 'male', qualityFactor: 0 }],
        gameLog: [],
      };
    }

    function createAchievementGame(overrides) {
      var game = {
        title: 'Game',
        genre: GameGenre.Action,
        secondGenre: null,
        topic: { id: 'Space', name: 'Space', genreWeightings: [1, 1, 1, 1, 1, 1] },
        flags: {},
        unitsSold: 0,
        score: 8,
        reviews: [{ score: 8 }],
        onSale: true,
        soldOut: false,
        isOnSale: function () { return this.onSale; },
      };
      for (var key in overrides || {}) game[key] = overrides[key];
      return game;
    }
  `;
}

function createMediaGlobals() {
  return {
    GameManager: {
      flags: { gameLengthModifier: 1 },
      company: null,
      ghg0() {
        return false;
      },
      ghg2() {
        return false;
      },
      enableLargeContracts(delay) {
        this.largeContractDelay = delay;
      },
    },
    General: {
      getWeekFromDateString: weekFromDateString,
    },
    UI: {
      getLongNumberString(value) {
        return String(value);
      },
    },
    Notification: TestNotification,
    NotificationType: {
      AutoPopup: 'AutoPopup',
      CompanyMilestones: 'CompanyMilestones',
      IndustryNews: 'IndustryNews',
      SalesReports: 'SalesReports',
    },
    Tutorial: {
      calls: [],
      designSpecialist(delay) {
        this.calls.push(['designSpecialist', delay]);
      },
      rndLab(delay) {
        this.calls.push(['rndLab', delay]);
      },
      getClickVerb() {
        return 'click';
      },
    },
    DecisionNotifications: {
      endOfGame1: {
        getNotification() {
          return new TestNotification({ header: 'Win8' });
        },
      },
      endOfGameNative: {
        getNotification() {
          return new TestNotification({ header: 'Native' });
        },
      },
    },
    PlatformShim: { ISWIN8: false },
  };
}

function mediaPrelude() {
  return `
    function installMediaStubs() {
      General.getWeekFromDateString = function (value) {
        var parts = String(value).split('/').map(function (part) { return Number(part); });
        if (parts.length !== 3 || parts.some(function (part) { return isNaN(part); })) return 0;
        return (parts[0] - 1) * 48 + (parts[1] - 1) * 4 + (parts[2] - 1);
      };
      GameManager.flags = { gameLengthModifier: 1 };
      GameManager.ghg0 = function () { return false; };
      GameManager.ghg2 = function () { return false; };
      GameManager.enableLargeContracts = function (delay) { this.largeContractDelay = delay; };
      UI.getLongNumberString = function (value) { return String(value); };
      Tutorial.calls = [];
      Tutorial.designSpecialist = function (delay) { this.calls.push(['designSpecialist', delay]); };
      Tutorial.rndLab = function (delay) { this.calls.push(['rndLab', delay]); };
      Tutorial.getClickVerb = function () { return 'click'; };
      PlatformShim.ISWIN8 = false;
    }

    function createMediaCompany() {
      return {
        name: 'Studio',
        staff: [{ name: 'Boss' }, { name: 'Designer', designFactor: 0.9 }],
        notifications: [],
        triggerNotificationsShown: [],
        scheduledStoriesShown: [],
        flags: {},
        currentWeek: 0,
        currentGame: { title: 'Game', score: 8 },
        gameLog: [
          { id: 'original', title: 'Original', releaseWeek: 20, fansChanged: 200 },
          { id: 'hit', title: 'Hit', releaseWeek: 10, fansChanged: 500 },
        ],
        getRandom: function () { return 0.25; },
        getDate: function (week) {
          return {
            year: Math.floor(week / 48) + 1,
            month: Math.floor(week % 48 / 4) + 1,
            week: week % 4 + 1,
          };
        },
        getGameById: function (id) {
          return this.gameLog.first(function (game) { return game.id === id; });
        },
        getLatestCustomConsole: function () {
          return { name: 'StudioBox' };
        },
        getBestSeller: function () {
          return { title: 'Hit' };
        },
      };
    }
  `;
}

function TestNotification(header, text, buttonText, weeksUntilFired, options) {
  if (header && typeof header === 'object' && !Array.isArray(header)) {
    Object.assign(this, header);
    return;
  }

  this.header = header;
  this.text = text;
  if (buttonText && typeof buttonText === 'object' && !Array.isArray(buttonText)) {
    Object.assign(this, buttonText);
    return;
  }
  this.buttonText = buttonText;
  if (weeksUntilFired && typeof weeksUntilFired === 'object' && !Array.isArray(weeksUntilFired)) {
    Object.assign(this, weeksUntilFired);
    return;
  }
  this.weeksUntilFired = weeksUntilFired;
  if (options) Object.assign(this, options);
}

TestNotification.prototype.setFlag = function (key, value) {
  this.flags = this.flags || {};
  this.flags[key] = value;
};

TestNotification.prototype.adjustFans = function (amount) {
  this.fanAdjustment = amount;
};

function createUiStub() {
  return {
    calls: [],
    addSalesCard(...args) {
      this.calls.push(['addSalesCard', ...args]);
    },
    updateSalesCard(...args) {
      this.calls.push(['updateSalesCard', ...args]);
    },
    removeSalesCard(...args) {
      this.calls.push(['removeSalesCard', ...args]);
    },
    updateMaintenanceCard(platform) {
      this.calls.push(['updateMaintenanceCard', platform.id]);
    },
    removeMaintenanceCard(platform, animate) {
      this.calls.push(['removeMaintenanceCard', platform.id, animate]);
    },
    getLongNumberString(value) {
      return String(value);
    },
    getRandomMaleFirstName() {
      return 'Alex';
    },
    getRandomFemaleFirstName() {
      return 'Sam';
    },
  };
}

function weekFromDateString(value) {
  const parts = String(value).split('/').map((part) => Number(part));
  if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) return 0;
  return (parts[0] - 1) * 48 + (parts[1] - 1) * 4 + (parts[2] - 1);
}
