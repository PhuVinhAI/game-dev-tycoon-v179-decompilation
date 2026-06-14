import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { loadMonolithRuntime, loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Layer 2 P3 parity: lightweight models', () => {
  const runtimes = getRuntimePairManual({
    refactorPaths: ['src/domain/models/booth.js'],
    monolithModules: ['Booth'],
  });

  it.each(runtimes)('$name keeps Booth constructor fields in sync', ({ ctx }) => {
    const booth = new ctx.Booth(
      3,
      'Large Booth',
      0.75,
      'A large exhibition booth.',
      500000,
      './floor.png',
      './bg.png',
      './fg.png'
    );

    expect(snapshotBooth(booth)).toEqual({
      id: 3,
      name: 'Large Booth',
      standFactor: 0.75,
      description: 'A large exhibition booth.',
      cost: 500000,
      floorImage: './floor.png',
      bgImage: './bg.png',
      fgImage: './fg.png',
    });
  });
});

describe('Layer 2 P3 parity: Notification model', () => {
  const runtimes = getRuntimePairManual({
    refactorPaths: ['src/domain/models/notification.js'],
    monolithModules: ['NotificationType'],
  });

  it('keeps constructor overloads, sidebar inference, splitting, and actions in sync', () => {
    const snapshots = runtimes.map(({ ctx }) => snapshotNotificationModel(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0].enumKeys).toContain('PlatformNews');
    expect(snapshots[0].plain).toMatchObject({
      header: 'Header',
      text: 'Body',
      buttonText: 'Go',
      weeksUntilFired: 2,
      type: 'GameReports',
      sidebar: true,
      preview: 'preview.png',
    });
    expect(snapshots[0].optionAtButton).toMatchObject({
      buttonText: 'OK',
      weeksUntilFired: 5,
      type: 'SalesReports',
      preview: 'image.png',
    });
    expect(snapshots[0].inferred).toEqual({
      auto: 'AutoPopup',
      platform: 'PlatformNews',
      industry: 'IndustryNews',
      events: 'Events',
      explicit: 'NewResearchAvailable',
      defaultType: 'Others',
    });
    expect(snapshots[0].sidebar).toMatchObject({
      auto: false,
      sales: true,
      events: false,
      platform: true,
      saved: 1,
    });
    expect(snapshots[0].split.map((page) => [page.text, page.buttonText, page.sourceId, page.options])).toEqual([
      ['One', 'A', null, null],
      ['Two', 'B', null, null],
      ['Three', 'C', 'source', ['Yes', 'No']],
    ]);
    expect(snapshots[0].company).toMatchObject({
      cash: 100,
      fans: 5,
      hype: 3,
      flags: { flag: true },
    });
    expect(snapshots[0].achievements).toEqual(['ach1']);
  });
});

describe('Layer 2 P3 parity: General pure helpers', () => {
  const runtimes = getRuntimePairManual({
    refactorPaths: [
      'src/boot/game-flags.js',
      'src/domain/models/game-genre.js',
      'src/domain/simulation/general.js',
    ],
    monolithModules: ['GameFlags', 'GameGenre', 'LOGWEEKSALES'],
  });

  it('keeps date, cost, label, size, and duration helpers in sync', () => {
    const snapshots = runtimes.map(({ ctx }) => snapshotGeneralHelpers(ctx));
    const commonSnapshots = snapshots.map(({ availableGenres, ...snapshot }) => snapshot);

    expect(commonSnapshots[0]).toEqual(commonSnapshots[1]);
    expect(snapshots[0].weeks).toEqual([59, 118, 0]);
    expect(snapshots[0].monthlyCosts).toEqual([9000, 28600, 64000]);
    expect(snapshots[0].durationFactors).toEqual([1, 2, 3, 6, 1]);
    expect(snapshots[0].pointsFactors).toEqual([1, 1.2, 1.4, 1.8, 1]);
    expect(snapshots[0].availableGenres.launch).toEqual([
      'Action',
      'Adventure',
      'RPG',
      'Simulation',
      'Strategy',
      'Shooter',
    ]);
    expect(snapshots[0].availableGenres.casualEra).toContain('Casual');
    expect(snapshots[0].availableGenres.casualEra).not.toContain('BattleRoyale');
    expect(snapshots[0].availableGenres.battleRoyaleEra).toContain('BattleRoyale');
    expect(snapshots[0].labels).toMatchObject({
      sizes: ['AAA', 'large', 'medium', 'small'],
      audiences: ['Young', 'Everyone', 'Mature'],
      shortAudiences: ['Y', 'E', 'M'],
    });
    expect(snapshots[0].unknownAudienceError).toMatchObject({
      name: 'ReferenceError',
      message: 'genre is not defined',
    });
    expect(snapshots[0].optimalTeam).toEqual([1, 3, 5, 6]);
    expect(snapshots[0].basePoints).toEqual([2, 6, 8.5, 40]);
  });
});

describe('Layer 2 P3 parity: GameTrends', () => {
  const runtimes = getRuntimePairManual({
    refactorPaths: ['src/domain/models/game-genre.js', 'src/domain/simulation/game-trends.js'],
    monolithModules: ['GameGenre', 'GameTrends'],
  });

  it('keeps trend factors and deterministic trend rollover in sync', () => {
    const snapshots = runtimes.map(({ ctx }) => snapshotGameTrends(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0].factors).toEqual({
      genreMatch: 1.2,
      genreMiss: 1,
      newTopic: 1.2,
      oldTopic: 1,
      audienceMatch: 1.2,
      strangePerfect: 0.85,
      strangeGood: 1.1,
      strangeOk: 1.2,
      strangeBad: 1.4,
    });
    expect(snapshots[0].rolled.currentTrend).toMatchObject({
      type: 'genre',
      genre: 'Action',
      label: 'Popular genre: Action',
    });
    expect(snapshots[0].rolled.expireBy).toBe(61000);
    expect(snapshots[0].normalized.currentTrend).toBeNull();
  });
});

