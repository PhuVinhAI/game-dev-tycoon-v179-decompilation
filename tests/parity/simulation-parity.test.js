import { describe, expect, it } from 'vitest';
import { getRuntimePair } from '../helpers/game-runtime.js';

describe('Layer 2 simulation parity: missions', () => {
  const [refactor, monolith] = getRuntimePair({
    refactorPaths: ['src/domain/models/game-genre.js', 'src/domain/simulation/missions.js'],
    monolithModules: ['GameGenre', 'Missions'],
    extraGlobals: createMissionGlobals(),
  });

  it('keeps mission catalogs and derived fields in sync', () => {
    const refactorMissions = snapshotMissions(refactor.ctx.Missions.getAllMissions());
    const monolithMissions = snapshotMissions(monolith.ctx.Missions.getAllMissions());

    expect(refactorMissions).toEqual(monolithMissions);
    expect(refactorMissions.filter((mission) => mission.missionType === 'dev')).toHaveLength(9);
    expect(refactorMissions.filter((mission) => mission.missionType === 'marketing')).toHaveLength(4);
  });

  it('keeps mission weighting and publishing formulas in sync', () => {
    const refactorResult = snapshotMissionBehavior(refactor.ctx);
    const monolithResult = snapshotMissionBehavior(monolith.ctx);

    expect(refactorResult).toEqual(monolithResult);
    expect(refactorResult.repeatModifiers).toEqual([1, 0.7, 0.3]);
    expect(refactorResult.publishedGame).toMatchObject({
      hypePoints: 27,
      costs: 50000,
      cashDelta: -50000,
      featureLogIds: ['MagazineMarketing'],
    });
  });
});

describe('Layer 2 simulation parity: sales events', () => {
  const [refactor, monolith] = getRuntimePair({
    refactorPaths: ['src/domain/models/game-genre.js', 'src/domain/simulation/sales-events.js'],
    monolithModules: ['GameGenre', 'SalesEvents'],
    extraGlobals: createSalesEventGlobals(),
  });

  it('keeps sales record and interview event behavior in sync', () => {
    const refactorResult = snapshotSalesEvents(refactor.ctx);
    const monolithResult = snapshotSalesEvents(monolith.ctx);

    expect(refactorResult).toEqual(monolithResult);
    expect(refactorResult.companyRecordBoost).toBe(0.3);
    expect(refactorResult.hypedBoldGreatBoost).toBe(0.5);
    expect(refactorResult.hypedHumbleGoodBoost).toBe(0.4);
    expect(refactorResult.possibleSourcesCount).toBe(10);
  });
});

describe('Layer 2 simulation parity: knowledge', () => {
  const [refactor, monolith] = getRuntimePair({
    refactorPaths: ['src/domain/models/game-genre.js', 'src/domain/simulation/knowledge.js'],
    monolithModules: ['GameGenre', 'Knowledge'],
    extraGlobals: createKnowledgeGlobals(),
  });

  it('keeps knowledge setters, hint text, and merge behavior in sync', () => {
    const refactorResult = snapshotKnowledge(refactor.ctx);
    const monolithResult = snapshotKnowledge(monolith.ctx);

    expect(refactorResult).toEqual(monolithResult);
    expect(refactorResult.comboHint).toBe('great');
    expect(refactorResult.factorSymbols).toEqual(['+++', '++', '+', '--', '---']);
    expect(refactorResult.merged).toContain('"secondGenreId":"Casual"');
  });
});

describe('Layer 2 simulation parity: project contracts', () => {
  const [refactor, monolith] = getRuntimePair({
    refactorPaths: ['src/domain/simulation/project-contracts.js'],
    monolithModules: ['ProjectContracts'],
    extraGlobals: createContractGlobals(),
  });

  it('keeps provider catalog and generic contract generation in sync', () => {
    const refactorResult = snapshotProjectContracts(refactor.ctx);

    expect(refactorResult.providers).toEqual(['genericContracts', 'publisherContracts']);
    expect(refactorResult.genericContracts.length).toBeGreaterThan(0);
    expect(refactorResult.genericContracts.every((contract) => contract.id === 'genericContracts')).toBe(true);
    expect(refactorResult.genericContracts.map((contract) => contract.description)).toContain(
      'Install Microsoft Windows on computers'
    );
  });
});

