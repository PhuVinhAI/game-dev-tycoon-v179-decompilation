import { describe, expect, it } from 'vitest';
import { getRuntimePair, loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Layer 2 content parity: topics', () => {
  const refactor = { ctx: loadRefactorRuntime(['src/domain/models/game-genre.js', 'src/domain/content/topics.js']) };

  it('keeps the expanded topic catalog internally consistent', () => {
    const refactorTopics = snapshotTopics(refactor.ctx.Topics.topics);
    const genreCount = refactor.ctx.GameGenre.getAll().length;

    expect(refactorTopics.length).toBe(166);
    expect(refactorTopics.map((topic) => topic.id)).toContain('Rythm');
    expect(refactorTopics.map((topic) => topic.id)).toContain('Open World');
    expect(refactorTopics.map((topic) => topic.id)).toContain('Hero Shooter');
    expect(refactorTopics.map((topic) => topic.id)).toContain('Monster Truck');
    expect(refactorTopics.every((topic) => topic.genreWeightings.length === genreCount)).toBe(true);
    expect(refactorTopics.every((topic) => topic.audienceWeightings.length === 3)).toBe(true);
    expect(refactorTopics.every((topic) => topic.genreWeightings.every((weighting) => weighting >= 0.6 && weighting <= 1))).toBe(true);
    expect(refactorTopics.every((topic) => !topic.missionOverrides || topic.missionOverrides.length === genreCount)).toBe(true);
    expect(refactorTopics.every((topic) => !topic.missionOverrides || topic.missionOverrides.every((row) => row.length === 9))).toBe(true);
    expect(refactorTopics.every((topic) => /^\d+\/\d+\/\d+$/.test(topic.published))).toBe(true);
    expect(refactorTopics.find((topic) => topic.id === 'Gacha').published).toBe('19/1/1');
    expect(refactorTopics.find((topic) => topic.id === 'Virtual Reality').published).toBe('25/9/2');
    expect(refactorTopics.find((topic) => topic.id === 'Live Service').published).toBe('20/12/4');
  });
});

describe('Layer 2 content parity: platforms', () => {
  const [refactor] = getRuntimePair({
    refactorPaths: ['src/domain/models/game-genre.js', 'src/domain/content/platforms.js'],
    monolithModules: ['GameGenre', 'Platforms'],
    extraGlobals: createPlatformGlobals(),
  });

  it('keeps the full platform catalog data in sync', () => {
    const refactorPlatforms = snapshotPlatforms(refactor.ctx.Platforms.allPlatforms);
    const genreCount = refactor.ctx.GameGenre.getAll().length;

    expect(refactorPlatforms.length).toBeGreaterThan(25);
    expect(refactorPlatforms.map((platform) => platform.id)).toEqual([
      'PC',
      'C64',
      'NES',
      'MasterSystem',
      'GameBoy',
      'GameGear',
      'Genesis',
      'SNES',
      'PS1',
      'N64',
      'Dreamcast',
      'PS2',
      'Xbox',
      'GameCube',
      'NDS',
      'PSP',
      'Xbox360',
      'Wii',
      'PS3',
      'iOS',
      'Android',
      'WiiU',
      'XboxOne',
      'PS4',
      'VR',
      'Switch',
      'XboxSeriesX',
      'PS5',
      'SteamDeck',
      'Switch2',
    ]);
    expect(refactorPlatforms.every((platform) => platform.genreWeightings.length === genreCount)).toBe(true);
    expect(refactorPlatforms.every((platform) => platform.audienceWeightings.length === 3)).toBe(true);
  });

  it('keeps platform weighting and image helpers in sync', () => {
    const refactorResult = snapshotPlatformHelpers(refactor.ctx);

    expect(refactorResult).toMatchObject({
      normalizedAudience: [1, 0.7999999999999999, 0.65],
      normalizedGenre: [1.1, 1.05, 1, 0.95, 0.9, 1],
      pcImageEarly: './images/platforms/PC.png',
      pcImageLate: './images/platforms/superb/PC-4.png',
      androidImage: '',
      oldIPhoneAlias: 'iOS',
      oldSurfaceAlias: 'PC',
    });
  });
});

