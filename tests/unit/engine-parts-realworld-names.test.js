import { describe, expect, it } from 'vitest';
import { createGameSandbox, loadRefactorRuntime, repoRoot } from '../helpers/game-runtime.js';

function loadResearchRuntime() {
  return loadRefactorRuntime(
    ['src/domain/content/research/items.js', 'src/domain/simulation/general.js'],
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
        getMissionLevel: function() { return 0; },
        getLevelBonusFactor: function() { return 1; }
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

const NEW_STAGE_FEATURE_IDS_2020_2026 = [
  'DX12Ultimate', 'VariableRateShading', 'MeshShaders', 'SamplerFeedbackStreaming',
  'DirectXRaytracing', 'DLSS2', 'FSR', 'DirectStorage', 'OpenXR10', 'DolbyAtmos',
  'UE5Nanite', 'UE5Lumen', 'UE5WorldPartition', 'MetaHumanCreator', 'MetaHumanAnimator',
  'IntelXeSS', 'DLSS3FrameGeneration', 'DLSS4MultiFrameGeneration', 'PathTracing',
  'DirectXNeuralRendering', 'ShaderExecutionReordering', 'CooperativeVectors'
];

const NEW_STAGE_FEATURE_SPECS_2020_2026 = [
  { id: 'DX12Ultimate', v: 10 },
  { id: 'VariableRateShading', v: 10 },
  { id: 'MeshShaders', v: 10 },
  { id: 'SamplerFeedbackStreaming', v: 10 },
  { id: 'DirectXRaytracing', v: 12 },
  { id: 'DLSS2', v: 12 },
  { id: 'FSR', v: 10 },
  { id: 'DirectStorage', v: 10 },
  { id: 'OpenXR10', v: 10 },
  { id: 'DolbyAtmos', v: 10 },
  { id: 'UE5Nanite', v: 12 },
  { id: 'UE5Lumen', v: 12 },
  { id: 'UE5WorldPartition', v: 10 },
  { id: 'MetaHumanCreator', v: 10 },
  { id: 'MetaHumanAnimator', v: 12 },
  { id: 'IntelXeSS', v: 12 },
  { id: 'DLSS3FrameGeneration', v: 14 },
  { id: 'DLSS4MultiFrameGeneration', v: 14 },
  { id: 'PathTracing', v: 14 },
  { id: 'DirectXNeuralRendering', v: 14 },
  { id: 'ShaderExecutionReordering', v: 14 },
  { id: 'CooperativeVectors', v: 14 }
];

describe('Engine part real-world names: id giữ nguyên, name đổi đúng', function() {
  it('id cũ không đổi — save/mod không vỡ', function() {
    var ctx = loadResearchRuntime();
    var preservedIds = [
      'Text Based', '2D Graphics V1', '2D Graphics V2', '2D Graphics V3', '2D Graphics V4', '2D Graphics V5',
      '3D Graphics V1', '3D Graphics V2', '3D Graphics V3', '3D Graphics V4', '3D Graphics V5', '3D Graphics V6', '3D Graphics V7',
      'Stereoscopic 3D',
      'Basic Sound', 'Mono sound', 'Stereo sound', 'Soundtrack', 'Surround sound', 'Orchestral Soundtrack',
      'AI', 'AI Companions', 'Self learning AI',
      'Video playback', 'Basic physics', 'Advanced Physics', 'Mod support', 'Online play', 'mmoSupport', 'MultiPlatformOptimized', 'vrHeadset',
      'DRMV1', 'DRMV2', 'DRMV3', 'DRMV4', 'DRMV5', 'DRMV6'
    ];
    var allItems = ctx.Research.getAllItems();
    for (var i = 0; i < preservedIds.length; i++) {
      var found = allItems.some(function(item) { return item.id === preservedIds[i]; });
      expect(found, 'id "' + preservedIds[i] + '" phải tồn tại trong getAllItems()').toBe(true);
    }
  });

  it('name hiển thị đổi sang tên công nghệ thật', function() {
    var ctx = loadResearchRuntime();
    var expectedNames = {
      'Text Based': 'Text Parser',
      '2D Graphics V1': 'Tilemap Renderer',
      '2D Graphics V2': 'Sprite Animation System',
      '2D Graphics V3': 'Parallax Scrolling',
      '2D Graphics V4': 'Alpha Blending & Scaling',
      '2D Graphics V5': 'Hardware-Accelerated 2D',
      '3D Graphics V1': 'Flat-Shaded Polygon Renderer',
      '3D Graphics V2': 'Texture Mapping',
      '3D Graphics V3': 'Z-Buffering & Gouraud Shading',
      '3D Graphics V4': 'Programmable Shaders',
      '3D Graphics V5': 'Physically Based Rendering (PBR)',
      '3D Graphics V6': 'DirectX 11 Tessellation',
      '3D Graphics V7': 'Deferred Rendering Pipeline',
      'Basic Sound': 'PSG / PCM Sound',
      'Mono sound': 'Mono PCM Audio',
      'Stereo sound': 'Stereo PCM Audio',
      'Soundtrack': 'MIDI Soundtrack',
      'Surround sound': 'Dolby Digital 5.1',
      'Orchestral Soundtrack': 'Live Orchestral Recording',
      'AI': 'Behavior Trees',
      'AI Companions': 'Companion AI',
      'Self learning AI': 'Reinforcement Learning NPCs',
      'Video playback': 'MPEG-1 FMV Playback',
      'Basic physics': 'Rigid Body Physics',
      'Advanced Physics': 'Havok Physics',
      'Mod support': 'Lua Scripting API',
      'Online play': 'Client-Server Netcode',
      'mmoSupport': 'Sharded MMO Server Architecture',
      'MultiPlatformOptimized': 'SDL 2 Platform Layer',
      'vrHeadset': 'OpenXR',
      'DRMV1': 'CD Key',
      'DRMV2': 'SafeDisc',
      'DRMV3': 'SecuROM',
      'DRMV4': 'Steamworks DRM',
      'DRMV5': 'Denuvo Anti-Tamper',
      'DRMV6': 'Always-online DRM'
    };
    var allItems = ctx.Research.getAllItems();
    for (var id in expectedNames) {
      if (!expectedNames.hasOwnProperty(id)) continue;
      var item = allItems.find(function(it) { return it.id === id; });
      expect(item, 'item với id "' + id + '" phải tồn tại').toBeDefined();
      if (item) {
        expect(item.name, 'name của id "' + id + '"').toBe(expectedNames[id]);
      }
    }
  });
});

describe('22 stage feature mới (2020-2026)', function() {
  it('đủ 22 feature mới tồn tại trong getAllItems()', function() {
    var ctx = loadResearchRuntime();
    expect(NEW_STAGE_FEATURE_IDS_2020_2026.length).toBe(22);
    var allItems = ctx.Research.getAllItems();
    for (var i = 0; i < NEW_STAGE_FEATURE_IDS_2020_2026.length; i++) {
      var found = allItems.some(function(item) { return item.id === NEW_STAGE_FEATURE_IDS_2020_2026[i]; });
      expect(found, 'feature mới "' + NEW_STAGE_FEATURE_IDS_2020_2026[i] + '" phải tồn tại').toBe(true);
    }
  });

  it('chi phí research/dev theo v, nhưng không tính như engine part', function() {
    var ctx = loadResearchRuntime();
    var expectedByV = { 10: { pointsCost: 150, duration: 20000, devCost: 150000 }, 12: { pointsCost: 250, duration: 25000, devCost: 300000 }, 14: { pointsCost: 300, duration: 30000, devCost: 400000 } };
    var allItems = ctx.Research.getAllItems();
    for (var i = 0; i < NEW_STAGE_FEATURE_SPECS_2020_2026.length; i++) {
      var item = allItems.find(function(it) { return it.id === NEW_STAGE_FEATURE_SPECS_2020_2026[i].id; });
      expect(item, 'item "' + NEW_STAGE_FEATURE_SPECS_2020_2026[i].id + '"').toBeDefined();
      if (!item) continue;
      var expected = expectedByV[NEW_STAGE_FEATURE_SPECS_2020_2026[i].v];
      expect(ctx.Research.getPointsCost(item)).toBe(expected.pointsCost);
      expect(ctx.Research.getDuration(item)).toBe(expected.duration);
      expect(ctx.Research.getDevCost(item)).toBe(expected.devCost);
      expect(ctx.Research.getEnginePoints(item)).toBe(0);
      expect(ctx.Research.getEngineCost(item)).toBe(0);
    }
  });

  it('UE5Nanite là stage feature, không còn dùng engine points override', function() {
    var ctx = loadResearchRuntime();
    var nanite = ctx.Research.getAllItems().find(function(it) { return 'UE5Nanite' === it.id; });
    expect(nanite).toBeDefined();
    expect(ctx.Research.getEnginePoints(nanite)).toBe(0);
    expect(ctx.Research.getEngineCost(nanite)).toBe(0);
  });

  it('unlock all research không đưa 22 feature mới vào màn tạo engine', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({});
    var allItems = ctx.Research.getAllItems();
    company.researchCompleted = allItems.slice();
    var availablePartIds = ctx.General.getAvailableEngineParts(company).map(function(item) { return item.id; });
    for (var i = 0; i < NEW_STAGE_FEATURE_IDS_2020_2026.length; i++) {
      expect(availablePartIds).not.toContain(NEW_STAGE_FEATURE_IDS_2020_2026[i]);
    }
  });

  it('unlock all research đưa 22 feature mới vào feature pool làm game', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({});
    ctx.GameManager.company = company;
    var allItems = ctx.Research.getAllItems();
    company.researchCompleted = allItems.slice();
    company.specialItems = [];
    var availableFeatureIds = ctx.Research.StartEngineParts.slice()
      .concat(ctx.Research.getAllItems().filter(function(item) { return 0 === item.enginePoints && -1 != company.researchCompleted.indexOf(item) }))
      .map(function(item) { return item.id; });
    for (var i = 0; i < NEW_STAGE_FEATURE_IDS_2020_2026.length; i++) {
      expect(availableFeatureIds).toContain(NEW_STAGE_FEATURE_IDS_2020_2026[i]);
    }
  });

  it('feature mới dùng trong game nằm ở các stage phát triển thật', function() {
    var ctx = loadResearchRuntime();
    var stageCategories = ['Engine', 'Gameplay', 'Story/Quests', 'Dialogs', 'Level Design', 'AI', 'World Design', 'Graphic', 'Sound'];
    for (var i = 0; i < NEW_STAGE_FEATURE_IDS_2020_2026.length; i++) {
      var item = allItemsFind(ctx.Research.getAllItems(), NEW_STAGE_FEATURE_IDS_2020_2026[i]);
      expect(item).toBeDefined();
      expect(stageCategories).toContain(item.category);
    }
  });

  it('feature mới không có techLevel để không chen vào màn Game Concept', function() {
    var ctx = loadResearchRuntime();
    for (var i = 0; i < NEW_STAGE_FEATURE_IDS_2020_2026.length; i++) {
      var item = allItemsFind(ctx.Research.getAllItems(), NEW_STAGE_FEATURE_IDS_2020_2026[i]);
      expect(item).toBeDefined();
      expect(item.techLevel).toBeUndefined();
    }
  });

  it('unlock chain: DX12Ultimate cần PBR + năm 27+', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 26 });
    company._featureLevels['3D Graphics V5'] = 3;
    var dx12 = ctx.Research.getAllItems().find(function(it) { return 'DX12Ultimate' === it.id; });
    expect(dx12.canResearch(company)).toBe(false);
    company.currentYear = 27;
    company.isLaterOrEqualThan = function(y) { return company.currentYear >= y; };
    expect(dx12.canResearch(company)).toBe(true);
  });

  it('unlock chain: DXR cần DX12Ultimate + PBR', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 27 });
    var dxr = ctx.Research.getAllItems().find(function(it) { return 'DirectXRaytracing' === it.id; });
    company._featureLevels['3D Graphics V5'] = 3;
    company._featureLevels['DX12Ultimate'] = 1;
    expect(dxr.canResearch(company)).toBe(false);
    company._featureLevels['DX12Ultimate'] = 3;
    expect(dxr.canResearch(company)).toBe(true);
  });

  it('unlock chain: DLSS2 cần DXR', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 27 });
    var dlss2 = ctx.Research.getAllItems().find(function(it) { return 'DLSS2' === it.id; });
    company._featureLevels['DirectXRaytracing'] = 1;
    expect(dlss2.canResearch(company)).toBe(false);
    company._featureLevels['DirectXRaytracing'] = 3;
    expect(dlss2.canResearch(company)).toBe(true);
  });

  it('unlock chain: DirectStorage cần DX12Ultimate + năm 29+', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 28 });
    company._featureLevels['DX12Ultimate'] = 3;
    var ds = ctx.Research.getAllItems().find(function(it) { return 'DirectStorage' === it.id; });
    expect(ds.canResearch(company)).toBe(false);
    company.currentYear = 29;
    company.isLaterOrEqualThan = function(y) { return company.currentYear >= y; };
    expect(ds.canResearch(company)).toBe(true);
  });

  it('OpenXR10 cần vrHeadset hoặc flag oculusRiftAnnounced', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 25 });
    var oxr = ctx.Research.getAllItems().find(function(it) { return 'OpenXR10' === it.id; });
    expect(!!oxr.canResearch(company)).toBe(false);
    company._featureLevels['vrHeadset'] = 3;
    expect(!!oxr.canResearch(company)).toBe(true);
    company._featureLevels['vrHeadset'] = 0;
    company.flags.oculusRiftAnnounced = true;
    expect(!!oxr.canResearch(company)).toBe(true);
  });

  it('DolbyAtmos cần Dolby Digital 5.1 (Surround sound)', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 27 });
    var da = ctx.Research.getAllItems().find(function(it) { return 'DolbyAtmos' === it.id; });
    company._featureLevels['Surround sound'] = 1;
    expect(da.canResearch(company)).toBe(false);
    company._featureLevels['Surround sound'] = 3;
    expect(da.canResearch(company)).toBe(true);
  });

  it('UE5Nanite cần MeshShaders + DirectStorage', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 29 });
    var nanite = ctx.Research.getAllItems().find(function(it) { return 'UE5Nanite' === it.id; });
    company._featureLevels['MeshShaders'] = 3;
    company._featureLevels['DirectStorage'] = 1;
    expect(nanite.canResearch(company)).toBe(false);
    company._featureLevels['DirectStorage'] = 3;
    expect(nanite.canResearch(company)).toBe(true);
  });

  it('UE5Lumen cần DXR hoặc PBR + Nanite', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 29 });
    var lumen = ctx.Research.getAllItems().find(function(it) { return 'UE5Lumen' === it.id; });
    company._featureLevels['DirectXRaytracing'] = 3;
    expect(lumen.canResearch(company)).toBe(true);
    company._featureLevels['DirectXRaytracing'] = 0;
    company._featureLevels['3D Graphics V5'] = 3;
    company._featureLevels['UE5Nanite'] = 3;
    expect(lumen.canResearch(company)).toBe(true);
    company._featureLevels['UE5Nanite'] = 0;
    expect(lumen.canResearch(company)).toBe(false);
  });

  it('UE5WorldPartition cần Open world + DirectStorage', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 29 });
    var wp = ctx.Research.getAllItems().find(function(it) { return 'UE5WorldPartition' === it.id; });
    company._featureLevels['Open world'] = 3;
    company._featureLevels['DirectStorage'] = 1;
    expect(wp.canResearch(company)).toBe(false);
    company._featureLevels['DirectStorage'] = 3;
    expect(wp.canResearch(company)).toBe(true);
  });

  it('MetaHumanAnimator cần MetaHumanCreator + Voice over', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 30 });
    var mha = ctx.Research.getAllItems().find(function(it) { return 'MetaHumanAnimator' === it.id; });
    company._featureLevels['MetaHumanCreator'] = 3;
    company._featureLevels['Voice over'] = 1;
    expect(mha.canResearch(company)).toBe(false);
    company._featureLevels['Voice over'] = 3;
    expect(mha.canResearch(company)).toBe(true);
  });

  it('PathTracing cần DXR + SER', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 30 });
    var pt = ctx.Research.getAllItems().find(function(it) { return 'PathTracing' === it.id; });
    company._featureLevels['DirectXRaytracing'] = 3;
    company._featureLevels['ShaderExecutionReordering'] = 1;
    expect(pt.canResearch(company)).toBe(false);
    company._featureLevels['ShaderExecutionReordering'] = 3;
    expect(pt.canResearch(company)).toBe(true);
  });

  it('DirectXNeuralRendering cần DX12Ultimate + DLSS2 hoặc XeSS', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 32 });
    var dnr = ctx.Research.getAllItems().find(function(it) { return 'DirectXNeuralRendering' === it.id; });
    company._featureLevels['DX12Ultimate'] = 3;
    expect(dnr.canResearch(company)).toBe(false);
    company._featureLevels['DLSS2'] = 3;
    expect(dnr.canResearch(company)).toBe(true);
    company._featureLevels['DLSS2'] = 0;
    company._featureLevels['IntelXeSS'] = 3;
    expect(dnr.canResearch(company)).toBe(true);
  });

  it('DLSS4MultiFrameGeneration cần DLSS3 + DirectXNeuralRendering', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 32 });
    var dlss4 = ctx.Research.getAllItems().find(function(it) { return 'DLSS4MultiFrameGeneration' === it.id; });
    company._featureLevels['DLSS3FrameGeneration'] = 3;
    company._featureLevels['DirectXNeuralRendering'] = 1;
    expect(dlss4.canResearch(company)).toBe(false);
    company._featureLevels['DirectXNeuralRendering'] = 3;
    expect(dlss4.canResearch(company)).toBe(true);
  });

  it('CooperativeVectors cần DirectXNeuralRendering', function() {
    var ctx = loadResearchRuntime();
    var company = createMockCompany({ currentYear: 32 });
    var cv = ctx.Research.getAllItems().find(function(it) { return 'CooperativeVectors' === it.id; });
    company._featureLevels['DirectXNeuralRendering'] = 1;
    expect(cv.canResearch(company)).toBe(false);
    company._featureLevels['DirectXNeuralRendering'] = 3;
    expect(cv.canResearch(company)).toBe(true);
  });
});

