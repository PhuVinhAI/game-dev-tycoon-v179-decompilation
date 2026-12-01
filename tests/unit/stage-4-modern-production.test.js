import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime, repoRoot } from '../helpers/game-runtime.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

function loadStage4Runtime() {
  return loadRefactorRuntime(
    ['src/domain/simulation/missions.js', 'src/domain/content/research/items.js', 'src/domain/simulation/general.js'],
    {
      LevelCalculator: {
        getFeatureLevel: function(company, itemId) {
          var levels = company._featureLevels || {};
          return levels[itemId] || 0;
        },
        getEnginePartLevel: function(company, itemId) {
          var levels = company._featureLevels || {};
          return levels[itemId] || 0;
        },
        getMissionLevel: function(missionId) {
          return (missionId === 'Dialogs' && this._dialogLevel) ? this._dialogLevel : 0;
        },
        getLevelBonusFactor: function() { return 1; },
        _dialogLevel: 0
      },
      Notification: function() {},
      NotificationType: { NewResearchAvailable: 'NewResearchAvailable' },
      GameManager: { company: null },
      GameFlags: {
        SMALL_GAME_DURATION_FACTOR: 1,
        MEDIUM_GAME_DURATION_FACTOR: 2,
        LARGE_GAME_DURATION_FACTOR: 3,
        AAA_GAME_DURATION_FACTOR: 6,
        MULTIPLATFORM_DURATION_FACTOR: 1.5
      }
    }
  );
}

function createMockCompany(overrides) {
  var company = {
    _featureLevels: {},
    flags: {},
    researchCompleted: [],
    availableResearch: [],
    engineParts: [],
    engines: [],
    specialItems: [],
    canDevelopEngine: function() { return true; },
    canDevelopMMOGames: function() { return false; },
    isLaterOrEqualThan: function(year) { return (overrides.currentYear || 30) >= year; },
    staff: [],
    fans: 0,
    getRandom: function() { return 0.5; }
  };
  for (var key in overrides) {
    if (overrides.hasOwnProperty(key)) company[key] = overrides[key];
  }
  return company;
}

describe('Cân bằng dự án nhiều giai đoạn và nền tảng', () => {
  it('chia đều công việc cho đội tối ưu đạt 100% ở mọi quy mô', () => {
    const { General } = loadStage4Runtime();
    for (const [gameSize, phases, staffCount] of [
      ['small', 3, 1], ['medium', 3, 3], ['large', 4, 5], ['aaa', 4, 6],
    ]) {
      const member = { flags: { workload: phases * 100 / staffCount } };
      expect(General.getEffectiveWorkload(member, { gameSize })).toBeCloseTo(100);
      expect(General.getEffectiveWorkload(member, { gameSize }, 1.25 * member.flags.workload))
        .toBeCloseTo(125);
    }
  });

  it('engine tối ưu chỉ giảm chi phí port và chi phí tăng theo số hệ máy', () => {
    const { General, GameFlags } = loadStage4Runtime();
    GameFlags.MULTIPLATFORM_DURATION_FACTOR = 1.45;
    const game = { platforms: [{}], engine: { parts: [{ id: 'MultiPlatformOptimized' }] } };
    expect(General.getMultiPlatformCostFactor(game)).toBe(1);
    game.platforms.push({});
    expect(General.getMultiPlatformCostFactor(game)).toBeCloseTo(1.225);
    game.platforms.push({});
    expect(General.getMultiPlatformCostFactor(game)).toBeGreaterThan(1.225);
    game.engine = null;
    expect(General.getMultiPlatformCostFactor(game)).toBeGreaterThan(1.225 ** 2);
  });
});

function createMockGame(overrides) {
  var game = {
    gameSize: 'small',
    platforms: [{ id: 'pc' }],
    features: [],
    flags: {},
    engine: null
  };
  for (var key in overrides) {
    if (overrides.hasOwnProperty(key)) game[key] = overrides[key];
  }
  return game;
}

const STAGE4_MISSION_IDS = ['Performance Optimization', 'QA & Playtesting', 'Accessibility & Localization'];
const STAGE4_PART_IDS = [
  'RenderDocFrameCapture', 'PIXOnWindows', 'NVIDIANsightGraphics', 'UnrealInsights',
  'D3D12PSOCache', 'NVIDIAAftermath', 'FSR3FrameGeneration',
  'GoogleTest', 'JenkinsCI', 'Crashpad', 'UnityTestFramework', 'SentryCrashAnalytics',
  'UnrealGauntlet', 'OpenTelemetry',
  'WebVTTSubtitles', 'SteamInputAPI', 'ICULocalization', 'XLIFFPipeline',
  'HarfBuzzTextShaping', 'XboxAccessibilityGuidelines', 'MGATS'
];