describe('Layer 2 content parity: research', () => {
  const [refactor, monolith] = getRuntimePair({
    refactorPaths: [
      'src/domain/content/research/items.js',
      'src/domain/content/research/console.js',
      'src/domain/content/research/big-projects.js',
    ],
    monolithModules: ['Research'],
    extraGlobals: createResearchGlobals(),
  });

  it('keeps research item catalogs and big projects in sync', () => {
    const refactorResearch = snapshotResearch(refactor.ctx);
    const researchIds = refactorResearch.items.map((item) => item.id);

    expect(refactorResearch.items.length).toBeGreaterThan(80);
    expect(refactorResearch.consoleItems).toEqual([]);
    expect(refactorResearch.bigProjects.map((project) => project.id)).toContain('Grid');
    expect(researchIds).toContain('vrHeadset');
    expect(researchIds).not.toContain('CasualGames');
    expect(refactorResearch.items.find((item) => item.id === 'vrHeadset').name).toBe('Oculus Rift Support');
  });

  it('keeps research cost tables and canResearch conditions in sync', () => {
    const refactorResult = snapshotResearchHelpers(refactor.ctx);
    const monolithResult = snapshotResearchHelpers(monolith.ctx);

    expect(refactorResult).toEqual(monolithResult);
    expect(refactorResult.costs).toEqual({
      points: 100,
      duration: 16000,
      devCost: 100000,
      researchCost: 400000,
      enginePoints: 80,
      engineCost: 140000,
      explicitResearchCost: 80000,
    });
  });
});

describe('Layer 2 content parity: training', () => {
  const [refactor, monolith] = getRuntimePair({
    refactorPaths: ['src/domain/content/training.js'],
    monolithModules: ['Training'],
    extraGlobals: createTrainingGlobals(),
  });

  it('keeps generated and static training catalogs in sync', () => {
    const refactorTrainings = snapshotTrainings(refactor.ctx.Training.getAllTrainings());

    expect(refactorTrainings.map((training) => training.id)).toContain('specialization_Engine');
    expect(refactorTrainings.map((training) => training.id)).toContain('codingContest');
    expect(refactorTrainings.find((training) => training.id === 'designTraining2').name).toBe('E3 Pixel Cup');
    expect(refactorTrainings.find((training) => training.id === 'techTraining2').name).toBe('E3 Code Jam');
  });

  it('keeps visible training filtering in sync', () => {
    const refactorVisible = snapshotVisibleTraining(refactor.ctx);
    const monolithVisible = snapshotVisibleTraining(monolith.ctx);

    expect(refactorVisible).toEqual(monolithVisible);
    expect(refactorVisible).toContain('specialization_Engine');
    expect(refactorVisible).toContain('WelcomeTraining');
    expect(refactorVisible).toContain('BoostL1');
  });
});

function snapshotTopics(topics) {
  return topics.map((topic) => ({
    id: topic.id,
    name: topic.name,
    genreWeightings: topic.genreWeightings,
    audienceWeightings: topic.audienceWeightings,
    missionOverrides: topic.missionOverrides,
    iconUrl: topic.iconUrl,
    published: topic.published,
  }));
}

function snapshotPlatforms(platforms) {
  return platforms.map((platform) => ({
    id: platform.id,
    name: platform.name,
    company: platform.company,
    iconUri: platform.iconUri,
    imageDates: platform.imageDates,
    startAmount: platform.startAmount,
    marketKeyPoints: platform.marketKeyPoints,
    unitsSold: platform.unitsSold,
    licencePrize: platform.licencePrize,
    published: platform.published,
    platformRetireDate: platform.platformRetireDate,
    developmentCosts: platform.developmentCosts,
    genreWeightings: platform.genreWeightings,
    audienceWeightings: platform.audienceWeightings,
    techLevel: platform.techLevel,
  }));
}