function allItemsFind(items, id) {
  return items.find(function(item) { return item.id === id; });
}

describe('Synergy buffs: raytracing penalty và DirectStorage benefit', function() {
  it('getRaytracingCostFactor = 1 khi game chưa chọn upscaler/SER', function() {
    var ctx = loadResearchRuntime();
    var game = { engine: null };
    expect(ctx.General.getRaytracingCostFactor(game, 'DirectXRaytracing')).toBe(1);
  });

  it('DLSS2 giảm 20% chi phí DXR (factor = 0.8)', function() {
    var ctx = loadResearchRuntime();
    var game = { engine: { parts: [{ id: 'DLSS2' }, { id: 'DirectXRaytracing' }] } };
    expect(ctx.General.getRaytracingCostFactor(game, 'DirectXRaytracing')).toBeCloseTo(0.8, 4);
  });

  it('FSR giảm 15% chi phí DXR (factor = 0.85)', function() {
    var ctx = loadResearchRuntime();
    var game = { engine: { parts: [{ id: 'FSR' }, { id: 'DirectXRaytracing' }] } };
    expect(ctx.General.getRaytracingCostFactor(game, 'DirectXRaytracing')).toBeCloseTo(0.85, 4);
  });

  it('DLSS2 + SER cộng dồn (factor = 0.8 * 0.9 = 0.72)', function() {
    var ctx = loadResearchRuntime();
    var game = { engine: { parts: [{ id: 'DLSS2' }, { id: 'ShaderExecutionReordering' }, { id: 'DirectXRaytracing' }] } };
    expect(ctx.General.getRaytracingCostFactor(game, 'DirectXRaytracing')).toBeCloseTo(0.72, 4);
  });

  it('DLSS2 + SER vẫn buff DXR khi chúng là stage features', function() {
    var ctx = loadResearchRuntime();
    var game = {
      engine: { parts: [] },
      features: [{ id: 'DLSS2' }, { id: 'ShaderExecutionReordering' }, { id: 'DirectXRaytracing' }]
    };
    expect(ctx.General.hasEnginePart(game, 'DLSS2')).toBe(true);
    expect(ctx.General.getRaytracingCostFactor(game, 'DirectXRaytracing')).toBeCloseTo(0.72, 4);
  });

  it('getRaytracingCostFactor = 1 cho feature không phải RT', function() {
    var ctx = loadResearchRuntime();
    var game = { engine: { parts: [{ id: 'DLSS2' }] } };
    expect(ctx.General.getRaytracingCostFactor(game, '2D Graphics V5')).toBe(1);
  });

  it('getDirectStorageBenefitFactor = 1 khi game không có DirectStorage', function() {
    var ctx = loadResearchRuntime();
    var game = { engine: { parts: [] } };
    expect(ctx.General.getDirectStorageBenefitFactor(game, 'DirectStorage')).toBe(1);
  });

  it('DirectStorage giảm 10% chi phí streaming feature (factor = 0.9)', function() {
    var ctx = loadResearchRuntime();
    var game = { engine: { parts: [{ id: 'DirectStorage' }] } };
    expect(ctx.General.getDirectStorageBenefitFactor(game, 'DirectStorage')).toBeCloseTo(0.9, 4);
  });

  it('DirectStorage + WorldPartition giảm tối đa 15% (factor = 0.85)', function() {
    var ctx = loadResearchRuntime();
    var game = { engine: { parts: [{ id: 'DirectStorage' }, { id: 'UE5WorldPartition' }] } };
    expect(ctx.General.getDirectStorageBenefitFactor(game, 'SamplerFeedbackStreaming')).toBeCloseTo(0.85, 4);
  });

  it('DirectStorage + WorldPartition vẫn buff streaming khi chúng là stage features', function() {
    var ctx = loadResearchRuntime();
    var game = {
      engine: { parts: [] },
      features: [{ id: 'DirectStorage' }, { id: 'UE5WorldPartition' }]
    };
    expect(ctx.General.getDirectStorageBenefitFactor(game, 'SamplerFeedbackStreaming')).toBeCloseTo(0.85, 4);
  });

  it('Research.getDevCost áp dụng buff từ stage features đã chọn', function() {
    var ctx = loadResearchRuntime();
    var allItems = ctx.Research.getAllItems();
    var dxr = allItems.find(function(it) { return 'DirectXRaytracing' === it.id; });
    var streaming = allItems.find(function(it) { return 'SamplerFeedbackStreaming' === it.id; });
    var game = {
      gameSize: 'small',
      platforms: [{ id: 'pc' }],
      engine: { parts: [] },
      features: [{ id: 'DLSS2' }, { id: 'DirectStorage' }, { id: 'UE5WorldPartition' }]
    };

    expect(ctx.Research.getDevCost(dxr, game)).toBe(240000);
    expect(ctx.Research.getDevCost(streaming, game)).toBe(127000);
  });

  it('Research.getDevCost áp dụng buff từ feature đang tick trong cùng popup stage', function() {
    var ctx = loadResearchRuntime();
    var allItems = ctx.Research.getAllItems();
    var dxr = allItems.find(function(it) { return 'DirectXRaytracing' === it.id; });
    var streaming = allItems.find(function(it) { return 'SamplerFeedbackStreaming' === it.id; });
    var selectedFeatures = [{ id: 'DLSS2' }, { id: 'DirectStorage' }, { id: 'UE5WorldPartition' }, dxr, streaming];
    var game = {
      gameSize: 'small',
      platforms: [{ id: 'pc' }],
      engine: { parts: [] },
      features: []
    };

    expect(ctx.Research.getDevCost(dxr, game, selectedFeatures)).toBe(240000);
    expect(ctx.Research.getDevCost(streaming, game, selectedFeatures)).toBe(127000);
  });

  it('synergy factor không làm factor âm hay bằng 0', function() {
    var ctx = loadResearchRuntime();
    var game = { engine: { parts: [{ id: 'DLSS2' }, { id: 'FSR' }, { id: 'IntelXeSS' }, { id: 'ShaderExecutionReordering' }, { id: 'DLSS3FrameGeneration' }, { id: 'DLSS4MultiFrameGeneration' }, { id: 'CooperativeVectors' }, { id: 'DirectXNeuralRendering' }, { id: 'DirectXRaytracing' }] } };
    var factor = ctx.General.getRaytracingCostFactor(game, 'PathTracing');
    expect(factor).toBeGreaterThan(0);
    expect(factor).toBeLessThanOrEqual(1);
  });
});