describe('Layer 2 P3 parity: large model save/load helpers', () => {
  const runtimes = getRuntimePairManual({
    refactorPaths: [
      'src/domain/models/booth.js',
      'src/domain/models/game-state.js',
      'src/domain/models/game-genre.js',
      'src/domain/models/character.js',
      'src/domain/models/game.js',
      'src/domain/workstation/workstation-service.js',
      'src/domain/models/company.js',
    ],
    monolithModules: ['Booth', 'GameState', 'GameGenre', 'SPAWN_POINTS_DURATION', 'Game', 'Company'],
  });

  it('keeps Character constructor, save/load, stat, boost, and vacation helpers in sync', () => {
    const snapshots = runtimes.map(({ ctx }) => snapshotCharacterModel(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0].saved).toMatchObject({
      id: 2,
      state: 'Idle',
      name: 'Dev',
      dF: 0.7,
      tF: 0.8,
      speedF: 0.9,
      qualityF: 0.6,
      researchF: 0.5,
      salary: 12345,
      visual: { owner: 2, saved: true },
      sex: 'female',
      dLeft: 1,
      tLeft: 2,
      rLeft: 3,
    });
    expect(snapshots[0].skills).toEqual({
      levelF: 5,
      level: 5,
      research: 250,
      design: 350,
      technology: 400,
      speed: 450,
      quality: 0.8999999999999999,
    });
    expect(snapshots[0].orientation).toEqual({ level1: 'NW', level2slot2: 'SE', level4slot5: 'NW' });
    expect(snapshots[0].boost).toEqual({ off: 1, onLevel2: 1.75, recharge: 1, efficiency: 1 });
    expect(snapshots[0].vacation).toMatchObject({
      state: 'Vacation',
      working: false,
      currentFeature: null,
      currentResearch: null,
      nextVacation: 55000,
      relaxGained: 0,
      needsVacation: false,
      left: [0, 0, 0],
    });
  });

  it('keeps Game constructor, save/load, sales flags, and post-mortem helpers in sync', () => {
    const snapshots = runtimes.map(({ ctx }) => snapshotGameModel(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0].constructor).toEqual({
      id: 'guid-1',
      hypePoints: 90,
      companyConferenceHype: 30,
      state: 0,
      gameSize: 'small',
      targetAudience: 'everyone',
    });
    expect(snapshots[0].saved).toMatchObject({
      title: 'Space Quest',
      genre: 'Action',
      secondGenre: 'RPG',
      topic: 'Space',
      platforms: [{ id: 'PC' }, { id: 'CustomBox' }],
      gameSize: 'medium',
      targetAudience: 'young',
      currentSales: 200,
      totalSales: 500,
      amountSold: 42,
      nextSR: 12,
      nFC: 4,
      nS: 99,
      so: false,
    });
    expect(snapshots[0].loaded).toMatchObject({
      title: 'Space Quest',
      genre: 'Action',
      secondGenre: 'RPG',
      topic: 'Space',
      platforms: ['PC', 'CustomBox'],
      engine: 'engine1',
      features: ['FeatureA'],
      featureLog: ['FeatureA'],
      unitPrice: 11,
      soldOut: false,
      revenue: 462,
    });
    expect(snapshots[0].helpers).toMatchObject({
      isOnSale: true,
      genreName: 'Action-RPG',
      ratioWorked: 0.25,
      staffSmall: false,
      staffMedium: true,
      canPostMortem: true,
      inferredSoldOut: true,
    });
  });

  it('keeps Company constructor, capability helpers, date math, save, and load in sync', () => {
    const snapshots = runtimes.map(({ ctx }) => snapshotCompanyModel(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0].constructor).toMatchObject({
      name: 'Studio',
      boothIds: [1, 2, 3, 4],
      staff: [{ id: 0, name: 'Player', slot: 0 }],
      maxStaff: 1,
      currentLevel: 1,
    });
    expect(snapshots[0].dates).toEqual({
      current: { year: 2, month: 2, week: 2 },
      absolute: { year: 3, month: 1, week: 1 },
      staticDate: { year: 3, month: 1, week: 1 },
    });
    expect(snapshots[0].capabilities).toMatchObject({
      engine: true,
      medium: true,
      large: true,
      aaa: true,
      multiGenre: true,
      multiPlatform: true,
      mmo: true,
      targetAudience: true,
      mmoInSale: true,
      currentlyDeveloping: true,
      progressBetween: true,
      later: true,
      earlier: true,
    });
    expect(snapshots[0].collections).toMatchObject({
      topicSports: true,
      gameById: 'mmo1',
      possibleSequels: ['sequel1', 'mmo1', 'packCandidate'],
      possiblePacks: ['mmo1'],
      bestSeller: 'mmo1',
      latestConsole: 'CustomBox2',
    });
    expect(snapshots[0].mutations).toMatchObject({
      fansChangeAfterLoss: -10,
      cash: 1250,
      cashLog: [{ amount: 250, label: 'bonus' }],
      hype: 7,
      newGameTitle: 'Game #5',
      nextGameHypeBonus: 0,
      staffWorkload: 0,
      featureResponsibility: { Engine: 0 },
    });
    expect(snapshots[0].loaded).toMatchObject({
      uid: 'loaded-uid',
      name: 'Loaded Studio',
      currentGame: 'Loaded Game',
      gameLog: ['Loaded Game'],
      staff: ['Loaded Dev'],
      topics: ['Space'],
      engines: ['engine1'],
      researchCompleted: ['CustomEngine', 'BigProject'],
      seed: 42,
      randomCalled: 2,
    });
  });
});

function getRuntimePairManual({ refactorPaths, monolithModules, extraGlobals }) {
  return [
    { name: 'refactor', ctx: loadRefactorRuntime(refactorPaths, extraGlobals) },
    { name: 'monolith', ctx: loadMonolithRuntime(monolithModules, extraGlobals) },
  ];
}

function snapshotBooth(booth) {
  return {
    id: booth.id,
    name: booth.name,
    standFactor: booth.standFactor,
    description: booth.description,
    cost: booth.cost,
    floorImage: booth.floorImage,
    bgImage: booth.bgImage,
    fgImage: booth.fgImage,
  };
}