function snapshotMissions(missions) {
  return missions.map((mission) => ({
    id: mission.id,
    name: mission.name,
    shortName: mission.shortName,
    description: mission.description,
    technologyFactor: mission.technologyFactor,
    designFactor: mission.designFactor,
    genreWeightings: mission.genreWeightings,
    percentage: mission.percentage,
    marketingFactor: mission.marketingFactor,
    cost: mission.cost,
    missionType: mission.missionType,
    level: mission.level,
    experience: mission.experience,
  }));
}

function snapshotMissionBehavior(ctx) {
  ctx.General._ctx = ctx;
  const missions = ctx.Missions;
  const company = createMissionCompany(ctx);
  const mission = { id: 'Engine' };

  const repeatModifiers = [
    missions.getRepeatMissionModifier(company, mission),
    missions.getRepeatMissionModifier({ currentGame: { featureLog: runtimeArray([{ id: 'Engine' }]) } }, mission),
    missions.getRepeatMissionModifier(
      { currentGame: { featureLog: runtimeArray([{ id: 'Engine' }, { id: 'Engine' }]) } },
      mission
    ),
  ];

  missions.executePublishingMission(company, { id: 'MagazineMarketing' });

  return {
    missionIds: missions.getAllMissions().map((item) => item.id),
    engineActionWeighting: missions.getGenreWeighting(missions.getMissionWithId('Engine'), company.currentGame),
    gameplayOverrideWeighting: missions.getGenreWeighting(missions.getMissionWithId('Gameplay'), createOverrideGame(ctx)),
    generalFactor: missions.getGeneralFactor(company, { id: 'Engine' }),
    repeatModifiers,
    publishedGame: {
      hypePoints: company.currentGame.hypePoints,
      costs: company.currentGame.costs,
      cashDelta: company.cashDelta,
      featureLogIds: company.currentGame.featureLog.map((entry) => entry.id),
    },
  };
}

function snapshotSalesEvents(ctx) {
  const companyRecordCompany = createSalesCompany();
  const companyRecordGame = createSalesGame({ unitsSold: 120000 });
  const companyRecordBoost = ctx.SalesEvents.getSaleRecord(companyRecordCompany, companyRecordGame);

  const topScoreCompany = createSalesCompany();
  topScoreCompany.topScoreAchievements = 2;
  const topScoreGame = createSalesGame({
    score: 8.5,
    reviews: [
      { score: 8, reviewerName: 'A', message: 'Good' },
      { score: 9, reviewerName: 'B', message: 'Great' },
    ],
  });
  const topScoreBoost = ctx.SalesEvents.getTopScoreSalesEvent(topScoreCompany, topScoreGame);

  const hypedBoldGreatBoost = ctx.SalesEvents.getHypedGameEvent(createSalesCompany(), createSalesGame({
    score: 9,
    flags: { interviewHyped: { decision: true, source: { name: 'Daily' } } },
  }));
  const hypedHumbleGoodBoost = ctx.SalesEvents.getHypedGameEvent(createSalesCompany(), createSalesGame({
    score: 7.5,
    flags: { interviewHyped: { decision: false, source: { name: 'Daily' } } },
  }));

  return {
    notificationSources: ctx.SalesEvents.getAllNotificationsObjects().map((entry) => entry.id),
    registeredSources: ctx.General.registeredSources.length,
    companyRecordBoost,
    companyRecordFlags: companyRecordCompany.flags,
    companyRecordGameFlags: companyRecordGame.flags,
    companyRecordNotifications: snapshotNotifications(companyRecordCompany.notifications),
    topScoreBoost,
    topScoreGameFlags: topScoreGame.flags,
    topScoreNotifications: snapshotNotifications(topScoreCompany.notifications),
    hypedBoldGreatBoost,
    hypedHumbleGoodBoost,
    possibleSourcesCount: ctx.SalesEvents.getPossibleSources(createSalesCompany()).length,
  };
}