describe('Nanite/Lumen/DolbyAtmos getEfficiency contribution buffs', function() {
  it('UE5Nanite tăng contribution 6% cho Large/AAA', function() {
    var ctx = loadResearchRuntime();
    var nanite = ctx.Research.getAllItems().find(function(it) { return 'UE5Nanite' === it.id; });
    expect(nanite.getEfficiency).toBeDefined();
    expect(nanite.getEfficiency({ gameSize: 'large' })).toBeCloseTo(1.06, 4);
    expect(nanite.getEfficiency({ gameSize: 'aaa' })).toBeCloseTo(1.06, 4);
    expect(nanite.getEfficiency({ gameSize: 'small' })).toBe(1);
  });

  it('UE5Lumen tăng contribution 6% khi có Dynamic World/Day-Night/Weather', function() {
    var ctx = loadResearchRuntime();
    var lumen = ctx.Research.getAllItems().find(function(it) { return 'UE5Lumen' === it.id; });
    expect(lumen.getEfficiency).toBeDefined();
    expect(lumen.getEfficiency({ features: [{ id: 'Dynamic World' }] })).toBeCloseTo(1.06, 4);
    expect(lumen.getEfficiency({ features: [{ id: 'Day/Night Cycle' }] })).toBeCloseTo(1.06, 4);
    expect(lumen.getEfficiency({ features: [{ id: 'SomeOtherFeature' }] })).toBe(1);
  });

  it('DolbyAtmos tăng Sound contribution 5% cho Large/AAA', function() {
    var ctx = loadResearchRuntime();
    var da = ctx.Research.getAllItems().find(function(it) { return 'DolbyAtmos' === it.id; });
    expect(da.getEfficiency).toBeDefined();
    expect(da.getEfficiency({ gameSize: 'large' })).toBeCloseTo(1.05, 4);
    expect(da.getEfficiency({ gameSize: 'aaa' })).toBeCloseTo(1.05, 4);
    expect(da.getEfficiency({ gameSize: 'medium' })).toBe(1);
  });
});