function snapshotNotificationModel(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${largeModelPrelude()}
      (${function () {
        GameManager = {
          nextId: 0,
          getGUID: function () {
            this.nextId++;
            return 'guid-' + this.nextId;
          },
        };
        var messageSettings = { IndustryNews: true, Events: false };
        DataStore = {
          saved: 0,
          getMessageSettings: function () {
            return messageSettings;
          },
          saveSettings: function () {
            this.saved++;
          },
        };
        Media = {
          platformNewsHeadline: 'Platform News',
          industryNewsHeadline: 'Industry News',
        };
        Achievements = {
          activated: [],
          getWidthId: function (id) {
            return { id: id };
          },
          activate: function (achievement) {
            this.activated.push(achievement.id);
          },
        };
        GameFlags = { ghg6: false };

        function snap(notification) {
          return {
            header: notification.header || null,
            text: notification.text || null,
            buttonText: notification.buttonText,
            weeksUntilFired: notification.weeksUntilFired,
            type: notification.type || null,
            image: notification.image || null,
            previewImage: notification.previewImage || null,
            options: notification.options || null,
            sourceId: notification.sourceId || null,
            inferred: notification.getInferredType(),
            sidebar: notification.shouldShowInSidebar(),
            preview: notification.getNotificationPreviewImage(),
          };
        }

        var plain = new Notification('Header', 'Body', 'Go', 2, {
          type: NotificationType.GameReports,
          previewImage: 'preview.png',
        });
        var optionAtButton = new Notification('Header', 'Body', {
          type: NotificationType.SalesReports,
          image: 'image.png',
        }, 5);
        var optionAtWeeks = new Notification('Header', 'Body', 'Next', {
          type: NotificationType.NewResearchAvailable,
        });
        var fromObject = new Notification({
          header: 'Saved',
          text: 'Object body',
          options: ['A', 'B'],
          weeksUntilFired: 3,
        });
        var splitSource = new Notification({
          header: 'Split',
          text: 'One{n}Two{n}Three',
          buttonText: ['A', 'B', 'C'],
          image: ['i1', 'i2'],
          sourceId: 'source',
          options: ['Yes', 'No'],
        });
        var split = splitSource.split();
        var action = new Notification('Action', 'Body');
        action.adjustCash(100, 'label');
        action.adjustFans(5);
        action.adjustHype(3);
        action.setFlag('flag', true);
        action.activateAchievement({ id: 'ach1' });
        var company = {
          flags: {},
          cash: 0,
          fans: 0,
          hype: 0,
          cashLog: [],
          adjustCash: function (amount, label) {
            this.cash += amount;
            this.cashLog.push({ amount: amount, label: label });
          },
          adjustFans: function (amount) {
            this.fans += amount;
          },
          adjustHype: function (amount) {
            this.hype += amount;
          },
        };
        action.applyActions(company);
        Notification.setShouldShowInSideBar(NotificationType.PlatformNews, true);

        return JSON.stringify({
          enumKeys: Object.keys(NotificationType),
          display: NotificationTypeDisplayString.PlatformNews,
          plain: snap(plain),
          optionAtButton: snap(optionAtButton),
          optionAtWeeks: snap(optionAtWeeks),
          fromObject: snap(fromObject),
          loaded: snap(Notification.load(fromObject.save())),
          inferred: {
            auto: new Notification('{BoothPicker}').getInferredType(),
            platform: new Notification(Media.platformNewsHeadline).getInferredType(),
            industry: new Notification('News').getInferredType(),
            events: new Notification({ header: 'Choice', options: ['A', 'B'] }).getInferredType(),
            explicit: new Notification({
              header: 'Explicit',
              type: NotificationType.NewResearchAvailable,
            }).getInferredType(),
            defaultType: new Notification('Plain').getInferredType(),
          },
          sidebar: {
            auto: Notification.shouldShowInSideBar(NotificationType.AutoPopup),
            sales: Notification.shouldShowInSideBar(NotificationType.SalesReports),
            events: Notification.shouldShowInSideBar(NotificationType.Events),
            platform: Notification.shouldShowInSideBar(NotificationType.PlatformNews),
            saved: DataStore.saved,
            settings: messageSettings,
          },
          preview: {
            explicitPreview: plain.getNotificationPreviewImage(),
            explicitImage: optionAtButton.getNotificationPreviewImage(),
            news: new Notification('News').getNotificationPreviewImage(),
            research: new Notification({
              header: 'Research',
              type: NotificationType.NewResearchAvailable,
            }).getNotificationPreviewImage(),
          },
          split: split.map(snap),
          actions: action.actions,
          company: company,
          achievements: Achievements.activated,
        });
      }})()`,
      ctx
    )
  );
}

function snapshotGeneralHelpers(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${largeModelPrelude()}
      (${function () {
        GameManager = {
          flags: { gameLengthModifier: 2 },
          SECONDS_PER_WEEK: 1,
          getCurrentGameProgress: function () {
            return 0.5;
          },
        };
        Research = {
          getAllItems: function () {
            return [
              { id: 'FeatureA', duration: 100 },
              { id: 'FeatureB', duration: 200 },
            ];
          },
          getDuration: function (feature) {
            return feature.duration;
          },
        };
        Missions = {
          BASE_DURATION: 1800,
          PREP_DURATION: 600,
          FINISH_DURATION: 900,
          getAllMissions: function () {
            return [
              { id: 'Engine', missionType: 'dev', percentage: 30 },
              { id: 'Preparation', missionType: 'preparation' },
              { id: 'BugFixing', missionType: 'BugFixing' },
            ];
          },
        };

        function errorSnapshot(fn) {
          try {
            fn();
            return null;
          } catch (error) {
            return {
              name: error && error.name ? error.name : typeof error,
              message: error && error.message ? error.message : String(error),
            };
          }
        }

        var onePlatformGame = {
          gameSize: 'small',
          flags: { techLevel: 0 },
          platforms: [{ id: 'PC' }],
        };
        var optimizedGame = {
          gameSize: 'large',
          flags: { techLevel: 2.5 },
          platforms: [{ id: 'PC' }, { id: 'C64' }, { id: 'NES' }],
          engine: { parts: [{ id: 'MultiPlatformOptimized' }] },
        };
        var regularGame = {
          gameSize: 'large',
          flags: { techLevel: 2.5 },
          platforms: [{ id: 'PC' }, { id: 'C64' }, { id: 'NES' }],
          engine: { parts: [] },
        };
        var features = [{ v: 5 }, { v: 10 }];

        return JSON.stringify({
          weeks: [
            General.getWeekFromDateString('2/3/4', true),
            General.getWeekFromDateString('2/3/4', false),
            General.getWeekFromDateString('bad', false),
          ],
          monthlyCosts: [
            General.getMonthlyCosts({ currentLevel: 1, flags: {}, staff: [{ salary: 1000 }] }),
            General.getMonthlyCosts({
              currentLevel: 2,
              flags: { solarPowerInstalled: true },
              staff: [{ salary: 1000 }, { salary: 2000 }],
            }),
            General.getMonthlyCosts({ currentLevel: 4, flags: {}, staff: [] }),
          ],
          durationFactors: ['small', 'medium', 'large', 'aaa', 'unknown'].map(function (size) {
            return General.getGameSizeDurationFactor(size);
          }),
          pointsFactors: ['small', 'medium', 'large', 'aaa', 'unknown'].map(function (size) {
            return General.getGameSizePointsFactor({ gameSize: size });
          }),
          multiPlatform: {
            oneDuration: General.getMultiPlatformDurationFactor(onePlatformGame),
            regularDuration: General.getMultiPlatformDurationFactor(regularGame),
            optimizedDuration: General.getMultiPlatformDurationFactor(optimizedGame),
            optimizedCost: General.getMultiPlatformCostFactor(optimizedGame),
          },
          featureEfficiency: [
            General.getFeatureEfficiencyFromMissionFocus({ gameSize: 'small' }, features, 30),
            General.getFeatureEfficiencyFromMissionFocus({ gameSize: 'aaa' }, features, 30),
          ],
          duration: {
            focus: General.getDuration(optimizedGame, { type: 'focus', id: 'Engine' }),
            preparation: General.getDuration(optimizedGame, { type: 'focus', id: 'Preparation' }),
            bugFixing: General.getDuration(optimizedGame, { type: 'focus', id: 'BugFixing' }),
            feature: General.getDuration(optimizedGame, { type: 'feature', id: 'FeatureB' }),
          },
          lookup: {
            feature: General.getFeature('FeatureB').id,
            mission: General.getMission('Engine').id,
          },
          availableGenres: {
            launch: General.getAvailableGenres({ currentWeek: 0, researchCompleted: [] }).map(function (genre) {
              return genre.id;
            }),
            casualEra: General.getAvailableGenres({ currentWeek: General.getWeekFromDateString('13/8/4'), researchCompleted: [] }).map(function (genre) {
              return genre.id;
            }),
            battleRoyaleEra: General.getAvailableGenres({ currentWeek: General.getWeekFromDateString('25/3/1'), researchCompleted: [] }).map(function (genre) {
              return genre.id;
            }),
          },
          labels: {
            sizes: ['aaa', 'large', 'medium', 'small'].map(General.getGameSizeLabel),
            audiences: ['young', 'everyone', 'mature'].map(General.getAudienceLabel),
            shortAudiences: ['young', 'everyone', 'mature'].map(General.getShortAudienceLabel),
          },
          audience: {
            indexes: ['young', 'everyone', 'mature', 'other'].map(General.getAudienceWeightinIndex),
            weighting: [
              General.getAudienceWeighting([0.8, 0.9, 1], 'young'),
              General.getAudienceWeighting([0.8, 0.9, 1], 'everyone'),
              General.getAudienceWeighting([0.8, 0.9, 1], 'mature'),
              General.getAudienceWeighting(undefined, 'young'),
            ],
          },
          unknownAudienceError: errorSnapshot(function () {
            General.getAudienceWeighting([1, 1, 1], 'other');
          }),
          optimalTeam: ['small', 'medium', 'large', 'aaa'].map(function (size) {
            return General.getOptimalTeamSize({ gameSize: size });
          }),
          basePoints: [0, 1.5, 2.5, 7].map(function (techLevel) {
            return General.getGameBasePoints({ flags: { techLevel: techLevel } });
          }),
          approxWeeks: General.getApproxWeeksToCompletion(optimizedGame),
        });
      }})()`,
      ctx
    )
  );
}