function snapshotKnowledge(ctx) {
  ctx.General._ctx = ctx;
  ctx.Missions._ctx = ctx;
  ctx.Platforms._ctx = ctx;
  const company = createKnowledgeCompany(ctx);
  const game = createKnowledgeGame(ctx);
  const mission = { id: 'Engine', genreWeightings: [1, 0.7, 0.7, 0.9, 0.9, 0.6] };
  const platform = { id: 'PC', genreWeightings: [0.9, 1, 0.9, 1, 1, 0.6], audienceWeightings: [0.8, 0.9, 1] };
  const topic = { id: 'Sports', audienceWeightings: [1, 1, 0.8] };

  ctx.GameManager.company = company;
  ctx.Knowledge.setComboKnowledge(company, game);
  ctx.Knowledge.setMissionWeightingKnowledge(company, mission, game);
  ctx.Knowledge.setPlatformGenreWeightingKnowledge(company, platform, ctx.GameGenre.Action);
  ctx.Knowledge.setPlatformAudienceWeightingKnowledge(company, platform, 'young');
  ctx.Knowledge.setTopicAudienceWeightingKnowledge(company, topic, 'mature');
  ctx.Knowledge.setTrainingKnowledge({ id: 'designTraining', tF: 0.2, dF: 1, rF: 0.1, sF: 0 });

  return {
    hasCombo: Boolean(ctx.Knowledge.hasComboKnowledge(company, game)),
    comboHint: ctx.Knowledge.getComboHintText(game),
    factorSymbols: [1, 0.9, 0.8, 0.7, 0.6].map((factor) => ctx.Knowledge.getFactorAdj(factor)),
    missionDisplays: [0.6, 0.7, 0.8, 0.9, 1].map((factor) =>
      ctx.Knowledge.getMissionWeightingDisplayText(factor)
    ),
    missionHint: ctx.Knowledge.getMissionWeightingHint(mission, game),
    platformGenre: ctx.Knowledge.getPlatformGenreWeightingKnowledge(company, platform),
    platformAudience: ctx.Knowledge.getPlatformAudienceWeightingKnowledge(company, platform),
    topicAudience: ctx.Knowledge.getTopicAudienceWeightingKnowledge(company, topic),
    trainingKnown: Boolean(ctx.Knowledge.hasTrainingKnowledge({ id: 'designTraining' })),
    trainingHtml: ctx.Knowledge.getTrainingKnowledgeHtml({ id: 'designTraining', tF: 0.2, dF: 1, rF: 0.1, sF: 0 }),
    merged: ctx.Knowledge.merge(
      JSON.stringify({
        combos: [{ topicId: 'Sports', genreId: 'Action' }],
        platformKnowledge: [{ id: 'PC', genreWeightings: [0, 1, 0, 0, 0, 0] }],
      }),
      JSON.stringify({
        combos: [{ topicId: 'Sports', genreId: 'Action', secondGenreId: 'Casual' }],
        platformKnowledge: [{ id: 'PC', genreWeightings: [0.9, 0, 0.9, 1, 1, 0.6] }],
        trainingKnowledge: [{ id: 'techTraining' }],
      })
    ),
  };
}

function snapshotProjectContracts(ctx) {
  const company = createContractCompany();
  ctx.GameManager.company = company;

  return {
    providers: ctx.ProjectContracts.getAllContracts().map((provider) => provider.id),
    availableGenericIds: ctx.ProjectContracts.getAvailable(company, 'generic').map((contract) => contract.id),
    genericContracts: ctx.ProjectContracts.genericContracts.getContract(company).map(snapshotGenericContract),
  };
}

function snapshotGenericContract(contract) {
  return {
    id: contract.id,
    name: contract.name,
    description: contract.description,
    requiredD: contract.requiredD,
    requiredT: contract.requiredT,
    spawnedD: contract.spawnedD,
    spawnedT: contract.spawnedT,
    payment: contract.payment,
    penalty: contract.penalty,
    weeksToFinish: contract.weeksToFinish,
    rF: contract.rF,
    isGeneric: contract.isGeneric,
    size: contract.size,
    index: contract.index,
    skip: contract.skip,
  };
}

