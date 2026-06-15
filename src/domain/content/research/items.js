/**
 * domain/content/research/items.js — Data toàn bộ hạng mục nghiên cứu (Research):
 * đồ hoạ 2D/3D, âm thanh, AI, gameplay, engine, story, dialogue, world/level design,
 * quản lý dự án (Medium/Large/AAA…), DRM và item đặc biệt.
 * Mỗi item: id (KHÔNG đổi — format save + key mod), name (localize), v (bậc 1-14 quyết định
 * chi phí/thời gian qua các bảng tra ở cuối file), canResearch(company), canUse(game),
 * category/categoryDisplayName/group, consolePart, techLevel, showXPGain.
 * `categoryId`/`categoryName`/`groupId`/`nameTemplate` là "biến chạy" gán lại theo từng nhóm.
 */
var Research = {};
(function() {
  var research = Research;
  research.FACTOR_FOR_NEW_COMBINATIONS = 2;
  research.TOPICS_VISIBLE = 4;
  var categoryId = "General",
    categoryName = "General".localize(),
    groupId = "general";
  research.ResearchTopicItem = { id: "New Topic", name: "New Topic".localize(), pointsCost: 10, duration: 1E4, category: categoryId, categoryDisplayName: categoryName };
  research.CustomEngine = { id: "Custom Engine", name: "Custom Game Engine".localize(), pointsCost: 50, duration: 15E3, category: categoryId, categoryDisplayName: categoryName };
  research.BasicItems = [research.ResearchTopicItem, research.CustomEngine];
  // Quét item mới đủ điều kiện research -> thêm vào availableResearch + báo "New Research!"
  research.checkForNewResearch = function() {
    // Tái sử dụng biến (quirk gốc): newItems mảng -> Notification; candidates mảng -> chuỗi thông báo
    for (var newItems = [], company = GameManager.company,
        candidates = this.getAllItems().except(Research.StartEngineParts.concat(company.researchCompleted.concat(company.availableResearch).concat(General.getAvailableEngineParts(company)))), i = 0; i < candidates.length; i++) { var item = candidates[i];
      void 0 != item.canResearch && item.canResearch(company) && (item.v && company.canDevelopEngine() || !item.v) && -1 == newItems.indexOf(item) && newItems.push(item) }
    if (0 < newItems.length) {
      candidates = "New research available:".localize();
      for (i = 0; i < newItems.length; i++) item = newItems[i], company.availableResearch.push(item), candidates += "\n" + item.name;
      newItems = new Notification("New Research!".localize("heading"), candidates);
      newItems.sound = "research";
      newItems.type = NotificationType.NewResearchAvailable;
      company.notifications.push(newItems)
    }
    research._checkForNewLabResearch && research._checkForNewLabResearch(company)
  };
  categoryId = "Graphic";
  categoryName = "Graphic".localize();
  groupId = "graphic-type";
  research.textGraphics = { id: "Text Based", name: "Text Parser".localize(), devCost: 2E3, v: 1, techLevel: 0, category: categoryId, categoryDisplayName: categoryName, group: groupId };
  research.TwoDGraphicsV1 = { id: "2D Graphics V1", name: "Tilemap Renderer".localize(), engineCost: 1E4, devCost: 15E3, v: 2, canResearch: function(company) { return !1 }, category: categoryId, categoryDisplayName: categoryName, group: groupId, consolePart: !0, techLevel: 1 };
  research.TwoDGraphicsV2 = { id: "2D Graphics V2", name: "Sprite Animation System".localize(), v: 4, canResearch: function(company) { return !1 }, category: categoryId, categoryDisplayName: categoryName, group: groupId, consolePart: !0, techLevel: 2, showXPGain: !0 };
  research.TwoDGraphicsV3 = { id: "2D Graphics V3", name: "Parallax Scrolling".localize(), v: 6, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "2D Graphics V2") }, category: categoryId, categoryDisplayName: categoryName, group: groupId, consolePart: !0, techLevel: 2, showXPGain: !0 };
  research.TwoDGraphicsV4 = {
    id: "2D Graphics V4",
    name: "Alpha Blending & Scaling".localize(),
    v: 8,
    canResearch: function(company) {
      return 2 < LevelCalculator.getFeatureLevel(company,
        "2D Graphics V3")
    },
    category: categoryId,
    categoryDisplayName: categoryName,
    group: groupId,
    consolePart: !0,
    techLevel: 3,
    showXPGain: !0
  };
  research.TwoDGraphicsV5 = { id: "2D Graphics V5", name: "Hardware-Accelerated 2D".localize(), v: 10, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "2D Graphics V4") }, category: categoryId, categoryDisplayName: categoryName, group: groupId, consolePart: !0, techLevel: 3, showXPGain: !0 };
  research.ThreeDGraphicsV1 = {
    id: "3D Graphics V1",
    name: "Flat-Shaded Polygon Renderer".localize(),
    v: 2,
    canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "2D Graphics V2") },
    category: categoryId,
    categoryDisplayName: categoryName,
    group: groupId,
    consolePart: !0,
    techLevel: 1,
    showXPGain: !0
  };
  research.ThreeDGraphicsV2 = { id: "3D Graphics V2", name: "Texture Mapping".localize(), v: 4, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "3D Graphics V1") }, category: categoryId, categoryDisplayName: categoryName, group: groupId, consolePart: !0, techLevel: 2, showXPGain: !0 };
  research.ThreeDGraphicsV3 = {
    id: "3D Graphics V3",
    name: "Z-Buffering & Gouraud Shading".localize(),
    v: 6,
    canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "3D Graphics V2") },
    category: categoryId,
    categoryDisplayName: categoryName,
    group: groupId,
    consolePart: !0,
    techLevel: 3,
    showXPGain: !0
  };
  research.ThreeDGraphicsV4 = { id: "3D Graphics V4", name: "Programmable Shaders".localize(), v: 8, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "3D Graphics V3") }, category: categoryId, categoryDisplayName: categoryName, group: groupId, consolePart: !0, techLevel: 4, showXPGain: !0 };
  research.ThreeDGraphicsV5 = { id: "3D Graphics V5", name: "Physically Based Rendering (PBR)".localize(), v: 10, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "3D Graphics V4") }, category: categoryId, categoryDisplayName: categoryName, group: groupId, consolePart: !0, techLevel: 5, showXPGain: !0 };
  research.ThreeDGraphicsV6 = { id: "3D Graphics V6", name: "DirectX 11 Tessellation".localize(), v: 12, canResearch: function(company) { return !1 }, category: categoryId, categoryDisplayName: categoryName, group: groupId, consolePart: !0, techLevel: 6, showXPGain: !0 };
  research.ThreeDGraphicsV7 = { id: "3D Graphics V7", name: "Deferred Rendering Pipeline".localize(), v: 14, canResearch: function(company) { return !1 }, category: categoryId, categoryDisplayName: categoryName, group: groupId, consolePart: !0, techLevel: 7, showXPGain: !0 };
  research.stereoScopic3D = {
    id: "Stereoscopic 3D",
    name: "Advanced Stereoscopic 3D".localize(),
    v: 4,
    canResearch: function(company) { return 6 < LevelCalculator.getMissionLevel("Graphic") },
    // Chỉ dùng được khi game có engine 3D V3+ (quirk gốc: "3D Graphics V4" bị liệt kê 2 lần)
    canUse: function(game) { if (!game || !game.features) return !1; var requiredIds = "3D Graphics V3;3D Graphics V4;3D Graphics V4;3D Graphics V5;3D Graphics V6;3D Graphics V7".split(";"); return game.features.some(function(feature) { return -1 != requiredIds.indexOf(feature.id) }) },
    category: categoryId,
    categoryDisplayName: categoryName,
    consolePart: !0
  };
  research.VariableRateShading = { id: "VariableRateShading", name: "Variable Rate Shading (VRS)".localize(), v: 10, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DX12Ultimate") }, category: categoryId, categoryDisplayName: categoryName, showXPGain: !0 };
  research.MeshShaders = { id: "MeshShaders", name: "Mesh Shaders".localize(), v: 10, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DX12Ultimate") }, category: categoryId, categoryDisplayName: categoryName, showXPGain: !0 };
  research.DirectXRaytracing = { id: "DirectXRaytracing", name: "DirectX Raytracing (DXR)".localize(), v: 12, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DX12Ultimate") && 2 < LevelCalculator.getFeatureLevel(company, "3D Graphics V5") }, category: categoryId, categoryDisplayName: categoryName, showXPGain: !0 };
  research.DLSS2 = { id: "DLSS2", name: "NVIDIA DLSS 2 Super Resolution".localize(), v: 12, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DirectXRaytracing") }, category: categoryId, categoryDisplayName: categoryName, group: "upscaler", showXPGain: !0 };
  research.FSR = { id: "FSR", name: "AMD FidelityFX Super Resolution (FSR)".localize(), v: 10, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "3D Graphics V5") || 2 < LevelCalculator.getFeatureLevel(company, "DX12Ultimate") }, category: categoryId, categoryDisplayName: categoryName, group: "upscaler", showXPGain: !0 };
  research.IntelXeSS = { id: "IntelXeSS", name: "Intel XeSS".localize(), v: 12, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DX12Ultimate") }, category: categoryId, categoryDisplayName: categoryName, group: "upscaler", showXPGain: !0 };
  research.UE5Nanite = { id: "UE5Nanite", name: "Unreal Engine 5 Nanite".localize(), v: 12, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "MeshShaders") && 2 < LevelCalculator.getFeatureLevel(company, "DirectStorage") }, category: categoryId, categoryDisplayName: categoryName, showXPGain: !0, getEfficiency: function(game) { if (!game) return 1; var isLarge = "large" === game.gameSize || "aaa" === game.gameSize; return isLarge ? 1.06 : 1 } };
  research.UE5Lumen = { id: "UE5Lumen", name: "Unreal Engine 5 Lumen".localize(), v: 12, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DirectXRaytracing") || (2 < LevelCalculator.getFeatureLevel(company, "3D Graphics V5") && 2 < LevelCalculator.getFeatureLevel(company, "UE5Nanite")) }, category: categoryId, categoryDisplayName: categoryName, showXPGain: !0, getEfficiency: function(game) { if (!game || !game.features) return 1; var hasDynamic = game.features.some(function(f) { return "Dynamic World" === f.id || "Day/Night Cycle" === f.id || "Realistic Weather" === f.id }); return hasDynamic ? 1.06 : 1 } };
  research.ShaderExecutionReordering = { id: "ShaderExecutionReordering", name: "Shader Execution Reordering (SER)".localize(), v: 14, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DirectXRaytracing") }, category: categoryId, categoryDisplayName: categoryName, showXPGain: !0 };
  research.DLSS3FrameGeneration = { id: "DLSS3FrameGeneration", name: "NVIDIA DLSS 3 Frame Generation".localize(), v: 14, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DLSS2") && 2 < LevelCalculator.getFeatureLevel(company, "DirectXRaytracing") }, category: categoryId, categoryDisplayName: categoryName, group: "upscaler", showXPGain: !0 };
  research.PathTracing = { id: "PathTracing", name: "Path Tracing".localize(), v: 14, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DirectXRaytracing") && 2 < LevelCalculator.getFeatureLevel(company, "ShaderExecutionReordering") }, category: categoryId, categoryDisplayName: categoryName, showXPGain: !0 };
  research.DirectXNeuralRendering = { id: "DirectXNeuralRendering", name: "DirectX Neural Rendering".localize(), v: 14, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DX12Ultimate") && (2 < LevelCalculator.getFeatureLevel(company, "DLSS2") || 2 < LevelCalculator.getFeatureLevel(company, "IntelXeSS")) }, category: categoryId, categoryDisplayName: categoryName, showXPGain: !0 };
  research.DLSS4MultiFrameGeneration = { id: "DLSS4MultiFrameGeneration", name: "NVIDIA DLSS 4 Multi Frame Generation".localize(), v: 14, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DLSS3FrameGeneration") && 2 < LevelCalculator.getFeatureLevel(company, "DirectXNeuralRendering") }, category: categoryId, categoryDisplayName: categoryName, group: "upscaler", showXPGain: !0 };
  research.graphicItems = [research.textGraphics, research.TwoDGraphicsV1, research.TwoDGraphicsV2, research.TwoDGraphicsV3, research.TwoDGraphicsV4, research.TwoDGraphicsV5, research.ThreeDGraphicsV1, research.ThreeDGraphicsV2, research.ThreeDGraphicsV3, research.ThreeDGraphicsV4, research.ThreeDGraphicsV5, research.ThreeDGraphicsV6, research.ThreeDGraphicsV7,
    research.stereoScopic3D,
    research.VariableRateShading, research.MeshShaders, research.DirectXRaytracing, research.DLSS2, research.FSR, research.IntelXeSS, research.UE5Nanite, research.UE5Lumen, research.DLSS3FrameGeneration, research.DLSS4MultiFrameGeneration, research.PathTracing, research.DirectXNeuralRendering, research.ShaderExecutionReordering
  ];
  categoryId = "Sound";
  categoryName = "Sound".localize();
  groupId = "Sound";
  research.simpleSounds = { id: "Basic Sound", name: "PSG / PCM Sound".localize(), devCost: 1E3, v: 1, category: categoryId, categoryDisplayName: categoryName, group: groupId };
  research.mono = { id: "Mono sound", name: "Mono PCM Audio".localize(), v: 2, canResearch: function(company) { return company.canDevelopEngine() && 1 < LevelCalculator.getMissionLevel("Sound") }, category: categoryId, categoryDisplayName: categoryName, group: groupId };
  research.stereo = {
    id: "Stereo sound",
    name: "Stereo PCM Audio".localize(),
    v: 4,
    canResearch: function(company) { return 3 < LevelCalculator.getMissionLevel("Sound") },
    category: categoryId,
    categoryDisplayName: categoryName,
    group: groupId,
    consolePart: !0
  };
  research.soundTrack = { id: "Soundtrack", name: "MIDI Soundtrack".localize(), v: 4, canResearch: function(company) { return 4 < LevelCalculator.getMissionLevel("Sound") }, category: categoryId, categoryDisplayName: categoryName, group: "soundtrack", consolePart: !0 };
  research.surround = { id: "Surround sound", name: "Dolby Digital 5.1".localize(), v: 6, canResearch: function(company) { return 5 < LevelCalculator.getMissionLevel("Sound") }, category: categoryId, categoryDisplayName: categoryName, group: groupId, consolePart: !0 };
  research.orchestralSoundtrack = {
    id: "Orchestral Soundtrack",
    name: "Live Orchestral Recording".localize(),
    v: 8,
    canResearch: function(company) { return 6 < LevelCalculator.getMissionLevel("Sound") },
    category: categoryId,
    categoryDisplayName: categoryName,
    group: "soundtrack"
  };
  research.DolbyAtmos = { id: "DolbyAtmos", name: "Dolby Atmos".localize(), v: 10, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "Surround sound") }, category: categoryId, categoryDisplayName: categoryName, group: groupId, showXPGain: !0, getEfficiency: function(game) { if (!game) return 1; var isLarge = "large" === game.gameSize || "aaa" === game.gameSize; return isLarge ? 1.05 : 1 } };
  research.soundItems = [research.simpleSounds, research.mono, research.stereo, research.soundTrack, research.surround, research.orchestralSoundtrack, research.DolbyAtmos];
  categoryId = "AI";
  categoryName = "A.I.".localize();
  research.simpleAI = { id: "simpleAI", name: "Simple A.I.".localize(), v: 2, canResearch: function(company) { return company.canDevelopEngine() && 1 < LevelCalculator.getMissionLevel("AI") }, category: categoryId, categoryDisplayName: categoryName, group: "ai" };
  research.AI = {
    id: "AI",
    name: "Behavior Trees".localize(),
    v: 4,
    canResearch: function(company) { return company.canDevelopEngine() && 3 < LevelCalculator.getMissionLevel("AI") },
    category: categoryId,
    categoryDisplayName: categoryName,
    group: "ai"
  };
  research.AICompanions = { id: "AI Companions", name: "Companion AI".localize(), v: 4, canResearch: function(company) { return 4 < LevelCalculator.getMissionLevel("AI") }, category: categoryId, categoryDisplayName: categoryName };
  research.SelfLearningAI = {
    id: "Self learning AI",
    name: "Reinforcement Learning NPCs".localize(),
    v: 10,
    canResearch: function(company) { return 8 < LevelCalculator.getMissionLevel("AI") },
    category: categoryId,
    categoryDisplayName: categoryName
  };
  research.aiItems = [research.AI, research.AICompanions, research.SelfLearningAI];
  categoryId = "Gameplay";
  categoryName = "Gameplay".localize();
  research.GameTutorials = { id: "Game Tutorials", name: "Game tutorials".localize(), v: 2, canResearch: function(company) { return company.canDevelopEngine() && 1 < LevelCalculator.getMissionLevel("Gameplay") }, category: categoryId, categoryDisplayName: categoryName };
  research.BetterUI = {
    id: "BetterUI",
    name: "Better user experience".localize(),
    v: 2,
    canResearch: function(company) { return company.canDevelopEngine() && 2 < LevelCalculator.getMissionLevel("Gameplay") },
    category: categoryId,
    categoryDisplayName: categoryName
  };
  research.characterProgression = { id: "Character progression", name: "Character progression".localize(), v: 4, canResearch: function(company) { return company.canDevelopEngine() && 3 < LevelCalculator.getMissionLevel("Gameplay") }, category: categoryId, categoryDisplayName: categoryName };
  research.Achievements = { id: "Achievements", name: "Achievements".localize(), v: 2, canResearch: function(company) { return 5 < LevelCalculator.getMissionLevel("Gameplay") && company.isLaterOrEqualThan(13) }, category: categoryId, categoryDisplayName: categoryName, consolePart: !0 };
  research.SkillTrees = {
    id: "Skill trees",
    name: "Skill trees".localize(),
    v: 6,
    canResearch: function(company) { return 6 < LevelCalculator.getMissionLevel("Gameplay") },
    category: categoryId,
    categoryDisplayName: categoryName
  };
  research.CoOp = { id: "CoOp", name: "Cooperative play".localize(), v: 8, canResearch: function(company) { return 7 < LevelCalculator.getMissionLevel("Gameplay") }, category: categoryId, categoryDisplayName: categoryName };
  research.vrHeadset = { id: "vrHeadset", name: "OpenXR".localize(), v: 8, canResearch: function(company) { return company.flags.oculusRiftAnnounced }, category: categoryId, categoryDisplayName: categoryName, consolePart: !0 };
  research.OpenXR10 = { id: "OpenXR10", name: "OpenXR 1.0".localize(), v: 10, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "vrHeadset") || company.flags.oculusRiftAnnounced }, category: categoryId, categoryDisplayName: categoryName, consolePart: !0 };
  research.gameplayItems = [research.GameTutorials, research.BetterUI, research.Achievements, research.characterProgression, research.SkillTrees, research.CoOp, research.vrHeadset, research.OpenXR10];
  categoryId = "Engine";
  categoryName = "Engine".localize();
  research.saveGame = { id: "Savegame", name: "Savegame".localize(), v: 1, canResearch: function(company) { return !1 }, category: categoryId, categoryDisplayName: categoryName, group: "savegame" };
  research.Multiplayer = { id: "Multiplayer", name: "Multiplayer".localize(), v: 2, canResearch: function(company) { return company.canDevelopEngine() && 3 < LevelCalculator.getMissionLevel("Engine") }, category: categoryId, categoryDisplayName: categoryName, group: "multiplayer", consolePart: !0 };
  research.VideoPlayback = { id: "Video playback", name: "MPEG-1 FMV Playback".localize(), v: 4, canResearch: function(company) { return company.canDevelopEngine() && 4 < LevelCalculator.getMissionLevel("Engine") }, category: categoryId, categoryDisplayName: categoryName, consolePart: !0 };
  research.BasicPhysics = { id: "Basic physics", name: "Rigid Body Physics".localize(), v: 4, canResearch: function(company) { return company.canDevelopEngine() && 5 < LevelCalculator.getMissionLevel("Engine") }, category: categoryId, categoryDisplayName: categoryName, consolePart: !0 };
  research.ModSupport = {
    id: "Mod support",
    name: "Lua Scripting API".localize(),
    v: 2,
    canResearch: function(company) { return company.canDevelopEngine() && 5 < LevelCalculator.getMissionLevel("Engine") },
    category: categoryId,
    categoryDisplayName: categoryName
  };
  research.OnlinePlay = { id: "Online play", name: "Client-Server Netcode".localize(), v: 6, canResearch: function(company) { return company.canDevelopEngine() && 6 < LevelCalculator.getMissionLevel("Engine") }, category: categoryId, categoryDisplayName: categoryName, group: "multiplayer", consolePart: !0 };
  research.AdvancedPhysics = {
    id: "Advanced Physics",
    name: "Havok Physics".localize(),
    v: 8,
    canResearch: function(company) { return company.canDevelopEngine() && 8 < LevelCalculator.getMissionLevel("Engine") },
    category: categoryId,
    categoryDisplayName: categoryName,
    consolePart: !0
  };
  research.MMOSupport = { id: "mmoSupport", name: "Sharded MMO Server Architecture".localize(), v: 10, canResearch: function(company) { return company.canDevelopMMOGames() }, category: categoryId, categoryDisplayName: categoryName, group: "multiplayer", consolePart: !1, canUse: function(game) { return !1 } };
  research.sdk = {
    id: "SDK",
    name: "Software Development Kit".localize(),
    pointsCost: 100,
    duration: 1E4,
    enginePoints: 40,
    engineCost: 1E5,
    canResearch: function(company) { return -1 != company.researchCompleted.indexOf(research.sublicenseEngines) },
    category: categoryId,
    categoryDisplayName: categoryName,
    canUse: function(game) { return !1 }
  };
  research.MultiPlatformOptimized = {
    id: "MultiPlatformOptimized",
    name: "SDL 2 Platform Layer".localize(),
    pointsCost: 100,
    duration: 1E4,
    enginePoints: 50,
    engineCost: 2E6,
    canResearch: function(company) { return company.flags.multiPlatformOptimizeResearchAvailable },
    category: categoryId,
    categoryDisplayName: categoryName,
    canUse: function(game) { return !1 }
  };
  research.DX12Ultimate = { id: "DX12Ultimate", name: "DirectX 12 Ultimate".localize(), v: 10, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "3D Graphics V5") && company.isLaterOrEqualThan(27) }, category: categoryId, categoryDisplayName: categoryName, showXPGain: !0 };
  research.SamplerFeedbackStreaming = { id: "SamplerFeedbackStreaming", name: "Sampler Feedback Streaming".localize(), v: 10, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DX12Ultimate") }, category: categoryId, categoryDisplayName: categoryName, showXPGain: !0 };
  research.DirectStorage = { id: "DirectStorage", name: "DirectStorage".localize(), v: 10, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DX12Ultimate") && company.isLaterOrEqualThan(29) }, category: categoryId, categoryDisplayName: categoryName, showXPGain: !0 };
  research.CooperativeVectors = { id: "CooperativeVectors", name: "Cooperative Vectors".localize(), v: 14, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "DirectXNeuralRendering") }, category: categoryId, categoryDisplayName: categoryName, showXPGain: !0 };
  research.engineItems = [research.saveGame, research.Multiplayer, research.VideoPlayback, research.BasicPhysics, research.OnlinePlay, research.AdvancedPhysics, research.MMOSupport, research.ModSupport, research.sdk, research.MultiPlatformOptimized, research.DX12Ultimate, research.SamplerFeedbackStreaming, research.DirectStorage, research.CooperativeVectors];
  // Stage 4 engine parts: công nghệ polish & release readiness, đưa vào custom engine
  // và chỉ hiện như feature trong Stage 4 khi game dùng engine có part đó.
  categoryId = "Performance Optimization";
  categoryName = "Performance Optimization".localize();
  research.RenderDocFrameCapture = {
    id: "RenderDocFrameCapture",
    name: "RenderDoc Frame Capture".localize(),
    v: 8,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && (2 < LevelCalculator.getFeatureLevel(company, "3D Graphics V4") || 2 < LevelCalculator.getFeatureLevel(company, "3D Graphics V5")) }
  };
  research.PIXOnWindows = {
    id: "PIXOnWindows",
    name: "PIX on Windows".localize(),
    v: 10,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && 2 < LevelCalculator.getFeatureLevel(company, "DX12Ultimate") }
  };
  research.NVIDIANsightGraphics = {
    id: "NVIDIANsightGraphics",
    name: "NVIDIA Nsight Graphics".localize(),
    v: 10,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && (2 < LevelCalculator.getFeatureLevel(company, "3D Graphics V5") || 2 < LevelCalculator.getFeatureLevel(company, "DX12Ultimate")) }
  };
  research.UnrealInsights = {
    id: "UnrealInsights",
    name: "Unreal Insights".localize(),
    v: 10,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && (2 < LevelCalculator.getFeatureLevel(company, "UE5Nanite") || 2 < LevelCalculator.getFeatureLevel(company, "UE5Lumen")) }
  };
  research.D3D12PSOCache = {
    id: "D3D12PSOCache",
    name: "Direct3D 12 PSO Cache".localize(),
    v: 12,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && 2 < LevelCalculator.getFeatureLevel(company, "DX12Ultimate") && 2 < LevelCalculator.getFeatureLevel(company, "DirectXRaytracing") }
  };
  research.NVIDIAAftermath = {
    id: "NVIDIAAftermath",
    name: "NVIDIA Nsight Aftermath".localize(),
    v: 12,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && 2 < LevelCalculator.getFeatureLevel(company, "DirectXRaytracing") }
  };
  research.FSR3FrameGeneration = {
    id: "FSR3FrameGeneration",
    name: "AMD FSR 3 Frame Generation".localize(),
    v: 14,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && 2 < LevelCalculator.getFeatureLevel(company, "FSR") && 2 < LevelCalculator.getFeatureLevel(company, "DX12Ultimate") }
  };
  categoryId = "QA & Playtesting";
  categoryName = "QA & Playtesting".localize();
  research.GoogleTest = {
    id: "GoogleTest",
    name: "GoogleTest".localize(),
    v: 6,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && company.researchCompleted.some(function(item) { return item.id === "LargeGames" }) }
  };
  research.JenkinsCI = {
    id: "JenkinsCI",
    name: "Jenkins CI/CD Pipeline".localize(),
    v: 8,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && company.researchCompleted.some(function(item) { return item.id === "GoogleTest" }) }
  };
  research.Crashpad = {
    id: "Crashpad",
    name: "Crashpad Crash Reporting".localize(),
    v: 8,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && (company.researchCompleted.some(function(item) { return item.id === "JenkinsCI" }) || company.researchCompleted.some(function(item) { return item.id === "Internet Opportunities" })) }
  };
  research.UnityTestFramework = {
    id: "UnityTestFramework",
    name: "Unity Test Framework".localize(),
    v: 10,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && company.researchCompleted.some(function(item) { return item.id === "GoogleTest" }) && company.researchCompleted.some(function(item) { return item.id === "MultiPlatform" }) }
  };
  research.SentryCrashAnalytics = {
    id: "SentryCrashAnalytics",
    name: "Sentry Crash Analytics".localize(),
    v: 10,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && company.researchCompleted.some(function(item) { return item.id === "Crashpad" }) && company.researchCompleted.some(function(item) { return item.id === "Internet Opportunities" }) }
  };
  research.UnrealGauntlet = {
    id: "UnrealGauntlet",
    name: "Unreal Gauntlet Automation Framework".localize(),
    v: 12,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && company.researchCompleted.some(function(item) { return item.id === "UnityTestFramework" }) && company.researchCompleted.some(function(item) { return item.id === "UnrealInsights" }) }
  };
  research.OpenTelemetry = {
    id: "OpenTelemetry",
    name: "OpenTelemetry Runtime Telemetry".localize(),
    v: 12,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && company.researchCompleted.some(function(item) { return item.id === "SentryCrashAnalytics" }) && (company.researchCompleted.some(function(item) { return item.id === "Online play" }) || company.researchCompleted.some(function(item) { return item.id === "mmoSupport" })) }
  };
  categoryId = "Accessibility & Localization";
  categoryName = "Accessibility & Localization".localize();
  research.WebVTTSubtitles = {
    id: "WebVTTSubtitles",
    name: "WebVTT Subtitles & Closed Captions".localize(),
    v: 6,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && company.researchCompleted.some(function(item) { return item.id === "LargeGames" }) && 5 <= LevelCalculator.getMissionLevel("Dialogs") }
  };
  research.SteamInputAPI = {
    id: "SteamInputAPI",
    name: "Steam Input API".localize(),
    v: 8,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && company.researchCompleted.some(function(item) { return item.id === "MultiPlatform" }) }
  };
  research.ICULocalization = {
    id: "ICULocalization",
    name: "ICU Unicode Localization".localize(),
    v: 8,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && company.researchCompleted.some(function(item) { return item.id === "LargeGames" }) && company.researchCompleted.some(function(item) { return item.id === "Better dialogues" }) }
  };
  research.XLIFFPipeline = {
    id: "XLIFFPipeline",
    name: "XLIFF Localization Pipeline".localize(),
    v: 8,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && company.researchCompleted.some(function(item) { return item.id === "ICULocalization" }) }
  };
  research.HarfBuzzTextShaping = {
    id: "HarfBuzzTextShaping",
    name: "HarfBuzz Text Shaping".localize(),
    v: 10,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && company.researchCompleted.some(function(item) { return item.id === "ICULocalization" }) }
  };
  research.XboxAccessibilityGuidelines = {
    id: "XboxAccessibilityGuidelines",
    name: "Xbox Accessibility Guidelines (XAG)".localize(),
    v: 10,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) { return company.canDevelopEngine() && company.researchCompleted.some(function(item) { return item.id === "WebVTTSubtitles" }) && company.researchCompleted.some(function(item) { return item.id === "SteamInputAPI" }) }
  };
  research.MGATS = {
    id: "MGATS",
    name: "Microsoft Gaming Accessibility Testing Service".localize(),
    v: 12,
    category: categoryId,
    categoryDisplayName: categoryName,
    canResearch: function(company) {
      if (!company.researchCompleted.some(function(item) { return item.id === "XboxAccessibilityGuidelines" })) return !1;
      return company.researchCompleted.some(function(item) { return item.category === "QA & Playtesting" || item.category === "Performance Optimization" })
    }
  };
  research.stage4EngineItems = [research.RenderDocFrameCapture, research.PIXOnWindows, research.NVIDIANsightGraphics, research.UnrealInsights, research.D3D12PSOCache, research.NVIDIAAftermath, research.FSR3FrameGeneration, research.GoogleTest, research.JenkinsCI, research.Crashpad, research.UnityTestFramework, research.SentryCrashAnalytics, research.UnrealGauntlet, research.OpenTelemetry, research.WebVTTSubtitles, research.SteamInputAPI, research.ICULocalization, research.XLIFFPipeline, research.HarfBuzzTextShaping, research.XboxAccessibilityGuidelines, research.MGATS];
  categoryId = "Story/Quests";
  categoryName = "Story/Quests".localize();
  research.linearStory = { id: "Linear story", name: "Linear story".localize(), v: 2, canResearch: function(company) { return !1 }, category: categoryId, categoryDisplayName: categoryName, group: "story" };
  research.simpleCutScenes = {
    id: "Simple cutscenes",
    name: "Simple cutscenes".localize(),
    v: 2,
    canResearch: function(company) {
      return 2 <
        LevelCalculator.getMissionLevel("Story/Quests")
    },
    category: categoryId,
    categoryDisplayName: categoryName,
    group: "cutscenes"
  };
  research.branchedStory = { id: "Branching story", name: "Branching story".localize(), v: 4, canResearch: function(company) { return 3 < LevelCalculator.getMissionLevel("Story/Quests") }, category: categoryId, categoryDisplayName: categoryName, group: "story" };
  research.advancedCutScenes = {
    id: "Advanced cutscenes",
    name: "Advanced cutscenes".localize(),
    v: 4,
    canResearch: function(company) { return 4 < LevelCalculator.getMissionLevel("Story/Quests") },
    category: categoryId,
    categoryDisplayName: categoryName,
    group: "cutscenes"
  };
  research.fullMotionVideo = { id: "fmv", name: "Full motion video".localize(), v: 6, canResearch: function(company) { return 5 < LevelCalculator.getMissionLevel("Story/Quests") }, category: categoryId, categoryDisplayName: categoryName };
  research.interactiveStory = { id: "Interactive story", name: "Interactive story".localize(), v: 6, canResearch: function(company) { return 6 < LevelCalculator.getMissionLevel("Story/Quests") }, category: categoryId, categoryDisplayName: categoryName, group: "story" };
  research.moralChoices = {
    id: "Moral choices",
    name: "Moral choices".localize(),
    v: 6,
    canResearch: function(company) {
      return 6 <
        LevelCalculator.getMissionLevel("Story/Quests")
    },
    category: categoryId,
    categoryDisplayName: categoryName
  };
  research.immersiveStoryTelling = { id: "Immersive story telling", name: "Immersive story telling".localize(), v: 8, canResearch: function(company) { return 7 < LevelCalculator.getMissionLevel("Story/Quests") }, category: categoryId, categoryDisplayName: categoryName, group: "story" };
  research.reactiveQuests = { id: "Reactive quests", name: "Reactive quests".localize(), v: 10, canResearch: function(company) { return 8 < LevelCalculator.getMissionLevel("Story/Quests") }, category: categoryId, categoryDisplayName: categoryName };
  research.storyItems = [research.linearStory, research.branchedStory, research.simpleCutScenes, research.advancedCutScenes, research.fullMotionVideo, research.interactiveStory, research.moralChoices, research.immersiveStoryTelling, research.reactiveQuests];
  categoryId = "Dialogs";
  categoryName = "Dialogues".localize();
  research.betterDialogs = { id: "Better dialogues", name: "Better dialogues".localize(), v: 1, canResearch: function(company) { return 2 < LevelCalculator.getMissionLevel("Dialogs") }, category: categoryId, categoryDisplayName: categoryName };
  research.dialogueTree = {
    id: "Dialogue tree",
    name: "Dialogue tree".localize(),
    v: 4,
    canResearch: function(company) {
      return 3 <
        LevelCalculator.getMissionLevel("Dialogs")
    },
    category: categoryId,
    categoryDisplayName: categoryName
  };
  research.voiceOver = { id: "Voice over", name: "Voice over".localize(), v: 6, canResearch: function(company) { return 5 < LevelCalculator.getMissionLevel("Dialogs") }, category: categoryId, categoryDisplayName: categoryName, group: "Voice acting" };
  research.simpleBodyLanguage = { id: "Simple body language", name: "Simple body language".localize(), v: 6, canResearch: function(company) { return 5 < LevelCalculator.getMissionLevel("Dialogs") }, category: categoryId, categoryDisplayName: categoryName, group: "Body language" };
  research.advancedBodyLanguage = { id: "Advanced body language", name: "Advanced body language".localize(), v: 8, canResearch: function(company) { return 6 < LevelCalculator.getMissionLevel("Dialogs") }, category: categoryId, categoryDisplayName: categoryName, group: "Body language" };
  research.celebrityVoiceActing = { id: "Celebrity voice acting", name: "Celebrity voice acting".localize(), v: 6, canResearch: function(company) { return 7 < LevelCalculator.getMissionLevel("Dialogs") }, category: categoryId, categoryDisplayName: categoryName, group: "Voice acting" };
  research.realisticBodyLanguage = {
    id: "Realistic body language",
    name: "Realistic body language".localize(),
    v: 10,
    canResearch: function(company) { return 8 < LevelCalculator.getMissionLevel("Dialogs") },
    category: categoryId,
    categoryDisplayName: categoryName,
    group: "Body language"
  };
  research.MetaHumanCreator = { id: "MetaHumanCreator", name: "MetaHuman Creator".localize(), v: 10, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "Realistic body language") }, category: categoryId, categoryDisplayName: categoryName, group: "Body language" };
  research.MetaHumanAnimator = { id: "MetaHumanAnimator", name: "MetaHuman Animator".localize(), v: 12, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "MetaHumanCreator") && 2 < LevelCalculator.getFeatureLevel(company, "Voice over") }, category: categoryId, categoryDisplayName: categoryName, group: "Body language" };
  research.dialogItems = [research.betterDialogs, research.dialogueTree, research.voiceOver, research.simpleBodyLanguage, research.advancedBodyLanguage, research.celebrityVoiceActing, research.realisticBodyLanguage, research.MetaHumanCreator, research.MetaHumanAnimator];
  categoryId = "World Design";
  categoryName = "World Design".localize();
  research.openWorld = { id: "Open world", name: "Open world".localize(), v: 2, canResearch: function(company) { return 2 < LevelCalculator.getMissionLevel("World Design") }, category: categoryId, categoryDisplayName: categoryName };
  research.dayNightCycle = { id: "Day/Night Cycle", name: "Day & night cycle".localize(), v: 2, canResearch: function(company) { return 3 < LevelCalculator.getMissionLevel("World Design") }, category: categoryId, categoryDisplayName: categoryName };
  research.richBackStory = { id: "Rich Backstory", name: "Rich backstory".localize(), v: 2, enginePoints: 0, canResearch: function(company) { return 4 < LevelCalculator.getMissionLevel("World Design") }, category: categoryId, categoryDisplayName: categoryName };
  research.virtualEconomy = {
    id: "Virtual economy",
    name: "Virtual economy".localize(),
    v: 4,
    canResearch: function(company) {
      return 5 <
        LevelCalculator.getMissionLevel("World Design")
    },
    category: categoryId,
    categoryDisplayName: categoryName
  };
  research.realisticWeather = { id: "Realistic Weather", name: "Realistic weather".localize(), v: 6, canResearch: function(company) { return 6 < LevelCalculator.getMissionLevel("World Design") }, category: categoryId, categoryDisplayName: categoryName };
  research.dynamicWorld = { id: "Dynamic World", name: "Dynamic world".localize(), v: 8, canResearch: function(company) { return 7 < LevelCalculator.getMissionLevel("World Design") }, category: categoryId, categoryDisplayName: categoryName };
  research.UE5WorldPartition = { id: "UE5WorldPartition", name: "Unreal Engine World Partition".localize(), v: 10, enginePoints: 0, canResearch: function(company) { return 2 < LevelCalculator.getFeatureLevel(company, "Open world") && 2 < LevelCalculator.getFeatureLevel(company, "DirectStorage") }, category: categoryId, categoryDisplayName: categoryName };
  research.worldDesignItems = [research.openWorld,
    research.dayNightCycle, research.richBackStory, research.virtualEconomy, research.realisticWeather, research.dynamicWorld, research.UE5WorldPartition
  ];
  categoryId = "Level Design";
  categoryName = "Level Design".localize();
  research.levelEditor = { id: "Level editor", name: "Level editor".localize(), v: 1, canResearch: function(company) { return 2 < LevelCalculator.getMissionLevel("Level Design") }, category: categoryId, categoryDisplayName: categoryName };
  research.easterEggs = { id: "Easter Eggs", name: "Easter eggs".localize(), v: 2, canResearch: function(company) { return 4 < LevelCalculator.getMissionLevel("Level Design") }, category: categoryId, categoryDisplayName: categoryName };
  research.miniGames = { id: "Mini Games", name: "Mini games".localize(), v: 4, canResearch: function(company) { return 5 < LevelCalculator.getMissionLevel("Level Design") }, category: categoryId, categoryDisplayName: categoryName };
  research.dynamicEnvironment = { id: "Dynamic Environment", name: "Dynamic environment".localize(), v: 6, canResearch: function(company) { return 6 < LevelCalculator.getMissionLevel("Level Design") }, category: categoryId, categoryDisplayName: categoryName };
  research.noLoadingScreens = {
    id: "No loading screens",
    name: "No loading screens".localize(),
    v: 8,
    canResearch: function(company) { return 7 < LevelCalculator.getMissionLevel("Level Design") },
    category: categoryId,
    categoryDisplayName: categoryName
  };
  research.levelDesignItems = [research.levelEditor, research.easterEggs, research.miniGames, research.dynamicEnvironment, research.noLoadingScreens];
  research.StartEngineParts = [research.textGraphics, research.TwoDGraphicsV1, research.simpleSounds];
  research.MediumSizeGames = { id: "MediumSizeGames", name: "Medium Games".localize(), pointsCost: 10, duration: 1E4, cost: 15E4, canResearch: function(company) { return 1 < company.staff.length }, category: "Project Management", categoryDisplayName: "Project Management".localize() };
  research.LargeSizeGames = {
    id: "LargeGames",
    name: "Large Games".localize(),
    pointsCost: 40,
    duration: 15E3,
    cost: 3E5,
    canResearch: function(company) { return 14E4 < company.fans && 4 < company.staff.length },
    category: "Project Management",
    categoryDisplayName: "Project Management".localize()
  };
  categoryId = "Game Design";
  categoryName = "Game Design".localize();
  research.TargetAudience = { id: "TargetAudience", name: "Target Audience".localize(), pointsCost: 15, duration: 1E4, cost: 3E4, canResearch: function(company) { return -1 != company.scheduledStoriesShown.indexOf("TargetAudiences") }, category: categoryId, categoryDisplayName: categoryName };
  research.Sequels = {
    id: "Sequels",
    name: "Sequels".localize(),
    pointsCost: 20,
    duration: 13E3,
    cost: 8E4,
    devCost: 2E4,
    canResearch: function(company) { return company.isLaterOrEqualThan(8, 6) },
    category: categoryId,
    categoryDisplayName: categoryName
  };
  research.Marketing = {
    id: "Marketing",
    name: "Marketing".localize(),
    category: "Publishing",
    categoryDisplayName: "Publishing".localize(),
    pointsCost: 40,
    duration: 1E4,
    cost: 5E4,
    canResearch: function(company) {
      return -1 !=
        company.scheduledStoriesShown.indexOf("MarketingStory")
    },
    complete: function() { Tutorial.marketingUnlocked() }
  };
  research.MultiGenre = { id: "MultiGenre", name: "Multi genre".localize(), category: categoryId, categoryDisplayName: categoryName, pointsCost: 80, duration: 1E4, cost: 35E3, canResearch: function(company) { return company.isLaterOrEqualThan(12, 8) } };
  research.expansionPack = { id: "expansionPack", name: "Expansion pack".localize(), category: categoryId, categoryDisplayName: categoryName, pointsCost: 150, duration: 1E4, cost: 1E5, canResearch: function(company) { return company.canDevelopMMOGames() && company.isMMOInSale() } };
  research.MultiPlatform = { id: "MultiPlatform", name: "Multi-Platform".localize(), category: "Technology", categoryDisplayName: "Technology".localize(), pointsCost: 100, duration: 15E3, cost: 5E5, canResearch: function(company) { return company.isLaterOrEqualThan(17, 2) } };
  research.SpecialItems = [research.TargetAudience, research.MediumSizeGames, research.LargeSizeGames, research.Sequels, research.Marketing, research.MultiGenre, research.expansionPack, research.MultiPlatform];
  categoryId = "DRM";
  groupId = "drm";
  categoryName = "DRM".localize();
  research.DRMV1 = {
    id: "DRMV1",
    name: "CD Key".localize(),
    v: 2,
    canResearch: function(company) { return company.flags.pirateMode },
    category: categoryId,
    categoryDisplayName: categoryName,
    group: groupId,
    showXPGain: !0
  };
  research.DRMV2 = { id: "DRMV2", name: "SafeDisc".localize(), v: 4, canResearch: function(company) { return company.flags.pirateMode && 2 < LevelCalculator.getFeatureLevel(company, "DRMV1") }, category: categoryId, categoryDisplayName: categoryName, group: groupId, showXPGain: !0 };
  research.DRMV3 = { id: "DRMV3", name: "SecuROM".localize(), v: 6, canResearch: function(company) { return company.flags.pirateMode && 2 < LevelCalculator.getFeatureLevel(company, "DRMV2") }, category: categoryId, categoryDisplayName: categoryName, group: groupId, showXPGain: !0 };
  research.DRMV4 = {
    id: "DRMV4",
    name: "Steamworks DRM".localize(),
    v: 8,
    canResearch: function(company) {
      return company.flags.pirateMode &&
        2 < LevelCalculator.getFeatureLevel(company, "DRMV3")
    },
    category: categoryId,
    categoryDisplayName: categoryName,
    group: groupId,
    showXPGain: !0
  };
  research.DRMV5 = { id: "DRMV5", name: "Denuvo Anti-Tamper".localize(), v: 10, canResearch: function(company) { return company.flags.pirateMode && 2 < LevelCalculator.getFeatureLevel(company, "DRMV4") }, category: categoryId, categoryDisplayName: categoryName, group: groupId, showXPGain: !0 };
  research.DRMV6 = { id: "DRMV6", name: "Always-online DRM".localize(), v: 12, canResearch: function(company) { return company.flags.pirateMode && 2 < LevelCalculator.getFeatureLevel(company, "DRMV5") }, category: categoryId, categoryDisplayName: categoryName, group: groupId, showXPGain: !0 };
  research.DRMItems = [research.DRMV1, research.DRMV2, research.DRMV3, research.DRMV4, research.DRMV5, research.DRMV6];
  // Quirk gốc: ProductPlacement1 không phải mảng nên concat đẩy thẳng object vào danh sách
  research.getAllItems = function() { return research.BasicItems.concat(research.engineItems).concat(research.stage4EngineItems).concat(research.gameplayItems).concat(research.storyItems).concat(research.dialogItems).concat(research.levelDesignItems).concat(research.aiItems).concat(research.worldDesignItems).concat(research.graphicItems).concat(research.soundItems).concat(research.SpecialItems).concat(research.ProductPlacement1).concat(research.DRMItems) };
  // Lọc các feature dùng được cho game này (không có canUse = luôn dùng được)
  research.getUsableFeatureList = function(game, features) { for (var usable = [], i = 0; i < features.length; i++) { var feature = features[i];
      (void 0 === feature.canUse || feature.canUse(game)) && usable.push(feature) } return usable };
  research.ProductPlacement1 = { id: "ProductPlacement1", name: "Red Exploding Barrels".localize(), cost: 5E3, d: 0, t: 0, category: "Special Items", categoryDisplayName: "Special Items".localize() };
  research.OneTimeItems = [research.ProductPlacement1];
  // Các bảng tra theo bậc v (1,2,4,6,8,10,12,14): điểm research, thời gian, chi phí dev/engine
  Research.getPointsCost = function(item) { if (!item.v) return item.pointsCost; var cost = [1, 2, 4, 6, 8, 10, 12, 14].indexOf(item.v); if (-1 == cost) throw "invalid v";
    cost = [10, 15, 40, 80, 100, 150, 250, 300][cost];
    item.pointsCostAdjustment && (cost += item.pointsCostAdjustment); return cost };
  // Tái sử dụng biến (quirk gốc): item -> chỉ số bậc trong bảng tra
  Research.getDuration = function(item) {
    if (!item.v) return item.duration;
    item = [1,
      2, 4, 6, 8, 10, 12, 14
    ].indexOf(item.v);
    if (-1 == item) throw "invalid v";
    return 1E3 * [8, 10, 12, 14, 16, 20, 25, 30][item]
  };
  // Chi phí đưa feature vào game; truyền game thì nhân theo cỡ game + số platform
  Research.getDevCost = function(item, game, selectedFeatures) { if (!item.v) return item.cost; var cost = [1, 2, 4, 6, 8, 10, 12, 14].indexOf(item.v); if (-1 == cost) throw "invalid v";
    cost = 1E3 * [5, 10, 30, 60, 100, 150, 300, 400][cost];
    game && (cost = cost * General.getGameSizeDurationFactor(game.gameSize) * General.getMultiPlatformCostFactor(game) * General.getRaytracingCostFactor(game, item.id, selectedFeatures) * General.getDirectStorageBenefitFactor(game, item.id, selectedFeatures) * General.getPerformanceOptimizationFactor(game, item.id) * General.getPerformanceMultiPlatformFactor(game), cost = 1E3 * Math.floor(cost / 1E3)); return cost };
  Research.getResearchCost = function(item) { return item.cost ? item.cost : 4 * Research.getDevCost(item) };
  // Tái sử dụng biến (quirk gốc): item -> chỉ số bậc trong bảng tra
  Research.getEnginePoints = function(item) {
    if (void 0 !== item.enginePoints) return item.enginePoints;
    if (!item.v) return 0;
    item = [1, 2, 4, 6, 8, 10, 12, 14].indexOf(item.v);
    if (-1 == item) throw "invalid v";
    return [10, 15, 30, 40, 80, 120, 200, 300][item]
  };
  Research.getEngineCost = function(item) { if (0 === item.enginePoints) return 0; if (item.engineCost) return item.engineCost; if (!item.v) return 0;
    item = [1, 2, 4, 6, 8, 10, 12, 14].indexOf(item.v); if (-1 == item) throw "invalid v"; return 1E3 * [10, 30, 50, 100, 140, 180, 350, 500][item] }
})();