function snapshotGameTrends(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${largeModelPrelude()}
      (${function () {
        NotificationType = { IndustryNews: 'IndustryNews' };
        Notification = function (header, text, options) {
          this.header = header;
          this.text = text;
          this.type = options && options.type;
        };
        General = {
          getAvailableGenres: function () {
            return GameGenre.getAll();
          },
          getAudienceLabel: function (audience) {
            return audience === 'young' ? 'Young' : audience === 'mature' ? 'Mature' : 'Everyone';
          },
        };
        GameManager = {
          gameTime: 1000,
          SECONDS_PER_WEEK: 2,
          company: null,
        };

        function makeCompany(trend, gameLog) {
          return {
            flags: { trends: { currentTrend: trend, expireBy: 999999 } },
            gameLog: gameLog || [],
            currentLevel: 2,
            notifications: [],
            randoms: [],
            getRandom: function () {
              return this.randoms.length ? this.randoms.shift() : 0;
            },
            canSetTargetAudience: function () {
              return true;
            },
          };
        }

        var actionGame = {
          topic: { id: 'Sports', genreWeightings: [1, 0.6, 0.8, 0.9, 0.7, 1] },
          genre: GameGenre.Action,
          targetAudience: 'young',
        };
        var adventureGame = {
          topic: { id: 'Sports', genreWeightings: [1, 0.6, 0.8, 0.9, 0.7, 1] },
          genre: GameGenre.Adventure,
          targetAudience: 'mature',
        };
        var rpgGame = {
          topic: { id: 'Sports', genreWeightings: [1, 0.6, 0.8, 0.9, 0.7, 1] },
          genre: GameGenre.RPG,
          targetAudience: 'young',
        };
        var simulationGame = {
          topic: { id: 'Sports', genreWeightings: [1, 0.6, 0.8, 0.9, 0.7, 1] },
          genre: GameGenre.Simulation,
          targetAudience: 'young',
        };

        var company = makeCompany({ type: 'genre', genre: 'Action' });
        GameManager.company = company;
        var genreMatch = GameTrends.getCurrentTrendFactor(actionGame);
        var genreMiss = GameTrends.getCurrentTrendFactor(adventureGame);

        company = makeCompany({ type: 'newTopics' }, []);
        GameManager.company = company;
        var newTopic = GameTrends.getCurrentTrendFactor(actionGame);
        company = makeCompany({ type: 'newTopics' }, [{ topic: { id: 'Sports' } }]);
        GameManager.company = company;
        var oldTopic = GameTrends.getCurrentTrendFactor(actionGame);

        company = makeCompany({ type: 'audience', audience: 'young' });
        GameManager.company = company;
        var audienceMatch = GameTrends.getCurrentTrendFactor(actionGame);

        company = makeCompany({ type: 'strangeCombos' });
        GameManager.company = company;
        var strangePerfect = GameTrends.getCurrentTrendFactor(actionGame);
        var strangeGood = GameTrends.getCurrentTrendFactor(simulationGame);
        var strangeOk = GameTrends.getCurrentTrendFactor(rpgGame);
        var strangeBad = GameTrends.getCurrentTrendFactor(adventureGame);

        var rollCompany = makeCompany(null);
        rollCompany.flags.trends.expireBy = 0;
        rollCompany.randoms = [0.5, 0.5, 0.4, 0, 0];
        GameManager.company = rollCompany;
        GameTrends.updateTrends(rollCompany);

        var normalizeCompany = makeCompany({ type: 'newTopics' });
        normalizeCompany.flags.trends.expireBy = 0;
        normalizeCompany.randoms = [0.25, 0];
        GameManager.company = normalizeCompany;
        GameTrends.updateTrends(normalizeCompany);

        return JSON.stringify({
          factors: {
            genreMatch: genreMatch,
            genreMiss: genreMiss,
            newTopic: newTopic,
            oldTopic: oldTopic,
            audienceMatch: audienceMatch,
            strangePerfect: strangePerfect,
            strangeGood: strangeGood,
            strangeOk: strangeOk,
            strangeBad: strangeBad,
          },
          rolled: {
            expireBy: rollCompany.flags.trends.expireBy,
            currentTrend: rollCompany.flags.trends.currentTrend,
            notifications: rollCompany.notifications.map(function (notification) {
              return {
                header: notification.header,
                text: notification.text,
                type: notification.type,
              };
            }),
          },
          normalized: {
            expireBy: normalizeCompany.flags.trends.expireBy,
            currentTrend: normalizeCompany.flags.trends.currentTrend,
            notifications: normalizeCompany.notifications.map(function (notification) {
              return {
                header: notification.header,
                text: notification.text,
                type: notification.type,
              };
            }),
          },
        });
      }})()`,
      ctx
    )
  );
}

function snapshotCharacterModel(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${largeModelPrelude()}
      (${function () {
        installLargeModelStubs();
        var character = new Character({
          id: 2,
          state: CharacterState.Idle,
          name: 'Dev',
          dF: 0.7,
          tF: 0.8,
          speedF: 0.9,
          qualityF: 0.6,
          researchF: 0.5,
          salary: 12345,
          engineProgress: { points: 1, research: 2 },
          contractProgress: { d: 3, t: 4, r: 5 },
          bugFixingDelta: 6,
          relaxDelta: 7,
          experience: 1600,
          onFire: true,
          maxBoostLevel: 3,
          boostLevel: 2,
          boostRechargeProgress: 0.5,
          efficiency: 0.75,
          flags: { nextVacation: 1, needsVacation: true },
          currentAnimation: 'typing',
          nextAnimation: 'thinking',
          currentFeature: { id: 'Engine' },
          spawnedPoints: [{ id: 'p1', type: 'd', duration: 1200 }],
          visual: { pose: 'typing' },
          sex: 'female',
          slot: 2,
          working: true,
          dLeft: 1,
          tLeft: 2,
          rLeft: 3,
        });

        var loaded = Character.load(character.save());
        GameManager.company = { currentLevel: 1 };
        var level1 = character.getOrientation();
        GameManager.company = { currentLevel: 2 };
        var level2slot2 = character.getOrientation();
        GameManager.company = { currentLevel: 4 };
        character.slot = 5;
        var level4slot5 = character.getOrientation();

        var offBoost = Character.load(character.save());
        offBoost.onFire = false;
        var recharge = Character.load(character.save());
        recharge.adjustBoostRechargeProgress(0.8);
        var efficiency = Character.load(character.save());
        efficiency.adjustEfficiency(0.5);
        var vacation = Character.load(character.save());
        GameManager.company = { getCurrentDate: function () { return { year: 10 }; } };
        vacation.goOnVacation();

        return JSON.stringify({
          saved: character.save(),
          loaded: loaded.save(),
          skills: {
            levelF: character.getLevelF(),
            level: character.getLevel(),
            research: character.getResearchSkillPoints(),
            design: character.getDesignSkillPoints(),
            technology: character.getTechnologySkillPoints(),
            speed: character.getSpeedSkillPoints(),
            quality: character.getCurrentQualityFactor(),
          },
          orientation: {
            level1: level1,
            level2slot2: level2slot2,
            level4slot5: level4slot5,
          },
          boost: {
            off: offBoost.getBoostFactor(),
            onLevel2: character.getBoostFactor(),
            recharge: recharge.boostRechargeProgress,
            efficiency: efficiency.efficiency,
          },
          vacation: {
            state: vacation.state,
            working: vacation.working,
            currentFeature: vacation.currentFeature,
            currentResearch: vacation.currentResearch,
            nextVacation: vacation.flags.nextVacation,
            relaxGained: vacation.flags.relaxGained,
            needsVacation: vacation.flags.needsVacation,
            left: [vacation.dLeft, vacation.tLeft, vacation.rLeft],
          },
        });
      }})()`,
      ctx
    )
  );
}