function snapshotPlatformHelpers(ctx) {
  const platforms = ctx.Platforms;
  const pc = platforms.allPlatforms.first((platform) => platform.id === 'PC');
  const g64 = platforms.allPlatforms.first((platform) => platform.id === 'C64');
  const android = platforms.allPlatforms.first((platform) => platform.id === 'Android');

  return {
    normalizedAudience: [
      platforms.getNormalizedAudienceWeighting(0.8),
      platforms.getNormalizedAudienceWeighting(0.7),
      platforms.getNormalizedAudienceWeighting(0.6),
    ],
    normalizedGenre: [1, 0.9, 0.8, 0.7, 0.6, 0.5].map((weighting) =>
      platforms.getNormalizedGenreWeighting(weighting)
    ),
    actionWeighting: platforms.getNormGenreWeighting(pc.genreWeightings, ctx.GameGenre.Action),
    mixedWeighting: platforms.getNormGenreWeighting(pc.genreWeightings, ctx.GameGenre.Action, ctx.GameGenre.Casual),
    multiPlatformGenre: platforms.getGenreWeighting([g64, pc], ctx.GameGenre.Adventure),
    rawYoungAudience: platforms.getPlatformsAudienceWeighting(pc.audienceWeightings, 'young', true),
    weightedMatureAudience: platforms.getAudienceWeighting([g64, pc], 'mature'),
    smallSupport: platforms.doesPlatformSupportGameSize(g64, 'small'),
    aaaSupport: platforms.doesPlatformSupportGameSize(g64, 'aaa'),
    pcImageEarly: platforms.getPlatformImage(pc),
    pcImageLate: platforms.getPlatformImage(pc, getWeekFromDateString('23/4/5')),
    androidImage: platforms.getPlatformImage(android),
    oldIPhoneAlias: platforms.getPlatformById('iPhone').id,
    oldSurfaceAlias: platforms.getPlatformById('Surface').id,
  };
}

function snapshotResearch(ctx) {
  return {
    items: ctx.Research.getAllItems().map(snapshotResearchItem),
    consoleItems: ctx.Research.consoleItems.map(snapshotResearchItem),
    bigProjects: ctx.Research.bigProjects.map(snapshotBigProject),
  };
}

function snapshotResearchItem(item) {
  return {
    id: item.id,
    name: item.name,
    pointsCost: item.pointsCost,
    duration: item.duration,
    cost: item.cost,
    devCost: item.devCost,
    engineCost: item.engineCost,
    enginePoints: item.enginePoints,
    v: item.v,
    d: item.d,
    t: item.t,
    category: item.category,
    categoryDisplayName: item.categoryDisplayName,
    group: item.group,
    consolePart: item.consolePart,
    techLevel: item.techLevel,
    showXPGain: item.showXPGain,
  };
}

function snapshotBigProject(project) {
  return {
    id: project.id,
    name: project.name,
    pointsCost: project.pointsCost,
    targetZone: project.targetZone,
    iconUri: project.iconUri,
    isRepeatable: project.isRepeatable,
  };
}

function snapshotResearchHelpers(ctx) {
  const item = ctx.Research.TwoDGraphicsV4;
  const projectCompany = createBigProjectCompany(ctx);

  return {
    costs: {
      points: ctx.Research.getPointsCost(item),
      duration: ctx.Research.getDuration(item),
      devCost: ctx.Research.getDevCost(item),
      researchCost: ctx.Research.getResearchCost(item),
      enginePoints: ctx.Research.getEnginePoints(item),
      engineCost: ctx.Research.getEngineCost(item),
      explicitResearchCost: ctx.Research.getResearchCost(ctx.Research.Sequels),
    },
    usableFeatureIds: ctx.Research.getUsableFeatureList(
      { features: [ctx.Research.ThreeDGraphicsV3] },
      [ctx.Research.stereoScopic3D, ctx.Research.MMOSupport, ctx.Research.saveGame]
    ).map((feature) => feature.id),
    bigProjectAvailability: ctx.Research.bigProjects.map((project) => [project.id, Boolean(project.canResearch(projectCompany))]),
  };
}

function snapshotTrainings(trainings) {
  return trainings.map((training) => ({
    id: training.id,
    name: training.name,
    category: training.category,
    categoryDisplayName: training.categoryDisplayName,
    cost: training.cost,
    pointsCost: training.pointsCost,
    duration: training.duration,
    baseDuration: training.baseDuration,
    basePoints: training.basePoints,
    progressColor: training.progressColor,
    tF: training.tF,
    dF: training.dF,
    rF: training.rF,
    sF: training.sF,
    qF: training.qF,
    maxP: training.maxP,
    isTraining: training.isTraining,
    isSkillTraining: training.isSkillTraining,
    style: training.style,
  }));
}

