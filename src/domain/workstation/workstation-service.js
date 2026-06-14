/**
 * WorkstationService — nền dữ liệu Workstation theo slot trong Company.
 *
 * Workstation là hạ tầng của công ty, không phải tài sản của Character.
 * Slot 0 luôn là máy của player; slot nhân viên dùng 1..6.
 */
var WorkstationService = {};
(function() {
  var DEFAULT_PRESET_ID = "starter-office-pc",
    DEFAULT_PARTS = {
      cpu: "cpu-basic-1",
      ram: "ram-basic-1",
      gpu: "gpu-basic-1",
      storage: "storage-basic-1"
    },
    PART_CATEGORIES = ["cpu", "ram", "gpu", "storage"],
    CATEGORY_LABELS = {
      cpu: "CPU",
      ram: "RAM",
      gpu: "GPU",
      storage: "Storage"
    },
    CATEGORY_ICONS = {
      cpu: "./images/workstation/icon_cpu.svg",
      ram: "./images/workstation/icon_ram.svg",
      gpu: "./images/workstation/icon_gpu.svg",
      storage: "./images/workstation/icon_storage.svg",
      workstation: "./images/workstation/icon_workstation.svg",
      upgrade: "./images/workstation/icon_upgrade.svg",
      warning: "./images/workstation/icon_warning.svg",
      sell: "./images/workstation/icon_sell.svg",
      confirm: "./images/workstation/icon_confirm.svg",
      cancel: "./images/workstation/icon_cancel.svg"
    },
    PLAYER_BASELINE_PRESET_IDS = {
      1: DEFAULT_PRESET_ID,
      2: "balanced-office-pc",
      3: "pro-office-pc",
      4: "accelerated-3d-workstation"
    },
    RESALE_FACTOR = 0.5,
    VACANT_MAINTENANCE_FACTOR = 0.5,
    TIMELINE_WARNING_WEEKS = 8,
    FAR_FUTURE_DATE = date(36, 1, 1),
    CATALOG_START_DATE = date(1, 1, 1),
    PROJECT_SIZE_REQUIREMENTS = {
      small: { cpu: 1, ram: 1, gpu: 1, storage: 1 },
      medium: { cpu: 3, ram: 3, gpu: 2, storage: 2 },
      large: { cpu: 6, ram: 6, gpu: 5, storage: 5 },
      aaa: { cpu: 9, ram: 9, gpu: 8, storage: 8 }
    },
    FEATURE_REQUIREMENT_WEIGHTS = {
      Graphic: { cpu: 0.08, ram: 0.1, gpu: 0.3, storage: 0.08 },
      Sound: { cpu: 0.04, ram: 0.08, gpu: 0.04, storage: 0.18 },
      AI: { cpu: 0.24, ram: 0.12, gpu: 0.04, storage: 0.04 },
      Gameplay: { cpu: 0.12, ram: 0.1, gpu: 0.04, storage: 0.04 },
      Engine: { cpu: 0.22, ram: 0.12, gpu: 0.05, storage: 0.08 },
      "Story/Quests": { cpu: 0.04, ram: 0.08, gpu: 0.02, storage: 0.12 },
      Dialogs: { cpu: 0.04, ram: 0.08, gpu: 0.02, storage: 0.12 },
      "World Design": { cpu: 0.08, ram: 0.18, gpu: 0.12, storage: 0.16 },
      "Level Design": { cpu: 0.08, ram: 0.15, gpu: 0.1, storage: 0.14 },
      DRM: { cpu: 0.08, ram: 0.04, gpu: 0.01, storage: 0.04 }
    },
    WORK_ITEM_CATEGORY_WEIGHTS = {
      preparation: { cpu: 0.25, ram: 0.25, gpu: 0.25, storage: 0.25 },
      BugFixing: { cpu: 0.4, ram: 0.3, gpu: 0.15, storage: 0.15 },
      Engine: { cpu: 0.5, ram: 0.25, gpu: 0.1, storage: 0.15 },
      Gameplay: { cpu: 0.35, ram: 0.35, gpu: 0.15, storage: 0.15 },
      "Story/Quests": { cpu: 0.15, ram: 0.35, gpu: 0.15, storage: 0.35 },
      Dialogs: { cpu: 0.15, ram: 0.35, gpu: 0.1, storage: 0.4 },
      "Level Design": { cpu: 0.25, ram: 0.35, gpu: 0.2, storage: 0.2 },
      AI: { cpu: 0.55, ram: 0.25, gpu: 0.1, storage: 0.1 },
      "World Design": { cpu: 0.2, ram: 0.35, gpu: 0.25, storage: 0.2 },
      Graphic: { cpu: 0.15, ram: 0.2, gpu: 0.55, storage: 0.1 },
      Sound: { cpu: 0.15, ram: 0.25, gpu: 0.15, storage: 0.45 }
    },
    ENGINE_WORK_ITEM_WEIGHTS = { cpu: 0.45, ram: 0.25, gpu: 0.2, storage: 0.1 },
    RESEARCH_WORK_ITEM_WEIGHTS = { cpu: 0.3, ram: 0.3, gpu: 0.1, storage: 0.3 },
    DEFAULT_WORK_ITEM_WEIGHTS = { cpu: 0.25, ram: 0.25, gpu: 0.25, storage: 0.25 },
    PROJECT_FACTOR_MIN = 0,
    PROJECT_FACTOR_MAX = 1,
    PROJECT_BUG_QUALITY_MIN = 0.1,
    DEFAULT_PROJECT_MODIFIERS = { speedFactor: 1, outputFactor: 1, researchFactor: 1, bugChanceMultiplier: 1, bugQualityPenalty: 0 };

  // Tier/cost/maintenance dưới đây là stat gameplay để cân bằng tiến trình studio,
  // không phải benchmark phần cứng thật tuyệt đối.
  var PARTS = [
      { id: "cpu-basic-1", category: "cpu", name: "Basic CPU", tier: 1, cost: 0, maintenance: 0, release: CATALOG_START_DATE, discontinue: date(5, 1, 1) },
      { id: "cpu-486dx-66", category: "cpu", name: "Intel 486DX-66", tier: 2, cost: 6E4, maintenance: 2E3, release: date(5, 1, 1), discontinue: date(9, 1, 1), important: !0 },
      { id: "cpu-pentium-100", category: "cpu", name: "Intel Pentium 100", tier: 3, cost: 11E4, maintenance: 3E3, release: date(8, 1, 1), discontinue: date(12, 1, 1), important: !0 },
      { id: "cpu-pentium-ii-300", category: "cpu", name: "Intel Pentium II 300", tier: 4, cost: 2E5, maintenance: 5E3, release: date(11, 1, 1), discontinue: date(15, 1, 1), important: !0 },
      { id: "cpu-athlon-1ghz", category: "cpu", name: "AMD Athlon 1 GHz", tier: 5, cost: 32E4, maintenance: 7E3, release: date(14, 1, 1), discontinue: date(18, 1, 1), important: !0 },
      { id: "cpu-pentium-4-24", category: "cpu", name: "Intel Pentium 4 2.4 GHz", tier: 6, cost: 48E4, maintenance: 9E3, release: date(16, 1, 1), discontinue: date(20, 1, 1), important: !0 },
      { id: "cpu-athlon-64-x2", category: "cpu", name: "AMD Athlon 64 X2", tier: 7, cost: 72E4, maintenance: 12E3, release: date(18, 1, 1), discontinue: date(22, 1, 1), important: !0 },
      { id: "cpu-core-2-duo-e6600", category: "cpu", name: "Intel Core 2 Duo E6600", tier: 8, cost: 105E4, maintenance: 16E3, release: date(20, 1, 1), discontinue: date(24, 1, 1), important: !0 },
      { id: "cpu-core-i7-920", category: "cpu", name: "Intel Core i7-920", tier: 9, cost: 15E5, maintenance: 22E3, release: date(22, 1, 1), discontinue: date(26, 1, 1), important: !0 },
      { id: "cpu-ryzen-5-1600", category: "cpu", name: "AMD Ryzen 5 1600", tier: 10, cost: 22E5, maintenance: 28E3, release: date(24, 1, 1), discontinue: date(28, 1, 1), important: !0 },
      { id: "cpu-core-i7-9700k", category: "cpu", name: "Intel Core i7-9700K", tier: 11, cost: 32E5, maintenance: 36E3, release: date(26, 1, 1), discontinue: date(30, 1, 1), important: !0 },
      { id: "cpu-ryzen-9-5900x", category: "cpu", name: "AMD Ryzen 9 5900X", tier: 12, cost: 45E5, maintenance: 48E3, release: date(27, 1, 1), discontinue: FAR_FUTURE_DATE, important: !0 },

      { id: "ram-basic-1", category: "ram", name: "Basic RAM", tier: 1, cost: 0, maintenance: 0, release: CATALOG_START_DATE, discontinue: date(5, 1, 1) },
      { id: "ram-8mb-fastpage", category: "ram", name: "8 MB Fast Page RAM", tier: 2, cost: 4E4, maintenance: 1E3, release: date(5, 1, 1), discontinue: date(9, 1, 1), important: !0 },
      { id: "ram-32mb-edo", category: "ram", name: "32 MB EDO RAM", tier: 3, cost: 9E4, maintenance: 2E3, release: date(8, 1, 1), discontinue: date(12, 1, 1), important: !0 },
      { id: "ram-128mb-sdram", category: "ram", name: "128 MB SDRAM", tier: 4, cost: 16E4, maintenance: 4E3, release: date(11, 1, 1), discontinue: date(15, 1, 1), important: !0 },
      { id: "ram-256mb-pc100", category: "ram", name: "256 MB PC100 SDRAM", tier: 5, cost: 24E4, maintenance: 5E3, release: date(14, 1, 1), discontinue: date(18, 1, 1), important: !0 },
      { id: "ram-512mb-ddr266", category: "ram", name: "512 MB DDR-266", tier: 6, cost: 36E4, maintenance: 7E3, release: date(16, 1, 1), discontinue: date(20, 1, 1), important: !0 },
      { id: "ram-1gb-ddr2-533", category: "ram", name: "1 GB DDR2-533", tier: 7, cost: 54E4, maintenance: 9E3, release: date(18, 1, 1), discontinue: date(22, 1, 1), important: !0 },
      { id: "ram-2gb-ddr2-800", category: "ram", name: "2 GB DDR2-800", tier: 8, cost: 78E4, maintenance: 12E3, release: date(20, 1, 1), discontinue: date(24, 1, 1), important: !0 },
      { id: "ram-4gb-ddr3-1333", category: "ram", name: "4 GB DDR3-1333", tier: 9, cost: 112E4, maintenance: 16E3, release: date(22, 1, 1), discontinue: date(26, 1, 1), important: !0 },
      { id: "ram-8gb-ddr3-1600", category: "ram", name: "8 GB DDR3-1600", tier: 10, cost: 16E5, maintenance: 21E3, release: date(24, 1, 1), discontinue: date(28, 1, 1), important: !0 },
      { id: "ram-16gb-ddr4-2666", category: "ram", name: "16 GB DDR4-2666", tier: 11, cost: 23E5, maintenance: 28E3, release: date(26, 1, 1), discontinue: date(30, 1, 1), important: !0 },
      { id: "ram-32gb-ddr4-3600", category: "ram", name: "32 GB DDR4-3600", tier: 12, cost: 34E5, maintenance: 38E3, release: date(27, 1, 1), discontinue: FAR_FUTURE_DATE, important: !0 },

      { id: "gpu-basic-1", category: "gpu", name: "Basic GPU", tier: 1, cost: 0, maintenance: 0, release: CATALOG_START_DATE, discontinue: date(5, 1, 1) },
      { id: "gpu-svga-1mb", category: "gpu", name: "SVGA 1 MB", tier: 2, cost: 5E4, maintenance: 1E3, release: date(5, 1, 1), discontinue: date(9, 1, 1), important: !0 },
      { id: "gpu-voodoo-1", category: "gpu", name: "3dfx Voodoo Graphics", tier: 3, cost: 12E4, maintenance: 3E3, release: date(8, 1, 1), discontinue: date(12, 1, 1), important: !0 },
      { id: "gpu-geforce-256", category: "gpu", name: "GeForce 256", tier: 4, cost: 22E4, maintenance: 5E3, release: date(11, 1, 1), discontinue: date(15, 1, 1), important: !0 },
      { id: "gpu-radeon-9700-pro", category: "gpu", name: "ATI Radeon 9700 Pro", tier: 5, cost: 34E4, maintenance: 7E3, release: date(14, 1, 1), discontinue: date(18, 1, 1), important: !0 },
      { id: "gpu-geforce-6800-ultra", category: "gpu", name: "GeForce 6800 Ultra", tier: 6, cost: 52E4, maintenance: 1E4, release: date(16, 1, 1), discontinue: date(20, 1, 1), important: !0 },
      { id: "gpu-geforce-8800-gtx", category: "gpu", name: "GeForce 8800 GTX", tier: 7, cost: 78E4, maintenance: 14E3, release: date(18, 1, 1), discontinue: date(22, 1, 1), important: !0 },
      { id: "gpu-radeon-hd-5870", category: "gpu", name: "Radeon HD 5870", tier: 8, cost: 115E4, maintenance: 19E3, release: date(20, 1, 1), discontinue: date(24, 1, 1), important: !0 },
      { id: "gpu-geforce-gtx-680", category: "gpu", name: "GeForce GTX 680", tier: 9, cost: 17E5, maintenance: 25E3, release: date(22, 1, 1), discontinue: date(26, 1, 1), important: !0 },
      { id: "gpu-geforce-gtx-1080", category: "gpu", name: "GeForce GTX 1080", tier: 10, cost: 25E5, maintenance: 33E3, release: date(24, 1, 1), discontinue: date(28, 1, 1), important: !0 },
      { id: "gpu-radeon-rx-6800-xt", category: "gpu", name: "Radeon RX 6800 XT", tier: 11, cost: 37E5, maintenance: 44E3, release: date(26, 1, 1), discontinue: date(30, 1, 1), important: !0 },
      { id: "gpu-geforce-rtx-3080", category: "gpu", name: "GeForce RTX 3080", tier: 12, cost: 52E5, maintenance: 58E3, release: date(27, 1, 1), discontinue: FAR_FUTURE_DATE, important: !0 },

      { id: "storage-basic-1", category: "storage", name: "Basic Storage", tier: 1, cost: 0, maintenance: 0, release: CATALOG_START_DATE, discontinue: date(5, 1, 1) },
      { id: "storage-540mb-hdd", category: "storage", name: "540 MB HDD", tier: 2, cost: 35E3, maintenance: 1E3, release: date(5, 1, 1), discontinue: date(9, 1, 1), important: !0 },
      { id: "storage-2gb-hdd", category: "storage", name: "2 GB HDD", tier: 3, cost: 8E4, maintenance: 2E3, release: date(8, 1, 1), discontinue: date(12, 1, 1), important: !0 },
      { id: "storage-20gb-ide", category: "storage", name: "20 GB IDE HDD", tier: 4, cost: 15E4, maintenance: 3E3, release: date(11, 1, 1), discontinue: date(15, 1, 1), important: !0 },
      { id: "storage-80gb-ide", category: "storage", name: "80 GB IDE HDD", tier: 5, cost: 23E4, maintenance: 5E3, release: date(14, 1, 1), discontinue: date(18, 1, 1), important: !0 },
      { id: "storage-250gb-sata", category: "storage", name: "250 GB SATA HDD", tier: 6, cost: 35E4, maintenance: 7E3, release: date(16, 1, 1), discontinue: date(20, 1, 1), important: !0 },
      { id: "storage-500gb-sata", category: "storage", name: "500 GB SATA HDD", tier: 7, cost: 52E4, maintenance: 9E3, release: date(18, 1, 1), discontinue: date(22, 1, 1), important: !0 },
      { id: "storage-120gb-ssd", category: "storage", name: "120 GB SATA SSD", tier: 8, cost: 8E5, maintenance: 12E3, release: date(20, 1, 1), discontinue: date(24, 1, 1), important: !0 },
      { id: "storage-512gb-ssd", category: "storage", name: "512 GB SATA SSD", tier: 9, cost: 12E5, maintenance: 16E3, release: date(22, 1, 1), discontinue: date(26, 1, 1), important: !0 },
      { id: "storage-1tb-nvme", category: "storage", name: "1 TB NVMe SSD", tier: 10, cost: 18E5, maintenance: 22E3, release: date(24, 1, 1), discontinue: date(28, 1, 1), important: !0 },
      { id: "storage-2tb-nvme", category: "storage", name: "2 TB NVMe SSD", tier: 11, cost: 27E5, maintenance: 3E4, release: date(26, 1, 1), discontinue: date(30, 1, 1), important: !0 },
      { id: "storage-4tb-nvme", category: "storage", name: "4 TB NVMe SSD", tier: 12, cost: 39E5, maintenance: 42E3, release: date(27, 1, 1), discontinue: FAR_FUTURE_DATE, important: !0 }
    ],
    PRESETS = [
      { id: DEFAULT_PRESET_ID, name: "Basic Office PC", description: "A basic machine to open a new workspace.", parts: DEFAULT_PARTS, tier: 1, cost: 5E4, maintenance: 500, release: CATALOG_START_DATE, discontinue: date(5, 1, 1), important: !0 },
      { id: "balanced-office-pc", name: "Balanced Office PC", description: "A stable configuration for new staff.", parts: { cpu: "cpu-486dx-66", ram: "ram-8mb-fastpage", gpu: "gpu-svga-1mb", storage: "storage-540mb-hdd" }, tier: 2, cost: 16E4, maintenance: 1E3, release: date(5, 1, 1), discontinue: date(9, 1, 1), important: !0 },
      { id: "pro-office-pc", name: "Powerful Workstation", description: "A better starting machine for a growing studio.", parts: { cpu: "cpu-pentium-100", ram: "ram-32mb-edo", gpu: "gpu-voodoo-1", storage: "storage-2gb-hdd" }, tier: 3, cost: 3E5, maintenance: 2E3, release: date(8, 1, 1), discontinue: date(12, 1, 1), important: !0 },
      { id: "accelerated-3d-workstation", name: "3D Accelerated Workstation", description: "The first configuration suitable for a serious 3D pipeline.", parts: { cpu: "cpu-pentium-ii-300", ram: "ram-128mb-sdram", gpu: "gpu-geforce-256", storage: "storage-20gb-ide" }, tier: 4, cost: 58E4, maintenance: 35E2, release: date(11, 1, 1), discontinue: date(15, 1, 1), important: !0 },
      { id: "internet-era-workstation", name: "Internet Era Workstation", description: "A balanced configuration for a game development team and larger engines.", parts: { cpu: "cpu-athlon-1ghz", ram: "ram-256mb-pc100", gpu: "gpu-radeon-9700-pro", storage: "storage-80gb-ide" }, tier: 5, cost: 85E4, maintenance: 5E3, release: date(14, 1, 1), discontinue: date(18, 1, 1), important: !0 },
      { id: "dual-core-dev-rig", name: "Dual-Core Dev Rig", description: "A workstation for content production and parallel research.", parts: { cpu: "cpu-athlon-64-x2", ram: "ram-1gb-ddr2-533", gpu: "gpu-geforce-6800-ultra", storage: "storage-250gb-sata" }, tier: 6, cost: 14E5, maintenance: 8E3, release: date(18, 1, 1), discontinue: date(22, 1, 1), important: !0 },
      { id: "hd-content-workstation", name: "HD Content Workstation", description: "A powerful configuration for heavy graphics projects and large-scale games.", parts: { cpu: "cpu-core-2-duo-e6600", ram: "ram-4gb-ddr3-1333", gpu: "gpu-radeon-hd-5870", storage: "storage-120gb-ssd" }, tier: 7, cost: 22E5, maintenance: 12E3, release: date(20, 1, 1), discontinue: date(24, 1, 1), important: !0 },
      { id: "indie-pro-workstation", name: "Indie Pro Workstation", description: "A fast SSD workstation for teams with many features and multi-platform targets.", parts: { cpu: "cpu-core-i7-920", ram: "ram-8gb-ddr3-1600", gpu: "gpu-geforce-gtx-680", storage: "storage-512gb-ssd" }, tier: 8, cost: 32E5, maintenance: 18E3, release: date(22, 1, 1), discontinue: date(26, 1, 1), important: !0 },
      { id: "modern-studio-workstation", name: "Modern Studio Workstation", description: "An end-of-timeline configuration for studios with many staff and AAA projects.", parts: { cpu: "cpu-ryzen-9-5900x", ram: "ram-32gb-ddr4-3600", gpu: "gpu-radeon-rx-6800-xt", storage: "storage-2tb-nvme" }, tier: 9, cost: 5E6, maintenance: 26E3, release: date(27, 1, 1), discontinue: FAR_FUTURE_DATE, important: !0 }
    ];

  WorkstationService.DEFAULT_PRESET_ID = DEFAULT_PRESET_ID;
  WorkstationService.DEFAULT_PARTS = DEFAULT_PARTS;
  WorkstationService.PART_CATEGORIES = PART_CATEGORIES;
  WorkstationService.RESALE_FACTOR = RESALE_FACTOR;
  WorkstationService.VACANT_MAINTENANCE_FACTOR = VACANT_MAINTENANCE_FACTOR;
  WorkstationService.TIMELINE_WARNING_WEEKS = TIMELINE_WARNING_WEEKS;
  WorkstationService.PROJECT_FACTOR_MIN = PROJECT_FACTOR_MIN;
  WorkstationService.PROJECT_FACTOR_MAX = PROJECT_FACTOR_MAX;
  WorkstationService.PROJECT_BUG_QUALITY_MIN = PROJECT_BUG_QUALITY_MIN;
  WorkstationService.DEFAULT_PROJECT_MODIFIERS = DEFAULT_PROJECT_MODIFIERS;

  WorkstationService.getPartCategories = function() {
    return PART_CATEGORIES.slice()
  };
  WorkstationService.getCategoryLabel = function(category) {
    return CATEGORY_LABELS[category] || category
  };
  WorkstationService.getCategoryIcon = function(category) {
    return CATEGORY_ICONS[category] || CATEGORY_ICONS.workstation
  };
  WorkstationService.getAllParts = function() {
    return PARTS.slice()
  };
  WorkstationService.getAllPresets = function() {
    return PRESETS.slice()
  };
  WorkstationService.getPart = function(partId, category) {
    var part = PARTS.first(function(item) { return item.id === partId });
    if (!part && category) part = WorkstationService.getDefaultPart(category);
    return part
  };
  WorkstationService.getDefaultPart = function(category) {
    return PARTS.first(function(item) { return item.id === DEFAULT_PARTS[category] })
  };
  WorkstationService.getPreset = function(presetId) {
    return PRESETS.first(function(item) { return item.id === presetId }) || PRESETS[0]
  };
  WorkstationService.getPresetById = function(presetId) {
    return PRESETS.first(function(item) { return item.id === presetId }) || null
  };
  WorkstationService.getDefaultPreset = function() {
    return PRESETS[0]
  };
  WorkstationService.getPlayerBaselinePresetId = function(level) {
    level = normalizeOfficeLevel(level);
    return PLAYER_BASELINE_PRESET_IDS[level] || DEFAULT_PRESET_ID
  };
  WorkstationService.getPlayerBaselinePreset = function(level) {
    return WorkstationService.getPreset(WorkstationService.getPlayerBaselinePresetId(level))
  };
  WorkstationService.getPlayerBaselineParts = function(level) {
    var preset = WorkstationService.getPlayerBaselinePreset(level),
      parts = {};
    for (var i = 0; i < PART_CATEGORIES.length; i++) {
      var category = PART_CATEGORIES[i],
        partId = preset.parts && preset.parts[category] ? preset.parts[category] : DEFAULT_PARTS[category],
        part = WorkstationService.getPart(partId, category);
      parts[category] = part.id
    }
    return parts
  };
  WorkstationService.getAvailablePresets = function(company) {
    return PRESETS.filter(function(preset) { return WorkstationService.isPresetActive(company, preset) })
  };
  WorkstationService.getAvailableParts = function(company, category) {
    return PARTS.filter(function(part) { return part.category === category && WorkstationService.isPartActive(company, part) })
  };
  WorkstationService.getAvailableUpgradeParts = function(company, slot, category) {
    var workstation = WorkstationService.getWorkstation(company, slot),
      currentPart = workstation ? WorkstationService.getPart(workstation.parts[category], category) : null;
    return WorkstationService.getAvailableParts(company, category).filter(function(part) {
      return currentPart && part.id !== currentPart.id && part.tier > currentPart.tier
    })
  };
  WorkstationService.isPartActive = function(company, part) {
    return "active" === WorkstationService.getAvailabilityStatus(company, part)
  };
  WorkstationService.isPresetActive = function(company, preset) {
    return "active" === WorkstationService.getAvailabilityStatus(company, preset)
  };
  WorkstationService.getAvailabilityStatus = function(company, item) {
    if (!item) return "unknown";
    if (!item.release && !item.discontinue) return "active";
    var now = getCompanyWeek(company);
    if (null === now) return "active";
    var release = item.release ? dateToWeek(item.release) : 0,
      discontinue = item.discontinue ? dateToWeek(item.discontinue) : 999999;
    if (now < release) return "unreleased";
    return now >= discontinue ? "discontinued" : "active"
  };
  WorkstationService.getAvailabilityLabel = function(company, item, installed) {
    var status = WorkstationService.getAvailabilityStatus(company, item);
    return installed && "discontinued" === status ? "Discontinued · Legacy installed".localize("workstation part status") : "active" === status ? "Active".localize("workstation part status") : "discontinued" === status ? "Discontinued".localize("workstation part status") : "Unreleased".localize("workstation part status")
  };
  WorkstationService.getInstalledPartStatus = function(company, slot, category) {
    var workstation = WorkstationService.getWorkstation(company, slot),
      part = workstation && workstation.parts ? WorkstationService.getPart(workstation.parts[category], category) : null;
    return {
      part: part,
      status: WorkstationService.getAvailabilityStatus(company, part),
      label: WorkstationService.getAvailabilityLabel(company, part, !0)
    }
  };
  WorkstationService.getWorkstationBaseMaintenance = function(workstation) {
    if (!workstation) return 0;
    var preset = WorkstationService.getPreset(workstation.presetId),
      maintenance = getMaintenanceValue(preset),
      parts = workstation.parts || {};
    for (var i = 0; i < PART_CATEGORIES.length; i++) {
      var category = PART_CATEGORIES[i],
        part = WorkstationService.getPart(parts[category], category);
      maintenance += getMaintenanceValue(part)
    }
    return maintenance
  };
  WorkstationService.getMonthlyMaintenanceFactor = function(company, workstation) {
    if (!workstation) return 0;
    var slot = parseInt(workstation.slot, 10);
    isNaN(slot) && (slot = 0);
    if (0 === slot) return 1;
    return WorkstationService.isSlotOccupied(company, slot) ? 1 : VACANT_MAINTENANCE_FACTOR
  };
  WorkstationService.getMonthlyMaintenanceForSlot = function(company, slot) {
    var workstation = WorkstationService.getWorkstation(company, slot);
    if (!workstation) return 0;
    return Math.floor(WorkstationService.getWorkstationBaseMaintenance(workstation) * WorkstationService.getMonthlyMaintenanceFactor(company, workstation))
  };
  WorkstationService.getMonthlyMaintenance = function(company) {
    if (!company) return 0;
    company.workstations = WorkstationService.normalizeCompanyWorkstations(company);
    var total = 0;
    for (var slot in company.workstations)
      if (company.workstations.hasOwnProperty(slot)) total += WorkstationService.getMonthlyMaintenanceForSlot(company, slot);
    return isNaN(total) ? 0 : Math.floor(total)
  };
  WorkstationService.hasLegacyInstalledParts = function(company, slot) {
    var workstation = WorkstationService.getWorkstation(company, slot);
    if (!workstation || !workstation.parts) return !1;
    for (var i = 0; i < PART_CATEGORIES.length; i++)
      if ("discontinued" === WorkstationService.getInstalledPartStatus(company, slot, PART_CATEGORIES[i]).status) return !0;
    return !1
  };
  WorkstationService.getTimelineNewsEvents = function(company) {
    if (!company) return [];
    company.flags || (company.flags = {});
    company.flags.workstationTimelineNewsShown || (company.flags.workstationTimelineNewsShown = []);
    var now = getCompanyWeek(company);
    if (null === now || 0 === now) return [];
    var shown = company.flags.workstationTimelineNewsShown,
      groups = {};
    collectTimelineEvents(groups, PARTS, now, "release");
    collectTimelineEvents(groups, PRESETS, now, "release");
    collectTimelineEvents(groups, PARTS, now, "warning");
    collectTimelineEvents(groups, PRESETS, now, "warning");
    var events = [];
    for (var key in groups)
      if (groups.hasOwnProperty(key) && -1 === shown.indexOf(key)) {
        shown.push(key);
        events.push(groups[key])
      }
    return events
  };
  WorkstationService.getProjectHardwareRequirement = function(game, selectedFeatures) {
    game && game.currentGame && !game.gameSize && (game = game.currentGame);
    game || (game = {});
    var size = normalizeGameSize(game.gameSize),
      base = PROJECT_SIZE_REQUIREMENTS[size],
      requiredTiers = copyCategoryValues(base),
      featureBonuses = emptyCategoryValues(),
      features = collectProjectFeatures(game, selectedFeatures);
    for (var i = 0; i < features.length; i++) {
      var feature = features[i],
        weights = getFeatureRequirementWeights(feature),
        value = getFeatureRequirementValue(feature);
      for (var category in weights)
        weights.hasOwnProperty(category) && (featureBonuses[category] += value * weights[category])
    }
    for (i = 0; i < PART_CATEGORIES.length; i++) {
      category = PART_CATEGORIES[i];
      requiredTiers[category] = Math.ceil(requiredTiers[category] + featureBonuses[category]).clamp(1, 12)
    }
    return {
      gameSize: size,
      baseTiers: copyCategoryValues(base),
      featureBonuses: featureBonuses,
      requiredTiers: requiredTiers,
      selectedFeatureCount: features.length
    }
  };
  WorkstationService.getProjectWorkItemWeights = function(workItem) {
    return copyCategoryValues(getWorkItemWeights(workItem))
  };
  WorkstationService.getEngineHardwareRequirement = function(engineDev) {
    var parts = engineDev && engineDev.parts ? engineDev.parts : [],
      requiredTiers = { cpu: 1, ram: 1, gpu: 1, storage: 1 };
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i],
        value = getFeatureRequirementValue(part),
        weights = getFeatureRequirementWeights(part);
      value || (value = "undefined" != typeof Research && Research.getEnginePoints ? Math.max(1, Research.getEnginePoints(part) / 10) : 1);
      requiredTiers.cpu += value * weights.cpu * 0.85;
      requiredTiers.ram += value * weights.ram * 0.75;
      requiredTiers.gpu += value * weights.gpu * 0.9;
      requiredTiers.storage += value * weights.storage * 0.65
    }
    for (i = 0; i < PART_CATEGORIES.length; i++) {
      var category = PART_CATEGORIES[i];
      requiredTiers[category] = Math.ceil(requiredTiers[category]).clamp(1, 12)
    }
    return {
      kind: "engine",
      requiredTiers: requiredTiers,
      selectedFeatureCount: parts.length
    }
  };
  WorkstationService.getResearchHardwareRequirement = function(research) {
    research = getResearchDefinition(research);
    var value = getFeatureRequirementValue(research);
    value || (value = research && research.duration ? Math.max(1, research.duration / 5E3) : 1);
    var weights = getFeatureRequirementWeights(research),
      requiredTiers = {};
    for (var i = 0; i < PART_CATEGORIES.length; i++) {
      var category = PART_CATEGORIES[i];
      requiredTiers[category] = Math.ceil(1 + value * weights[category] * 0.75).clamp(1, 12)
    }
    return {
      kind: "research",
      research: research,
      requiredTiers: requiredTiers,
      selectedFeatureCount: research ? 1 : 0
    }
  };
  WorkstationService.getStaffProjectHardwareStatus = function(company, staffMember, game, workItem, selectedFeatures) {
    var requirement = WorkstationService.getProjectHardwareRequirement(game || company && company.currentGame, selectedFeatures),
      weights = getWorkItemWeights(workItem),
      status = getHardwareStatus(company, staffMember, requirement, weights);
    status.kind = "project";
    return status
  };
  WorkstationService.getStaffProjectModifiers = function(company, staffMember, game, workItem, selectedFeatures) {
    return WorkstationService.getStaffProjectHardwareStatus(company, staffMember, game, workItem, selectedFeatures)
  };
  WorkstationService.getStaffEngineHardwareStatus = function(company, staffMember, engineDev) {
    var status = getHardwareStatus(company, staffMember, WorkstationService.getEngineHardwareRequirement(engineDev), ENGINE_WORK_ITEM_WEIGHTS);
    status.kind = "engine";
    return status
  };
  WorkstationService.getStaffResearchHardwareStatus = function(company, staffMember, research) {
    var status = getHardwareStatus(company, staffMember, WorkstationService.getResearchHardwareRequirement(research), RESEARCH_WORK_ITEM_WEIGHTS);
    status.kind = "research";
    return status
  };
  WorkstationService.getProjectHardwareWarnings = function(company, game, selectedFeatures, workItems) {
    if (!company || !company.staff) return [];
    game || (game = company.currentGame);
    workItems && 0 < workItems.length || (workItems = [null]);
    var warnings = [];
    for (var i = 0; i < company.staff.length; i++) {
      var staffMember = company.staff[i],
        worstStatus = null;
      for (var j = 0; j < workItems.length; j++) {
        var status = WorkstationService.getStaffProjectHardwareStatus(company, staffMember, game, workItems[j], selectedFeatures);
        (!worstStatus || status.deficitScore + status.legacyScore > worstStatus.deficitScore + worstStatus.legacyScore) && (worstStatus = status)
      }
      worstStatus && !worstStatus.ok && (worstStatus.message = getProjectWarningMessage(worstStatus), warnings.push(worstStatus))
    }
    warnings.sort(function(left, right) { return right.deficitScore + right.legacyScore - (left.deficitScore + left.legacyScore) });
    return warnings
  };
  WorkstationService.createDefaultWorkstation = function(slot, occupied) {
    return WorkstationService.createWorkstationFromPreset(slot, DEFAULT_PRESET_ID, occupied)
  };
  WorkstationService.createWorkstationFromPreset = function(slot, presetId, occupied) {
    var preset = WorkstationService.getPreset(presetId),
      parts = {};
    for (var i = 0; i < PART_CATEGORIES.length; i++) {
      var category = PART_CATEGORIES[i],
        partId = preset.parts && preset.parts[category] ? preset.parts[category] : DEFAULT_PARTS[category];
      parts[category] = WorkstationService.getPart(partId, category).id
    }
    return {
      slot: parseInt(slot, 10),
      presetId: preset.id,
      parts: parts,
      occupied: !0 === occupied,
      state: !0 === occupied ? "occupied" : "vacant"
    }
  };
  WorkstationService.applyPlayerBaselineForLevel = function(company, level) {
    if (!company) return { ok: !1, reason: "no-company" };
    level = normalizeOfficeLevel(void 0 === level || null === level ? company.currentLevel : level);
    company.workstations || (company.workstations = {});
    var targetPreset = WorkstationService.getPlayerBaselinePreset(level),
      baselinePreset = resolveAvailableBaselinePreset(company, targetPreset),
      workstation = WorkstationService.getWorkstation(company, 0),
      upgradedCategories = [];
    workstation || (workstation = WorkstationService.createDefaultWorkstation(0, !0), company.workstations[0] = workstation);
    workstation.slot = 0;
    workstation.occupied = !0;
    workstation.state = "occupied";
    workstation.parts || (workstation.parts = {});
    for (var i = 0; i < PART_CATEGORIES.length; i++) {
      var category = PART_CATEGORIES[i],
        baselinePartId = baselinePreset.parts && baselinePreset.parts[category] ? baselinePreset.parts[category] : DEFAULT_PARTS[category],
        baselinePart = WorkstationService.getPart(baselinePartId, category),
        currentPart = WorkstationService.getPart(workstation.parts[category], category);
      if (!currentPart || currentPart.tier < baselinePart.tier) {
        workstation.parts[category] = baselinePart.id;
        upgradedCategories.push(category)
      } else workstation.parts[category] = currentPart.id
    }
    var currentPreset = WorkstationService.getPreset(workstation.presetId);
    (!currentPreset || currentPreset.tier < baselinePreset.tier) && (workstation.presetId = baselinePreset.id);
    return {
      ok: !0,
      level: level,
      preset: baselinePreset,
      workstation: workstation,
      upgradedCategories: upgradedCategories
    }
  };
  WorkstationService.getMaxStaffSlot = function(company) {
    if (!company || 2 > company.currentLevel) return 0;
    return 4 === company.currentLevel ? 6 : 4
  };
  WorkstationService.isStaffSlotAllowed = function(company, slot) {
    slot = parseInt(slot, 10);
    return 0 < slot && slot <= WorkstationService.getMaxStaffSlot(company)
  };
  WorkstationService.getFirstOpenStaffSlot = function(company) {
    if (!company || !company.staff) return null;
    if (1 < company.maxStaff && company.staff.length >= company.maxStaff) return null;
    var maxSlot = WorkstationService.getMaxStaffSlot(company);
    for (var slot = 1; slot <= maxSlot; slot++)
      if (!company.staff.some(function(member) { return member.slot == slot })) return slot;
    return null
  };
  WorkstationService.getWorkstation = function(company, slot) {
    if (!company) return null;
    company.workstations || (company.workstations = {});
    return company.workstations[slot] || null
  };
  WorkstationService.hasWorkstation = function(company, slot) {
    return !!WorkstationService.getWorkstation(company, slot)
  };
  WorkstationService.isStaffSearchLocked = function(slot) {
    var searchData = "undefined" != typeof GameManager && GameManager.uiSettings ? GameManager.uiSettings.findStaffData : null;
    return !!(searchData && searchData.slot == slot)
  };
  WorkstationService.isSlotOccupied = function(company, slot) {
    slot = parseInt(slot, 10);
    return !!(company && company.staff && company.staff.some(function(member) { return member && member.slot == slot }))
  };
  WorkstationService.canPurchasePresetForSlot = function(company, slot, presetId) {
    slot = parseInt(slot, 10);
    var preset = WorkstationService.getPresetById(presetId),
      reason = null;
    if (!company) reason = "no-company";
    else if (1 >= company.maxStaff) reason = "staff-management-locked";
    else if (company.staff && company.staff.length >= company.maxStaff) reason = "staff-cap-reached";
    else if (!WorkstationService.isStaffSlotAllowed(company, slot)) reason = "invalid-slot";
    else if (WorkstationService.hasWorkstation(company, slot)) reason = "slot-has-workstation";
    else if (company.staff && company.staff.some(function(member) { return member.slot == slot })) reason = "slot-occupied";
    else if (WorkstationService.isStaffSearchLocked(slot)) reason = "staff-search-running";
    else if (!preset) reason = "invalid-preset";
    else if (!WorkstationService.isPresetActive(company, preset)) reason = "preset-not-active";
    else if (company.cash < preset.cost) reason = "not-enough-cash";
    return { ok: null === reason, reason: reason, preset: preset, slot: slot, cost: preset ? preset.cost : 0 }
  };
  WorkstationService.purchasePresetForSlot = function(company, slot, presetId) {
    var result = WorkstationService.canPurchasePresetForSlot(company, slot, presetId);
    if (!result.ok) return result;
    company.workstations || (company.workstations = {});
    company.adjustCash(-result.preset.cost, "Workstation".localize("cash log"));
    company.workstations[result.slot] = WorkstationService.createWorkstationFromPreset(result.slot, result.preset.id, !1);
    result.workstation = company.workstations[result.slot];
    return result
  };
  WorkstationService.markSlotVacant = function(company, slot) {
    var workstation = WorkstationService.getWorkstation(company, slot);
    workstation && (workstation.occupied = !1, workstation.state = "vacant");
    return workstation
  };
  WorkstationService.getWorkstationResaleValue = function(workstation) {
    if (!workstation) return 0;
    var preset = WorkstationService.getPreset(workstation.presetId),
      value = preset ? preset.cost : 0,
      parts = workstation.parts || {};
    for (var i = 0; i < PART_CATEGORIES.length; i++) {
      var part = WorkstationService.getPart(parts[PART_CATEGORIES[i]], PART_CATEGORIES[i]);
      part && (value += part.cost || 0)
    }
    return Math.floor(value * RESALE_FACTOR)
  };
  WorkstationService.canSellWorkstation = function(company, slot) {
    slot = parseInt(slot, 10);
    var reason = null,
      workstation = company && company.workstations ? company.workstations[slot] : null;
    if (!company) reason = "no-company";
    else if (0 === slot) reason = "player-workstation";
    else if (!workstation) reason = "no-workstation";
    else if (WorkstationService.isSlotOccupied(company, slot) || workstation.occupied) reason = "slot-occupied";
    else if (WorkstationService.isStaffSearchLocked(slot)) reason = "staff-search-running";
    return { ok: null === reason, reason: reason, slot: slot, workstation: workstation, resaleValue: WorkstationService.getWorkstationResaleValue(workstation) }
  };
  WorkstationService.sellWorkstation = function(company, slot) {
    var result = WorkstationService.canSellWorkstation(company, slot);
    if (!result.ok) return result;
    company.adjustCash(result.resaleValue, "Workstation resale".localize("cash log"));
    delete company.workstations[result.slot];
    return result
  };
  WorkstationService.getPartResaleValue = function(part) {
    if ("string" === typeof part) part = WorkstationService.getPart(part);
    return part ? Math.floor((part.cost || 0) * RESALE_FACTOR) : 0
  };
  WorkstationService.canUpgradePart = function(company, slot, category, partId) {
    slot = parseInt(slot, 10);
    var reason = null,
      workstation = WorkstationService.getWorkstation(company, slot),
      currentPart = workstation && workstation.parts ? WorkstationService.getPart(workstation.parts[category], category) : null,
      newPart = WorkstationService.getPart(partId),
      resaleValue = WorkstationService.getPartResaleValue(currentPart),
      netCost = newPart ? Math.max(0, (newPart.cost || 0) - resaleValue) : 0;
    if (!company) reason = "no-company";
    else if (-1 === PART_CATEGORIES.indexOf(category)) reason = "invalid-category";
    else if (!workstation) reason = "no-workstation";
    else if (!currentPart) reason = "invalid-current-part";
    else if (!newPart || newPart.category !== category) reason = "invalid-part";
    else if (newPart.id === currentPart.id) reason = "same-part";
    else if (newPart.tier <= currentPart.tier) reason = "not-upgrade";
    else if (!WorkstationService.isPartActive(company, newPart)) reason = "part-not-active";
    else if (company.cash < netCost) reason = "not-enough-cash";
    return {
      ok: null === reason,
      reason: reason,
      slot: slot,
      category: category,
      workstation: workstation,
      currentPart: currentPart,
      newPart: newPart,
      newCost: newPart ? newPart.cost || 0 : 0,
      resaleValue: resaleValue,
      netCost: netCost
    }
  };
  WorkstationService.upgradePart = function(company, slot, category, partId) {
    var result = WorkstationService.canUpgradePart(company, slot, category, partId);
    if (!result.ok) return result;
    company.adjustCash(-result.netCost, "Workstation upgrade".localize("cash log") + ": " + result.newPart.name.localize());
    result.workstation.parts[category] = result.newPart.id;
    return result
  };
  WorkstationService.getStaffSlots = function(company) {
    var slots = [];
    if (!company || !company.staff) return slots;
    for (var i = 0; i < company.staff.length; i++) {
      var staffMember = company.staff[i];
      staffMember && 0 !== staffMember.slot && -1 === slots.indexOf(staffMember.slot) && slots.push(staffMember.slot)
    }
    return slots
  };
  WorkstationService.normalizeCompanyWorkstations = function(company) {
    var workstations = company && company.workstations ? company.workstations : {};
    workstations = normalizeWorkstationCollection(workstations);
    ensureWorkstation(workstations, 0, !0);
    var staffSlots = WorkstationService.getStaffSlots(company);
    for (var i = 0; i < staffSlots.length; i++) ensureWorkstation(workstations, staffSlots[i], !0);
    syncOccupancy(workstations, company ? company.staff : []);
    return workstations
  };
  WorkstationService.migrateCompanySave = function(companyData) {
    if (!companyData) return companyData;
    companyData.workstations = normalizeWorkstationCollection(companyData.workstations);
    ensureWorkstation(companyData.workstations, 0, !0);
    var staff = companyData.staff || [];
    for (var i = 0; i < staff.length; i++) {
      var staffMember = staff[i],
        slot = staffMember && void 0 !== staffMember.slot ? staffMember.slot : 0;
      if (0 !== slot) ensureWorkstation(companyData.workstations, slot, !0)
    }
    syncOccupancy(companyData.workstations, staff);
    return companyData
  };
  WorkstationService.serializeCompanyWorkstations = function(company) {
    var workstations = WorkstationService.normalizeCompanyWorkstations(company),
      data = {};
    for (var slot in workstations)
      if (workstations.hasOwnProperty(slot)) data[slot] = serializeWorkstation(workstations[slot]);
    return data
  };

  function getProjectModifiers(deficitScore, legacyScore) {
    var speedPenalty = 0.08 * deficitScore + 0.06 * legacyScore,
      outputPenalty = 0.1 * deficitScore + 0.08 * legacyScore,
      bugMultiplier = 1 + 0.25 * deficitScore + 0.35 * legacyScore;
    return {
      speedFactor: (1 - speedPenalty).clamp(0.55, 1),
      outputFactor: (1 - outputPenalty).clamp(0.5, 1),
      researchFactor: (1 - outputPenalty).clamp(0.5, 1),
      bugChanceMultiplier: bugMultiplier.clamp(1, 3),
      bugQualityPenalty: ((bugMultiplier - 1) * 0.1).clamp(0, 0.25)
    }
  }

  function getHardwareStatus(company, staffMember, requirement, weights) {
    var slot = staffMember && void 0 !== staffMember.slot ? parseInt(staffMember.slot, 10) : 0,
      workstation = WorkstationService.getWorkstation(company, slot),
      categoryStatus = {},
      deficitScore = 0,
      legacyScore = 0,
      worstCategory = null,
      worstScore = 0;
    isNaN(slot) && (slot = 0);
    weights || (weights = DEFAULT_WORK_ITEM_WEIGHTS);
    requirement || (requirement = { requiredTiers: copyCategoryValues(PROJECT_SIZE_REQUIREMENTS.small) });
    for (var i = 0; i < PART_CATEGORIES.length; i++) {
      var category = PART_CATEGORIES[i],
        part = workstation && workstation.parts ? WorkstationService.getPart(workstation.parts[category], category) : null,
        partTier = part ? part.tier || 0 : 0,
        requiredTier = requirement.requiredTiers && requirement.requiredTiers[category] ? requirement.requiredTiers[category] : 1,
        deficit = Math.max(0, requiredTier - partTier),
        availability = part ? WorkstationService.getAvailabilityStatus(company, part) : "missing",
        materiallyLegacy = part && "discontinued" === availability && 2 <= requiredTier - partTier,
        weight = void 0 !== weights[category] ? weights[category] : DEFAULT_WORK_ITEM_WEIGHTS[category],
        weightedDeficit = deficit * weight,
        weightedLegacy = materiallyLegacy ? deficit * weight * 0.75 : 0;
      deficitScore += weightedDeficit;
      legacyScore += weightedLegacy;
      if (weightedDeficit + weightedLegacy > worstScore) {
        worstScore = weightedDeficit + weightedLegacy;
        worstCategory = category
      }
      categoryStatus[category] = {
        part: part,
        partTier: partTier,
        requiredTier: requiredTier,
        deficit: deficit,
        availability: availability,
        materiallyLegacy: !!materiallyLegacy,
        weight: weight
      }
    }
    return {
      ok: 0 === deficitScore && 0 === legacyScore,
      staffId: staffMember ? staffMember.id : null,
      staffName: staffMember && staffMember.name ? staffMember.name : "Staff".localize("workstation project warning"),
      slot: slot,
      workstation: workstation,
      requirement: requirement,
      workItemWeights: copyCategoryValues(weights),
      categoryStatus: categoryStatus,
      deficitScore: deficitScore,
      legacyScore: legacyScore,
      worstCategory: worstCategory,
      modifiers: getProjectModifiers(deficitScore, legacyScore)
    }
  }

  function getProjectWarningMessage(status) {
    var category = status.worstCategory ? WorkstationService.getCategoryLabel(status.worstCategory) : "hardware".localize("workstation project warning");
    return "Project hardware risk: {0}'s Workstation is below the {1} requirement.".localize("workstation project warning").format(status.staffName, category)
  }

  function normalizeGameSize(gameSize) {
    return "aaa" === gameSize || "large" === gameSize || "medium" === gameSize || "small" === gameSize ? gameSize : "small"
  }

  function collectProjectFeatures(game, selectedFeatures) {
    var features = [],
      seen = {};
    addFeatures(features, seen, game && game.features);
    addFeatures(features, seen, selectedFeatures);
    return features
  }

  function addFeatures(features, seen, source) {
    source || (source = []);
    for (var i = 0; i < source.length; i++) {
      var feature = source[i],
        key = feature && feature.id ? feature.id : "feature-" + i;
      feature && !seen[key] && (seen[key] = !0, features.push(feature))
    }
  }

  function getFeatureRequirementWeights(feature) {
    return feature && feature.category && FEATURE_REQUIREMENT_WEIGHTS[feature.category] ? FEATURE_REQUIREMENT_WEIGHTS[feature.category] : DEFAULT_WORK_ITEM_WEIGHTS
  }

  function getFeatureRequirementValue(feature) {
    if (!feature) return 0;
    var value = 0;
    void 0 !== feature.v && null !== feature.v ? value = parseFloat(feature.v) : void 0 !== feature.techLevel && null !== feature.techLevel && (value = parseFloat(feature.techLevel));
    isNaN(value) && (value = 0);
    return value
  }

  function getResearchDefinition(research) {
    if (!research) return null;
    if (research.category || research.v || research.techLevel) return research;
    if ("undefined" != typeof Research && Research.getAllItems) {
      var allItems = Research.getAllItems();
      for (var i = 0; i < allItems.length; i++)
        if (allItems[i].id === research.id) return allItems[i];
      return research
    }
    return research
  }

  function getWorkItemWeights(workItem) {
    if (!workItem) return DEFAULT_WORK_ITEM_WEIGHTS;
    var id = workItem.id || workItem.category,
      weights = WORK_ITEM_CATEGORY_WEIGHTS[id];
    weights || workItem.category && (weights = WORK_ITEM_CATEGORY_WEIGHTS[workItem.category]);
    return weights || DEFAULT_WORK_ITEM_WEIGHTS
  }

  function copyCategoryValues(source) {
    var result = {};
    for (var i = 0; i < PART_CATEGORIES.length; i++) {
      var category = PART_CATEGORIES[i],
        value = source && void 0 !== source[category] ? source[category] : 0;
      result[category] = value
    }
    return result
  }

  function emptyCategoryValues() {
    return copyCategoryValues(null)
  }

  function collectTimelineEvents(groups, items, now, type) {
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (!item.important) continue;
      var targetDate = "warning" === type ? item.discontinue : item.release;
      if (!targetDate) continue;
      var eventWeek = dateToWeek(targetDate);
      "warning" === type && (eventWeek -= TIMELINE_WARNING_WEEKS);
      if (now !== eventWeek) continue;
      var id = "workstation-" + type + "-" + eventWeek,
        group = groups[id];
      group || (group = groups[id] = { id: id, type: type, week: eventWeek, items: [] });
      group.items.push(item)
    }
  }

  function normalizeWorkstationCollection(raw) {
    var workstations = {};
    raw || (raw = {});
    if ("[object Array]" === Object.prototype.toString.call(raw))
      for (var i = 0; i < raw.length; i++) {
        var item = normalizeWorkstation(raw[i]);
        item && (workstations[item.slot] = item)
      } else
        for (var slot in raw)
          if (raw.hasOwnProperty(slot)) {
            var workstation = normalizeWorkstation(raw[slot], slot);
            workstation && (workstations[workstation.slot] = workstation)
          }
    return workstations
  }

  function normalizeWorkstation(raw, fallbackSlot) {
    if (!raw) return null;
    var slot = void 0 !== raw.slot ? raw.slot : fallbackSlot;
    slot = parseInt(slot, 10);
    isNaN(slot) && (slot = 0);
    var preset = WorkstationService.getPreset(raw.presetId),
      parts = raw.parts || {},
      normalized = WorkstationService.createWorkstationFromPreset(slot, preset.id, !0 === raw.occupied);
    for (var i = 0; i < PART_CATEGORIES.length; i++) {
      var category = PART_CATEGORIES[i],
        part = WorkstationService.getPart(parts[category], category);
      normalized.parts[category] = part.id
    }
    normalized.state = raw.state || (!0 === normalized.occupied ? "occupied" : "vacant");
    if ("occupied" === normalized.state) normalized.occupied = !0;
    if ("vacant" === normalized.state) normalized.occupied = !1;
    return normalized
  }

  function ensureWorkstation(workstations, slot, occupied) {
    slot = parseInt(slot, 10);
    isNaN(slot) && (slot = 0);
    var workstation = workstations[slot];
    workstation || (workstation = WorkstationService.createDefaultWorkstation(slot, occupied), workstations[slot] = workstation);
    !0 === occupied && (workstation.occupied = !0, workstation.state = "occupied");
    return workstation
  }

  function syncOccupancy(workstations, staff) {
    var occupiedSlots = {};
    staff || (staff = []);
    for (var i = 0; i < staff.length; i++) {
      var slot = staff[i] && void 0 !== staff[i].slot ? parseInt(staff[i].slot, 10) : 0;
      isNaN(slot) && (slot = 0);
      occupiedSlots[slot] = !0
    }
    for (var key in workstations)
      if (workstations.hasOwnProperty(key)) {
        var workstation = workstations[key],
          occupied = !0 === occupiedSlots[workstation.slot];
        workstation.occupied = occupied;
        workstation.state = occupied ? "occupied" : "vacant"
      }
    workstations[0] && (workstations[0].occupied = !0, workstations[0].state = "occupied")
  }

  function serializeWorkstation(workstation) {
    return {
      slot: workstation.slot,
      presetId: workstation.presetId,
      parts: {
        cpu: workstation.parts.cpu,
        ram: workstation.parts.ram,
        gpu: workstation.parts.gpu,
        storage: workstation.parts.storage
      },
      occupied: workstation.occupied,
      state: workstation.state
    }
  }

  function getMaintenanceValue(item) {
    var value = item ? parseFloat(item.maintenance) : 0;
    return isNaN(value) || 0 > value ? 0 : value
  }

  function resolveAvailableBaselinePreset(company, targetPreset) {
    if (!targetPreset) return WorkstationService.getDefaultPreset();
    if (WorkstationService.isPresetActive(company, targetPreset)) return targetPreset;
    var best = null;
    for (var i = 0; i < PRESETS.length; i++) {
      var preset = PRESETS[i];
      if (WorkstationService.isPresetActive(company, preset) && preset.tier <= targetPreset.tier && (!best || preset.tier > best.tier)) best = preset
    }
    return best || WorkstationService.getDefaultPreset()
  }

  function getCompanyWeek(company) {
    if (!company) return null;
    if ("number" === typeof company.currentWeek) return Math.floor(company.currentWeek);
    if (company.getCurrentDate) return dateToWeek(company.getCurrentDate());
    return null
  }

  function normalizeOfficeLevel(level) {
    level = parseInt(level, 10);
    isNaN(level) && (level = 1);
    1 > level && (level = 1);
    4 < level && (level = 4);
    return level
  }

  function date(year, month, week) {
    return { year: year, month: month, week: week }
  }

  function dateToWeek(value) {
    return 48 * (value.year - 1) + 4 * (value.month - 1) + (value.week - 1)
  }
})();