function snapshotGameModel(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${largeModelPrelude()}
      (${function () {
        installLargeModelStubs();
        var company = createCompanyFixture();
        GameManager.company = company;
        var constructed = new Game({ conferenceHype: 90 });
        var constructorSnapshot = {
          id: constructed.id,
          hypePoints: constructed.hypePoints,
          companyConferenceHype: 30,
          state: constructed.state,
          gameSize: constructed.gameSize,
          targetAudience: constructed.targetAudience,
        };

        var game = createGameFixture(company);
        var saved = game.save();
        var loaded = Game.load(saved, company);
        var inferred = Game.load({
          title: 'Old Sale',
          id: 'old-sale',
          genre: 'Action',
          topic: 'Space',
          platforms: [{ id: 'PC' }],
          missionLog: [],
          currentSales: 200,
          totalSales: 200,
          amountSold: 20,
          state: GameState.released,
          flags: {},
        }, company);
        company.currentWeek = 40;
        company.getDate = function () {
          return { year: 1, month: 1, week: 1 };
        };
        company.getCurrentDate = function () {
          return { year: 2, month: 1, week: 1 };
        };
        company.staff = [{ flags: {} }];
        GameManager.company = company;
        loaded.releaseWeek = 20;
        loaded.flags.postMortemCompleted = false;

        return JSON.stringify({
          constructor: constructorSnapshot,
          saved: saved,
          loaded: snapshotLoadedGame(loaded),
          helpers: {
            isOnSale: loaded.isOnSale(),
            genreName: loaded.getGenreDisplayName(),
            ratioWorked: loaded.getRatioWorked({ id: 1 }),
            staffSmall: (function () {
              var smallGame = createGameFixture(company);
              smallGame.gameSize = 'small';
              return smallGame.isStaffResponsibilityEnabled();
            })(),
            staffMedium: loaded.isStaffResponsibilityEnabled(),
            canPostMortem: loaded.canDoPostMortem(),
            inferredSoldOut: inferred.soldOut,
          },
        });
      }})()`,
      ctx
    )
  );
}

function snapshotCompanyModel(ctx) {
  return JSON.parse(
    vm.runInContext(
      `${largeModelPrelude()}
      (${function () {
        installLargeModelStubs();
        GameManager.nextGuid = 0;
        var company = new Company('Studio');
        company.uid = 'uid';
        company.seed = 42;
        company.randomCalled = 0;
        company._mersenneTwister = new MersenneTwister(company.seed);
        company.currentWeek = 53;
        company.cash = 1000;
        company.fans = 10;
        company.currentLevel = 4;
        company.researchCompleted = [
          Research.CustomEngine,
          Research.MediumSizeGames,
          Research.LargeSizeGames,
          Research.AAA,
          Research.MultiGenre,
          Research.MultiPlatform,
          Research.MMO,
          Research.TargetAudience,
        ];
        company.topics = [{ id: 'Sports' }, { id: 'Space' }];
        company.availableResearch = [Research.CustomEngine];
        company.engines = [{ id: 'engine1' }];
        company.engineParts = [{ id: 'FeatureA' }];
        company.features = [{ id: 'FeatureA' }];
        company.specialItems = [{ id: 'SpecialA' }];
        company.licencedPlatforms = [
          { id: 'PC', isCustom: false },
          { id: 'CustomBox1', isCustom: true, saleCancelled: true },
          { id: 'CustomBox2', isCustom: true, saleCancelled: false },
        ];
        company.availablePlatforms = [{ id: 'C64' }];
        company.flags.featureResponsibility = { Engine: 0 };
        company.flags.nextGameHypeBonus = 7;
        company.currentGame = { costs: 100, releaseWeek: null, hypePoints: 5 };
        var oldGame = createGameFixture(company);
        oldGame.id = 'old';
        oldGame.unitsSold = 5;
        oldGame.sequelTo = null;
        oldGame.flags = {};
        oldGame.releaseWeek = 1;
        oldGame.currentSalesCash = 0;
        oldGame.soldOut = true;
        var sequelGame = createGameFixture(company);
        sequelGame.id = 'sequel1';
        sequelGame.unitsSold = 10;
        sequelGame.sequelTo = 'old';
        sequelGame.flags = {};
        sequelGame.releaseWeek = 2;
        sequelGame.currentSalesCash = 0;
        sequelGame.soldOut = true;
        var mmoGame = createGameFixture(company);
        mmoGame.id = 'mmo1';
        mmoGame.unitsSold = 100;
        mmoGame.sequelTo = null;
        mmoGame.flags = { mmo: true };
        mmoGame.releaseWeek = 10;
        mmoGame.currentSalesCash = 100;
        mmoGame.soldOut = false;
        var packCandidate = createGameFixture(company);
        packCandidate.id = 'packCandidate';
        packCandidate.unitsSold = 20;
        packCandidate.sequelTo = null;
        packCandidate.flags = { mmo: true };
        packCandidate.releaseWeek = 20;
        packCandidate.currentSalesCash = 1;
        packCandidate.soldOut = true;
        company.gameLog = [oldGame, sequelGame, mmoGame, packCandidate];
        company.trashedGames = [createGameFixture(company)];
        GameManager.company = company;

        var constructorSnapshot = {
          name: new Company('Studio').name,
          boothIds: new Company('Studio').booths.map(function (booth) { return booth.id; }),
          staff: new Company('Studio').staff.map(function (staff) {
            return { id: staff.id, name: staff.name, slot: staff.slot };
          }),
          maxStaff: new Company('Studio').maxStaff,
          currentLevel: new Company('Studio').currentLevel,
        };

        var dates = {
          current: company.getCurrentDate(),
          absolute: company.getDate(96),
          staticDate: Company.getDate(96),
        };
        var capabilities = {
          engine: company.canDevelopEngine(),
          medium: company.canDevelopMediumGames(),
          large: company.canDevelopLargeGames(),
          aaa: company.canDevelopAAAGames(),
          multiGenre: company.canUseMultiGenre(),
          multiPlatform: company.canDevelopMultiPlatform(),
          mmo: company.canDevelopMMOGames(),
          targetAudience: company.canSetTargetAudience(),
          mmoInSale: company.isMMOInSale(),
          currentlyDeveloping: company.isCurrentlyDevelopingGame(),
          progressBetween: company.isGameProgressBetween(0.2, 0.8),
          later: company.isLaterOrEqualThan(2, 1, 1),
          earlier: company.isEarlierOrEqualThan(2, 2, 2),
        };
        var collections = {
          topicSports: company.hasTopicWithId('Sports'),
          gameById: company.getGameById('mmo1').id,
          possibleSequels: company.getPossibleGamesForSequel().map(function (game) { return game.id; }),
          possiblePacks: company.getPossibleGamesForPack().map(function (game) { return game.id; }),
          bestSeller: company.getBestSeller().id,
          latestConsole: company.getLatestCustomConsole().id,
        };

        company.adjustFans(-50);
        company.adjustCash(250, 'bonus');
        company.adjustHype(7);
        company.staff.forEach(function (staff) { staff.flags.workload = 9; });
        var newGame = company.createNewGame();
        var saved = company.save();
        var loaded = Company.load(createCompanySaveFixture());

        return JSON.stringify({
          constructor: constructorSnapshot,
          dates: dates,
          capabilities: capabilities,
          collections: collections,
          mutations: {
            fansChangeAfterLoss: company.fansChange,
            cash: company.cash,
            cashLog: company.cashLog,
            hype: company.currentGame.hypePoints,
            newGameTitle: newGame.title,
            nextGameHypeBonus: company.flags.nextGameHypeBonus,
            staffWorkload: company.staff[0].flags.workload,
            featureResponsibility: newGame.flags.featureResponsibility,
          },
          saved: {
            name: saved.name,
            boothCount: company.booths.length,
            gameLog: saved.gameLog.map(function (game) { return game.id; }),
            staff: saved.staff.map(function (staff) { return staff.name; }),
            platforms: saved.licencedPlatforms.map(function (platform) { return platform.id; }),
            researchCompleted: saved.researchCompleted,
          },
          loaded: {
            uid: loaded.uid,
            name: loaded.name,
            currentGame: loaded.currentGame.title,
            gameLog: loaded.gameLog.map(function (game) { return game.title; }),
            staff: loaded.staff.map(function (staff) { return staff.name; }),
            topics: loaded.topics.map(function (topic) { return topic.id; }),
            engines: loaded.engines.map(function (engine) { return engine.id; }),
            researchCompleted: loaded.researchCompleted.map(function (item) { return item.id; }),
            seed: loaded.seed,
            randomCalled: loaded.randomCalled,
          },
        });
      }})()`,
      ctx
    )
  );
}

function largeModelPrelude() {
  return `
    function installLargeModelStubs() {
      GameFlags = { ghg6: false, G782: false };
      GameManager = {
        nextGuid: 0,
        gameTime: 1000,
        SECONDS_PER_WEEK: 1,
        company: null,
        currentFeature: null,
        currentEngineDev: null,
        currentContract: null,
        getGUID: function () {
          this.nextGuid++;
          return 'guid-' + this.nextGuid;
        },
        getCurrentGameProgress: function () {
          return 0.5;
        },
        staffCountWorkingOnFeature: function () {
          return 1;
        },
        IsAnimationSwitchAllowed: function () {
          return true;
        },
        workEnded: function () {},
        increaseResearchProgress: function () {},
        increaseEnginePoints: function () {},
        finishCurrentMission: function () {},
      };
      PlatformShim = { getUserName: function () { return 'Player'; } };
      LevelCalculator = {
        getXpForLevel: function (level) {
          return level * 320;
        },
        getLevelFractional: function (xp) {
          return xp / 320;
        },
        getLevel: function (xp) {
          return Math.floor(xp / 320);
        },
      };
      VisualsManager = {
        characterOverlays: [],
        levelOverlay: { saveState: function () { return { level: true }; } },
        getCharacterOverlay: function (character) {
          return {
            saveState: function () {
              return { owner: character.id, saved: true };
            },
            setOnFire: function () {},
            continueSitBack: function () {},
            startSitBackLoop: function () {},
            startTyping: function () {},
            startThinking: function () {},
            startDrawNotepad: function () {},
            startSitBack: function () {},
            endTyping: function () {},
            continueTyping: function () {},
            endThinking: function () {},
            endSitBack: function () {},
            endDrawNotepad: function () {},
            spawnPoint: function () {
              return [{ setPosition: function () {} }];
            },
            spawnBugRemovePoint: function () {
              return [{ setPosition: function () {} }];
            },
            animateTrainingProgress: function () {},
            sitBackAnimation: { alpha: 1 },
          };
        },
        removeStaff: function () {},
      };
      SpawnedPointsSerializer = {
        load: function (item) {
          return item;
        },
        save: function (item) {
          return item;
        },
      };
      Topics = {
        topics: [
          { id: 'Space', name: 'Space', genreWeightings: [1, 0.8, 0.9, 0.7, 0.6, 1] },
          { id: 'Sports', name: 'Sports', genreWeightings: [1, 0.6, 0.6, 1, 0.7, 1] },
        ],
      };
      Platforms = {
        allPlatforms: [
          { id: 'PC', name: 'PC' },
          { id: 'C64', name: 'C64' },
        ],
      };
      Missions = {
        BASE_ENGINE_DURATION: 1000,
        BASE_POINTS: 10,
        BASE_RESEARCH_POINTS: 3,
        getAllMissions: function () {
          return [{ id: 'Engine' }, { id: 'Gameplay' }, { id: 'Graphic' }];
        },
      };
      Sales = {
        getUnitPrice: function () {
          return 11;
        },
      };
      SalesEvents = {
        getSaleRecord: function () {},
        getHypedGameEvent: function () {},
        getTopScoreSalesEvent: function () {},
        getEarlySalesEvents: function () {},
      };
      Media = {
        generateAudienceMismatchStory: function () {},
        getNewNotifications: function () {
          return [];
        },
      };
      Research = {
        CustomEngine: { id: 'CustomEngine' },
        MediumSizeGames: { id: 'MediumSizeGames' },
        LargeSizeGames: { id: 'LargeSizeGames' },
        AAA: { id: 'AAA' },
        MultiGenre: { id: 'MultiGenre' },
        MultiPlatform: { id: 'MultiPlatform' },
        MMO: { id: 'MMO' },
        TargetAudience: { id: 'TargetAudience' },
        bigProjects: [{ id: 'BigProject' }],
        getAllItems: function () {
          return [
            this.CustomEngine,
            this.MediumSizeGames,
            this.LargeSizeGames,
            this.AAA,
            this.MultiGenre,
            this.MultiPlatform,
            this.MMO,
            this.TargetAudience,
            { id: 'FeatureA' },
            { id: 'SpecialA' },
          ];
        },
      };
      Training = { getAllTrainings: function () { return []; } };
      Tutorial = { needsAHoliday: function () {} };
      General = {
        getOptimalTeamSize: function () {
          return 1;
        },
        getGameSizePointsFactor: function () {
          return 1;
        },
        getD: function () {
          return 1;
        },
        getT: function () {
          return 1;
        },
        getR: function () {
          return 1;
        },
      };
      CompanyFeatureSerializer = {
        save: function (item) {
          return { id: item.id };
        },
        load: function (item) {
          return { id: item.id };
        },
      };
      FeatureSerializer = {
        save: function (item) {
          return { id: item.id };
        },
        load: function (item) {
          return { id: item.id };
        },
      };
      TopicsSerializer = {
        save: function (item) {
          return { id: item.id };
        },
        load: function (item) {
          return Topics.topics.first(function (topic) { return topic.id === item.id; }) || { id: item.id };
        },
      };
      PlatformsSerializer = {
        save: function (item) {
          return { id: item.id, isCustom: item.isCustom || false, saleCancelled: item.saleCancelled || false };
        },
        load: function (item) {
          return Platforms.allPlatforms.first(function (platform) { return platform.id === item.id; }) || {
            id: item.id,
            isCustom: item.isCustom || false,
            saleCancelled: item.saleCancelled || false,
          };
        },
      };
      EngineSerializer = {
        save: function (item) {
          return { id: item.id };
        },
        load: function (item) {
          return { id: item.id };
        },
      };
      EnginePartsSerializer = {
        save: function (item) {
          return { id: item.id };
        },
        load: function (item) {
          return { id: item.id };
        },
      };
      Notification = function (data) {
        if (data && data.constructor == {}.constructor) Object.assign(this, data);
        else this.header = data;
      };
      Notification.load = function (data) {
        return new Notification(data);
      };
      Notification.prototype.save = function () {
        return Object.assign({}, this);
      };
      DecisionNotifications = { getNewNotifications: function () { return []; } };
      UI = {
        showNotificationViaSidebar: function () {
          return false;
        },
      };
      ProjectWorkerVisual = function (data) {
        this.data = data;
        this.save = function () {
          return this.data;
        };
      };
      MersenneTwister = function (seed) {
        this.seed = seed || 1;
      };
      MersenneTwister.prototype.random = function () {
        this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
        return this.seed / 4294967296;
      };
    }

    function createCompanyFixture() {
      return {
        conferenceHype: 0,
        engines: [{ id: 'engine1' }],
        licencedPlatforms: [{ id: 'CustomBox', name: 'CustomBox' }],
        staff: [{ id: 1, flags: {} }],
        currentWeek: 30,
        getDate: function () { return { year: 1, month: 1, week: 1 }; },
        getCurrentDate: function () { return { year: 2, month: 1, week: 1 }; },
      };
    }

    function createGameFixture(company) {
      var game = new Game(company);
      game.title = 'Space Quest';
      game.id = 'game1';
      game.genre = GameGenre.Action;
      game.secondGenre = GameGenre.RPG;
      game.topic = Topics.topics[0];
      game.platforms = [Platforms.allPlatforms[0], { id: 'CustomBox', name: 'CustomBox' }];
      game.engine = company.engines[0];
      game.gameSize = 'medium';
      game.targetAudience = 'young';
      game.sequelTo = 'oldGame';
      game.hypePoints = 7;
      game.technologyPoints = 11;
      game.bugs = 2;
      game.freeBugCount = 1;
      game.designPoints = 13;
      game.costs = 1000;
      game.score = 8;
      game.reviews = [{ score: 8 }];
      game.currentSalesCash = 200;
      game.totalSalesCash = 500;
      game.unitsSold = 42;
      game.salesCashLog = [10, 20];
      game.maintenanceLog = [{ week: 1 }];
      game.nextMaintenance = 99;
      game.missionLog = [{ id: 'Engine' }, { id: 'Gameplay' }];
      game.currentSalesRank = 33;
      game.fansChangeTarget = 12;
      game.fansChanged = 4;
      game.initialSalesRank = 44;
      game.releaseWeek = 20;
      game.state = GameState.released;
      game.topSalesRank = 3;
      game.packReleaseWeek = 25;
      game.researchFactor = 1.5;
      game.featureLog = [{ id: 'FeatureA' }];
      game.features = [{ id: 'FeatureA' }];
      game.reviewMessageDisplayed = true;
      game.flags = { staffContribution: { 1: 50 }, devTime: 200, postMortemCompleted: false };
      game.nextSalesRank = 12;
      game.nextfansChange = 4;
      game.nextSalesCash = 99;
      game.soldOut = false;
      game.revenue = 462;
      game.confAmount = 123;
      return game;
    }

    function snapshotLoadedGame(game) {
      return {
        title: game.title,
        genre: game.genre && game.genre.id,
        secondGenre: game.secondGenre && game.secondGenre.id,
        topic: game.topic && game.topic.id,
        platforms: game.platforms.map(function (platform) { return platform.id; }),
        engine: game.engine && game.engine.id,
        features: game.features.map(function (feature) { return feature.id; }),
        featureLog: game.featureLog.map(function (feature) { return feature.id; }),
        unitPrice: game.unitPrice,
        soldOut: game.soldOut,
        revenue: game.revenue,
      };
    }

    function createCompanySaveFixture() {
      return {
        uid: 'loaded-uid',
        name: 'Loaded Studio',
        timePlayed: 123,
        slot: 1,
        cash: 999,
        cashLog: [],
        fans: 20,
        fansChange: 0,
        flags: {},
        conferenceStandFactor: 0.5,
        notifications: [],
        activeNotifications: [],
        sidebarNotifications: [],
        licencedPlatforms: [{ id: 'PC' }],
        availablePlatforms: [{ id: 'C64' }],
        staff: [{
          id: 3,
          name: 'Loaded Dev',
          dF: 0.5,
          tF: 0.6,
          speedF: 0.7,
          qualityF: 0.8,
          researchF: 0.9,
          salary: 100,
          slot: 1,
          working: false,
          state: CharacterState.Idle,
          flags: {},
          spawnedPoints: [],
        }],
        maxStaff: 2,
        currentWeek: 88,
        topics: [{ id: 'Space' }],
        tutorialMessagesShown: [],
        triggerNotificationsShown: [],
        researchPoints: 5,
        researchEnabled: true,
        trainingEnabled: true,
        availableResearch: ['CustomEngine'],
        researchCompleted: ['CustomEngine', 'BigProject'],
        engines: [{ id: 'engine1' }],
        engineParts: [{ id: 'FeatureA' }],
        specialItems: [{ id: 'SpecialA' }],
        features: [{ id: 'FeatureA' }],
        topScoreAchievements: 1,
        lastTopScore: 9,
        lastTopScoreIncrease: 2,
        scheduledStoriesShown: [],
        currentLevel: 2,
        currentGame: Object.assign(createGameFixture({ conferenceHype: 0, engines: [{ id: 'engine1' }], licencedPlatforms: [] }).save(), {
          title: 'Loaded Game',
          engine_id: 'engine1',
        }),
        gameLog: [Object.assign(createGameFixture({ conferenceHype: 0, engines: [{ id: 'engine1' }], licencedPlatforms: [] }).save(), {
          title: 'Loaded Game',
          engine_id: 'engine1',
        })],
        trashedGames: [],
        conferenceHype: 0,
        seed: 42,
        randomCalled: 2,
        knowledge: {},
        eventTriggerCounts: {},
        mods: [],
      };
    }
  `;
}