describe('Stage 4: Modern Production Features', function() {
  it('có đúng 3 mission Stage 4 trong catalog', function() {
    var ctx = loadStage4Runtime();
    expect(ctx.Missions.Stage4Missions.length).toBe(3);
    ctx.Missions.Stage4Missions.forEach(function(mission, index) {
      expect(mission.id).toBe(STAGE4_MISSION_IDS[index]);
      expect(mission.missionType).toBe('dev');
      expect(mission.genreWeightings.length).toBe(20);
    });
  });

  it('Small/Medium game có 9 mission chính; Large/AAA/MMO có 12', function() {
    var ctx = loadStage4Runtime();
    expect(ctx.General.getMainMissionCountForGame(createMockGame({ gameSize: 'small' }))).toBe(9);
    expect(ctx.General.getMainMissionCountForGame(createMockGame({ gameSize: 'medium' }))).toBe(9);
    expect(ctx.General.getMainMissionCountForGame(createMockGame({ gameSize: 'large' }))).toBe(12);
    expect(ctx.General.getMainMissionCountForGame(createMockGame({ gameSize: 'aaa' }))).toBe(12);
    expect(ctx.General.getMainMissionCountForGame(createMockGame({ gameSize: 'large', flags: { mmo: true } }))).toBe(12);
  });

  it('DevMissions bao gồm cả Stage 4', function() {
    var ctx = loadStage4Runtime();
    expect(ctx.Missions.DevMissions.length).toBe(12);
    STAGE4_MISSION_IDS.forEach(function(id) {
      expect(ctx.Missions.DevMissions.some(function(m) { return m.id === id; })).toBe(true);
    });
  });

  it('có đủ 21 Stage 4 engine part trong Research', function() {
    var ctx = loadStage4Runtime();
    var allItems = ctx.Research.getAllItems();
    STAGE4_PART_IDS.forEach(function(id) {
      expect(allItems.some(function(item) { return item.id === id; })).toBe(true);
    });
  });

  it('Stage 4 parts là engine parts (có enginePoints > 0 và engineCost > 0)', function() {
    var ctx = loadStage4Runtime();
    STAGE4_PART_IDS.forEach(function(id) {
      var item = ctx.Research.getAllItems().find(function(it) { return it.id === id; });
      expect(item).toBeDefined();
      expect(ctx.Research.getEnginePoints(item)).toBeGreaterThan(0);
      expect(ctx.Research.getEngineCost(item)).toBeGreaterThan(0);
    });
  });

  it('Stage 4 part thuộc đúng category mission tương ứng', function() {
    var ctx = loadStage4Runtime();
    var performanceIds = ['RenderDocFrameCapture', 'PIXOnWindows', 'NVIDIANsightGraphics', 'UnrealInsights', 'D3D12PSOCache', 'NVIDIAAftermath', 'FSR3FrameGeneration'];
    var qaIds = ['GoogleTest', 'JenkinsCI', 'Crashpad', 'UnityTestFramework', 'SentryCrashAnalytics', 'UnrealGauntlet', 'OpenTelemetry'];
    var accessibilityIds = ['WebVTTSubtitles', 'SteamInputAPI', 'ICULocalization', 'XLIFFPipeline', 'HarfBuzzTextShaping', 'XboxAccessibilityGuidelines', 'MGATS'];
    performanceIds.forEach(function(id) {
      var item = ctx.Research.getAllItems().find(function(it) { return it.id === id; });
      expect(item.category).toBe('Performance Optimization');
    });
    qaIds.forEach(function(id) {
      var item = ctx.Research.getAllItems().find(function(it) { return it.id === id; });
      expect(item.category).toBe('QA & Playtesting');
    });
    accessibilityIds.forEach(function(id) {
      var item = ctx.Research.getAllItems().find(function(it) { return it.id === id; });
      expect(item.category).toBe('Accessibility & Localization');
    });
  });

  it('Stage 4 part xuất hiện trong màn tạo engine khi đã research', function() {
    var ctx = loadStage4Runtime();
    var company = createMockCompany({});
    var allItems = ctx.Research.getAllItems();
    company.researchCompleted = allItems.slice();
    var availablePartIds = ctx.General.getAvailableEngineParts(company).map(function(item) { return item.id; });
    STAGE4_PART_IDS.forEach(function(id) {
      expect(availablePartIds).toContain(id);
    });
  });

  function getAvailableGameFeatures(Research, General, company, engine) {
    var features = [];
    features = features.concat(Research.StartEngineParts);
    if (engine) {
      var engineFeatures = engine.parts.map(function(part) { return General.getFeature(part.id) }).filter(function(item) { return item; });
      features = features.concat(engineFeatures.filter(function(item) { return -1 === features.indexOf(item); }));
    }
    var researchFeatures = Research.getAllItems().filter(function(item) { return 0 === item.enginePoints && -1 !== company.researchCompleted.indexOf(item); });
    features = features.concat(researchFeatures.filter(function(item) { return -1 === features.indexOf(item); }));
    return features;
  }

  it('Stage 4 part hiện trong feature pool khi engine của game có part đó', function() {
    var ctx = loadStage4Runtime();
    var company = createMockCompany({});
    var engine = { parts: [ctx.Research.getAllItems().find(function(it) { return it.id === 'RenderDocFrameCapture'; })] };
    var availableFeatureIds = getAvailableGameFeatures(ctx.Research, ctx.General, company, engine).map(function(item) { return item.id; });
    expect(availableFeatureIds).toContain('RenderDocFrameCapture');
  });

  it('Stage 4 part KHÔNG hiện trong feature pool nếu engine không có part đó', function() {
    var ctx = loadStage4Runtime();
    var company = createMockCompany({});
    var engine = { parts: [] };
    var availableFeatureIds = getAvailableGameFeatures(ctx.Research, ctx.General, company, engine).map(function(item) { return item.id; });
    STAGE4_PART_IDS.forEach(function(id) {
      expect(availableFeatureIds).not.toContain(id);
    });
  });

  it('Research xong nhưng chưa đưa vào engine thì part không hiện trong feature pool', function() {
    var ctx = loadStage4Runtime();
    var company = createMockCompany({});
    company.researchCompleted = ctx.Research.getAllItems().filter(function(item) { return item.id === 'RenderDocFrameCapture'; });
    var engine = { parts: [] };
    var availableFeatureIds = getAvailableGameFeatures(ctx.Research, ctx.General, company, engine).map(function(item) { return item.id; });
    expect(availableFeatureIds).not.toContain('RenderDocFrameCapture');
  });

  it('unlock RenderDocFrameCapture cần Programmable Shaders hoặc PBR', function() {
    var ctx = loadStage4Runtime();
    var company = createMockCompany({});
    var item = ctx.Research.getAllItems().find(function(it) { return it.id === 'RenderDocFrameCapture'; });
    expect(item.canResearch(company)).toBe(false);
    company._featureLevels['3D Graphics V4'] = 3;
    expect(item.canResearch(company)).toBe(true);
    company._featureLevels['3D Graphics V4'] = 0;
    company._featureLevels['3D Graphics V5'] = 3;
    expect(item.canResearch(company)).toBe(true);
  });

  it('unlock GoogleTest cần Large Games', function() {
    var ctx = loadStage4Runtime();
    var company = createMockCompany({});
    var item = ctx.Research.getAllItems().find(function(it) { return it.id === 'GoogleTest'; });
    expect(item.canResearch(company)).toBe(false);
    company.researchCompleted = [ctx.Research.getAllItems().find(function(it) { return it.id === 'LargeGames'; })];
    expect(item.canResearch(company)).toBe(true);
  });

  it('unlock JenkinsCI cần GoogleTest', function() {
    var ctx = loadStage4Runtime();
    var company = createMockCompany({});
    var item = ctx.Research.getAllItems().find(function(it) { return it.id === 'JenkinsCI'; });
    expect(item.canResearch(company)).toBe(false);
    company.researchCompleted = [ctx.Research.getAllItems().find(function(it) { return it.id === 'GoogleTest'; })];
    expect(item.canResearch(company)).toBe(true);
  });

  it('unlock WebVTTSubtitles cần Large Games + Dialogues level đủ cao', function() {
    var ctx = loadStage4Runtime();
    var company = createMockCompany({});
    var item = ctx.Research.getAllItems().find(function(it) { return it.id === 'WebVTTSubtitles'; });
    expect(item.canResearch(company)).toBe(false);
    company.researchCompleted = [ctx.Research.getAllItems().find(function(it) { return it.id === 'LargeGames'; })];
    ctx.LevelCalculator._dialogLevel = 5;
    expect(item.canResearch(company)).toBe(true);
    ctx.LevelCalculator._dialogLevel = 4;
    expect(item.canResearch(company)).toBe(false);
  });

  it('Performance Optimization giảm duration/cost của feature hiệu năng', function() {
    var ctx = loadStage4Runtime();
    var company = createMockCompany({});
    ctx.GameManager.company = company;
    var dxr = ctx.Research.getAllItems().find(function(it) { return it.id === 'DirectXRaytracing'; });
    var gameWithout = createMockGame({ gameSize: 'small', platforms: [{ id: 'pc' }], engine: { parts: [] }, features: [] });
    var costWithout = ctx.Research.getDevCost(dxr, gameWithout);
    var gameWith = createMockGame({ gameSize: 'small', platforms: [{ id: 'pc' }], engine: { parts: [{ id: 'RenderDocFrameCapture', category: 'Performance Optimization' }] }, features: [] });
    var costWith = ctx.Research.getDevCost(dxr, gameWith);
    expect(costWith).toBeLessThan(costWithout);
  });

  it('tính giảm chi phí chuyển hệ máy một lần cho feature phổ thông', () => {
    const { General, Research } = loadStage4Runtime();
    const game = createMockGame({
      gameSize: 'small',
      platforms: [{ id: 'PC' }],
      engine: { parts: [{ id: 'RenderDocFrameCapture', category: 'Performance Optimization' }] },
      features: [],
    });
    const feature = { id: 'engine-test-feature', v: 14 };
    expect(Research.getDevCost(feature, game)).toBe(400000);
    game.platforms.push({ id: 'Switch' });
    expect(General.getMultiPlatformCostFactor(game)).toBeCloseTo(1.475);
    expect(Research.getDevCost(feature, game)).toBe(590000);
  });

  it('QA & Playtesting giảm bug penalty factor', function() {
    var ctx = loadStage4Runtime();
    var gameWithout = createMockGame({});
    var gameWith = createMockGame({ engine: { parts: [{ id: 'GoogleTest', category: 'QA & Playtesting' }] } });
    expect(ctx.General.getQABugPenaltyFactor(gameWithout)).toBe(1);
    expect(ctx.General.getQABugPenaltyFactor(gameWith)).toBeLessThan(1);
  });

  it('Accessibility & Localization tăng sales reach factor', function() {
    var ctx = loadStage4Runtime();
    var gameWithout = createMockGame({});
    var gameWith = createMockGame({ engine: { parts: [{ id: 'WebVTTSubtitles', category: 'Accessibility & Localization' }] } });
    expect(ctx.General.getAccessibilityReachFactor(gameWithout)).toBe(1);
    expect(ctx.General.getAccessibilityReachFactor(gameWith)).toBeGreaterThan(1);
  });

  it('review timeShare dùng duration chuẩn theo stage thực tế (có nhân game size factor)', function() {
    var ctx = loadStage4Runtime();
    var game = createMockGame({ gameSize: 'large', platforms: [{ id: 'pc' }, { id: 'xbox' }] });
    var base = ctx.General.getDevStageDurationBase(game);
    expect(base).toBeGreaterThan(3 * ctx.Missions.BASE_DURATION);
  });

  it('progress chuẩn không vượt quá 100% với Large/AAA (12 mission)', function() {
    var ctx = loadStage4Runtime();
    var game = createMockGame({ gameSize: 'large', platforms: [{ id: 'pc' }] });
    var total = ctx.Missions.BASE_DURATION * ctx.General.getMainMissionCountForGame(game) * ctx.General.getGameSizeDurationFactor(game.gameSize) * ctx.General.getMultiPlatformDurationFactor(game);
    expect(total).toBe(12 * ctx.Missions.BASE_DURATION * 3);
  });

  it('vi.js có bản dịch cho tên mission và part Stage 4 mới', function() {
    var ctx = loadStage4Runtime();
    var viContent = readFileSync(join(repoRoot, 'game/i18n/languages/vi.js'), 'utf8');
    var requiredNames = STAGE4_MISSION_IDS.concat(STAGE4_PART_IDS.map(function(id) {
      var item = ctx.Research.getAllItems().find(function(it) { return it.id === id; });
      return item ? item.name : id;
    }));
    var missing = [];
    requiredNames.forEach(function(value) {
      var regex = new RegExp('"value": "' + value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"');
      regex.test(viContent) || missing.push(value);
    });
    expect(missing).toEqual([]);
  });
});