function snapshotVisibleTraining(ctx) {
  ctx.GameManager.company = createTrainingCompany();
  const staffMember = createTrainingStaff();

  return ctx.Training.getAvailableTraining(staffMember)
    .map((training) => training.id)
    .sort();
}

function createPlatformGlobals() {
  return {
    GameFlags: {
      ghg6: false,
      CONSOLE_SALES_LENGTH: 144,
      MULTIPLATFORM_WEIGHTING: 0.7,
    },
    General: { getWeekFromDateString },
    GameManager: { company: createPlatformCompany() },
    Sales: { consoleUnitPrice: 100 },
  };
}

function createResearchGlobals() {
  return {
    General: {
      getGameSizeDurationFactor(gameSize) {
        return { small: 1, medium: 2, large: 3, aaa: 6 }[gameSize] || 1;
      },
      getMultiPlatformCostFactor(game) {
        return game && game.platforms ? game.platforms.length : 1;
      },
    },
    LevelCalculator: {
      getFeatureLevel() {
        return 4;
      },
      getMissionLevel() {
        return 9;
      },
      getEnginePartLevel() {
        return 4;
      },
    },
    Notification,
    NotificationType: { NewResearchAvailable: 'new', Others: 'other' },
    Tutorial: { marketingUnlocked() {} },
  };
}

function createTrainingGlobals() {
  return {
    Missions: {
      getAllMissions() {
        return [
          {
            id: 'Engine',
            name: 'Engine',
            missionType: 'dev',
            designFactor: 0.4,
            technologyFactor: 0.6,
          },
          {
            id: 'Gameplay',
            name: 'Gameplay',
            missionType: 'dev',
            designFactor: 0.6,
            technologyFactor: 0.4,
          },
          {
            id: 'Marketing',
            name: 'Marketing',
            missionType: 'support',
            designFactor: 0,
            technologyFactor: 0,
          },
        ];
      },
    },
    GameManager: { gameTime: 50000, company: createTrainingCompany() },
    Tutorial: {
      getClickVerb() {
        return 'click';
      },
      additionalSpecialists() {},
      boosts() {},
      gameReportComplete() {},
    },
    VisualsManager: {
      refreshHiringButtons() {},
      getCharacterOverlay() {
        return {
          saySomething() {},
          refreshName() {},
        };
      },
    },
    UI: { _resetBoostUI() {} },
    DecisionNotifications: { codingContestParticipationFinished() {} },
    Notification,
  };
}

function createPlatformCompany() {
  return {
    currentWeek: 120,
    flags: {},
    availablePlatforms: [],
    licencedPlatforms: [],
  };
}

function createBigProjectCompany(ctx) {
  return {
    flags: {
      customConference: false,
      customHardwareResearched: false,
      graphicsV6: false,
      graphicsV7: false,
      hwLabUnlocked: true,
      grid: false,
    },
    researchCompleted: [ctx.Research.opportunityInternet],
    fans: 1000000,
    engines: new Array(10).fill({}),
    gameLog: [{ score: 10, gameSize: 'large' }],
    currentGame: { gameSize: 'aaa', flags: {} },
    staff: [{ flags: { technologySpecialist: true } }],
    notifications: [],
    isLaterOrEqualThan(year) {
      return year <= 23;
    },
  };
}

function createTrainingCompany() {
  return {
    currentLevel: 4,
    maxStaff: 1,
    flags: {
      dTSpecialistTrainingEnabled: true,
      trainingV2Enabled: true,
      trainingV3Enabled: true,
    },
    notifications: [],
  };
}

function createTrainingStaff() {
  return {
    id: 0,
    designFactor: 2,
    technologyFactor: 2,
    maxBoostLevel: 0,
    flags: {
      hiredTimestamp: 40000,
      didWelcomeTraining: false,
      designSpecialist: false,
      technologySpecialist: false,
      expert: false,
    },
    getLevel() {
      return 7;
    },
    getDesignSkillPoints() {
      return 800;
    },
    getTechnologySkillPoints() {
      return 800;
    },
  };
}

function getWeekFromDateString(date) {
  const [year, month, week] = date.split('/').map(Number);
  return (year - 1) * 48 + (month - 1) * 4 + week;
}

function Notification(header, text, options) {
  if (typeof header === 'object') {
    Object.assign(this, header);
  } else {
    this.header = header;
    this.text = text;
    this.options = options;
  }
}