function createMissionGlobals() {
  return {
    General: {
      getMission(id) {
        return this._ctx.Missions.getMissionWithId(id);
      },
    },
    LevelCalculator: {
      getLevelBonusFactor() {
        return 1.05;
      },
      getMissionLevel() {
        return 3;
      },
    },
    GameManager: {
      getCurrentGameProgress() {
        return 0.7;
      },
    },
  };
}

function createSalesEventGlobals() {
  return {
    General: {
      registeredSources: [],
      registerAsNotificationSource(source) {
        this.registeredSources.push(source);
      },
      getGameSizeDurationFactor() {
        return 1;
      },
      getMultiPlatformDurationFactor() {
        return 1;
      },
    },
    Missions: {
      BASE_DURATION: 1800,
      getGenreWeighting() {
        return 1;
      },
    },
    Notification,
    NotificationType: {
      CompanyMilestones: 'milestone',
      SalesReports: 'sales',
    },
    UI: {
      getShortNumberString(value) {
        return String(value);
      },
    },
  };
}

function createKnowledgeGlobals() {
  return {
    GameManager: {},
    GameGenre: null,
    General: {
      getAudienceWeightinIndex(audience) {
        return audience === 'young' ? 0 : audience === 'everyone' ? 1 : audience === 'mature' ? 2 : -1;
      },
      getAudienceWeighting(weightings, audience) {
        return weightings[this.getAudienceWeightinIndex(audience)];
      },
      getShortAudienceLabel(audience) {
        return audience === 'young' ? 'Y' : audience === 'everyone' ? 'E' : audience === 'mature' ? 'M' : '?';
      },
      getAvailableGenres() {
        return this._ctx.GameGenre.getAll();
      },
    },
    Missions: {
      getGenreWeighting(mission, game) {
        return this._ctx.GameGenre.getGenreWeighting(mission.genreWeightings, game.genre, game.secondGenre);
      },
    },
    Platforms: {
      getAudienceWeighting(platforms, audience) {
        return platforms[0].audienceWeightings[this._ctx.General.getAudienceWeightinIndex(audience)];
      },
    },
    DataStore: { loadSlotAsync() {}, saveToSlotAsync() {}, commit() {} },
    Logger: { LogInfo() {} },
  };
}

function createContractGlobals() {
  const topics = [
    { id: 'Sports', name: 'Sports' },
    { id: 'Space', name: 'Space' },
    { id: 'Racing', name: 'Racing' },
  ];
  const platforms = [
    { id: 'PC', name: 'PC', company: 'PC', isCustom: false },
    { id: 'C64', name: 'C64', company: 'Commodore', isCustom: false },
  ];
  const genres = [
    { id: 'Action', name: 'Action' },
    { id: 'Adventure', name: 'Adventure' },
  ];

  return {
    GameManager: {
      gameTime: 0,
      SECONDS_PER_WEEK: 1,
      company: null,
      contractFinished() {},
    },
    Topics: { topics },
    Platforms: {
      getPlatforms() {
        return platforms;
      },
      getPlatformsOnMarket() {
        return platforms;
      },
      doesPlatformSupportGameSize() {
        return true;
      },
    },
    General: {
      getTopicsAvailableForResearch() {
        return [topics[2]];
      },
      getAvailableGenres() {
        return genres;
      },
    },
    UI: {
      getShortNumberString(value) {
        return String(value);
      },
    },
    Notification,
    NotificationType: { AutoPopup: 'auto' },
  };
}

function createMissionCompany(ctx) {
  const game = {
    topic: {
      id: 'Sports',
      genreWeightings: [1, 0.6, 0.6, 1, 0.7, 1],
    },
    genre: ctx.GameGenre.Action,
    secondGenre: ctx.GameGenre.Casual,
    featureLog: runtimeArray([]),
    hypePoints: 0,
    costs: 0,
    flags: {},
  };

  return {
    currentGame: game,
    cashDelta: 0,
    adjustCash(amount) {
      this.cashDelta += amount;
    },
    getRandom() {
      return 0;
    },
  };
}