describe('Bản dịch tiếng Việt tồn tại cho mọi tên mới', function() {
  it('mọi tên mới có key trong vi.js', function() {
    var fs = require('fs');
    var path = require('path');
    var viContent = fs.readFileSync(path.join(repoRoot, 'game/i18n/languages/vi.js'), 'utf8');
    var newNames = [
      'Text Parser', 'Tilemap Renderer', 'Sprite Animation System', 'Parallax Scrolling',
      'Alpha Blending & Scaling', 'Hardware-Accelerated 2D',
      'Flat-Shaded Polygon Renderer', 'Texture Mapping', 'Z-Buffering & Gouraud Shading',
      'Programmable Shaders', 'Physically Based Rendering (PBR)',
      'DirectX 11 Tessellation', 'Deferred Rendering Pipeline',
      'PSG / PCM Sound', 'Mono PCM Audio', 'Stereo PCM Audio', 'MIDI Soundtrack',
      'Dolby Digital 5.1', 'Live Orchestral Recording',
      'Behavior Trees', 'Companion AI', 'Reinforcement Learning NPCs',
      'MPEG-1 FMV Playback', 'Rigid Body Physics', 'Havok Physics',
      'Lua Scripting API', 'Client-Server Netcode', 'Sharded MMO Server Architecture',
      'SDL 2 Platform Layer', 'OpenXR',
      'CD Key', 'SafeDisc', 'SecuROM', 'Steamworks DRM', 'Denuvo Anti-Tamper', 'Always-online DRM',
      'DirectX 12 Ultimate', 'Variable Rate Shading (VRS)', 'Mesh Shaders',
      'Sampler Feedback Streaming', 'DirectX Raytracing (DXR)',
      'NVIDIA DLSS 2 Super Resolution', 'AMD FidelityFX Super Resolution (FSR)',
      'Intel XeSS', 'DirectStorage', 'OpenXR 1.0', 'Dolby Atmos',
      'Unreal Engine 5 Nanite', 'Unreal Engine 5 Lumen', 'Unreal Engine World Partition',
      'MetaHuman Creator', 'MetaHuman Animator',
      'NVIDIA DLSS 3 Frame Generation', 'NVIDIA DLSS 4 Multi Frame Generation',
      'Path Tracing', 'DirectX Neural Rendering', 'Shader Execution Reordering (SER)',
      'Cooperative Vectors'
    ];
    for (var i = 0; i < newNames.length; i++) {
      expect(viContent.indexOf('"value": "' + newNames[i] + '"')).toBeGreaterThan(-1,
        'key vi.js cho "' + newNames[i] + '" phải tồn tại');
    }
  });
});

describe('SDL 2 Platform Layer giữ behavior MultiPlatformOptimized cũ', function() {
  it('MultiPlatformOptimized id vẫn dùng trong getMultiPlatformDurationFactor', function() {
    var ctx = loadResearchRuntime();
    function runtimeArray(items) {
      var array = items || [];
      array.first = function first(predicate) {
        if (!predicate) return this.length ? this[0] : null;
        for (var i = 0; i < this.length; i++) if (predicate(this[i])) return this[i];
        return null;
      };
      return array;
    }
    var game = {
      platforms: [{ id: 'pc' }, { id: 'xbox' }],
      engine: { parts: runtimeArray([{ id: 'MultiPlatformOptimized' }]) }
    };
    var factorWith = ctx.General.getMultiPlatformDurationFactor(game);
    var gameNoOpt = {
      platforms: [{ id: 'pc' }, { id: 'xbox' }],
      engine: { parts: runtimeArray([]) }
    };
    var factorWithout = ctx.General.getMultiPlatformDurationFactor(gameNoOpt);
    expect(factorWith).toBeLessThan(factorWithout);
  });
});