function createOverrideGame(ctx) {
  return {
    topic: {
      id: 'Override',
      genreWeightings: [1, 1, 1, 1, 1, 1],
      missionOverrides: [
        [0, 0.6, 0, 0, 0, 0, 0, 0, 0],
        [0, 0.7, 0, 0, 0, 0, 0, 0, 0],
        [0, 0.8, 0, 0, 0, 0, 0, 0, 0],
        [0, 0.9, 0, 0, 0, 0, 0, 0, 0],
        [0, 1, 0, 0, 0, 0, 0, 0, 0],
        [0, 0.6, 0, 0, 0, 0, 0, 0, 0],
      ],
    },
    genre: ctx.GameGenre.Action,
    secondGenre: ctx.GameGenre.Casual,
  };
}

function createSalesCompany() {
  return {
    name: 'Studio',
    flags: {},
    notifications: [],
    staff: [{ name: 'Boss' }],
    topScoreAchievements: 1,
    getRandom() {
      return 0.5;
    },
    getCurrentDate() {
      return { year: 30 };
    },
  };
}

function createSalesGame(overrides = {}) {
  return {
    title: 'Game',
    unitsSold: 0,
    score: 0,
    flags: {},
    gameSize: 'small',
    ...overrides,
    reviews: runtimeArray(overrides.reviews || []),
    featureLog: runtimeArray(overrides.featureLog || []),
  };
}

function createKnowledgeCompany(ctx) {
  return {
    knowledge: {},
    researchCompleted: [],
    canSetTargetAudience() {
      return true;
    },
  };
}

function createKnowledgeGame(ctx) {
  return {
    topic: { id: 'Sports', genreWeightings: [1, 0.6, 0.6, 1, 0.7, 1] },
    genre: ctx.GameGenre.Action,
    secondGenre: ctx.GameGenre.Casual,
  };
}

function createContractCompany() {
  return {
    flags: {
      contractssmall: { id: 'contractssmall', seed: 42, expireBy: 100000, contractsDone: [] },
      contractsmedium: { id: 'contractsmedium', seed: 43, expireBy: 100000, contractsDone: [] },
      contractslarge: { id: 'contractslarge', seed: 44, expireBy: 100000, contractsDone: [] },
      mediumContractsEnabled: true,
      largeContractsEnabled: true,
    },
    staff: [{ name: 'Boss' }, { name: 'Dev' }, { name: 'Artist' }],
    topics: [
      { id: 'Sports', name: 'Sports' },
      { id: 'Space', name: 'Space' },
    ],
    gameLog: [{ genre: { id: 'Action' }, topic: { id: 'Sports' } }],
    notifications: [],
    getCurrentDate() {
      return { year: 12 };
    },
    getRandom() {
      return 0.5;
    },
    canDevelopLargeGames() {
      return true;
    },
    canSetTargetAudience() {
      return true;
    },
  };
}

function snapshotNotifications(notifications) {
  return notifications.map((notification) => ({
    header: notification.header,
    text: notification.text,
    type: notification.type,
    previewImage: notification.previewImage,
  }));
}

function Notification(header, text, buttonText, options) {
  if (typeof header === 'object') {
    Object.assign(this, header);
  } else {
    this.header = header;
    this.text = text;
    this.buttonText = buttonText;
    this.options = options;
  }
}

Notification.prototype.adjustCash = function (amount, label) {
  this.cashAdjustment = { amount, label };
};

function runtimeArray(items = []) {
  if (items.first && items.last && items.count && items.max && items.sum) return items;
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
    max: {
      configurable: true,
      value(selector) {
        let best = NaN;
        for (let i = 0; i < this.length; i++) {
          const value = selector ? selector(this[i]) : this[i];
          if (Number.isNaN(best) || value > best) best = value;
        }
        return best;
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
