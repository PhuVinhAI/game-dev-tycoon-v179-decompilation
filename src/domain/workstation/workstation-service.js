/**
 * WorkstationService — nền dữ liệu Workstation theo slot trong Company.
 *
 * Workstation là hạ tầng của công ty, không phải tài sản của Character.
 * Slot 0 luôn là máy của player; slot nhân viên dùng 1..6.
 */

import { GameManager } from "../../core/game-manager.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let WorkstationService = {};
(function () {
  const DEFAULT_CHASSIS_ID = "basic-office-chassis",
    DEFAULT_PRESET_ID = "starter-office-pc",
    DEFAULT_PARTS = {
      cpu: "cpu-basic-1",
      ram: "ram-basic-1",
      gpu: "gpu-basic-1",
      storage: "storage-basic-1",
    },
    PART_CATEGORIES = ["cpu", "ram", "gpu", "storage"],
    CATEGORY_LABELS = {
      cpu: "CPU",
      ram: "RAM",
      gpu: "GPU",
      storage: "Storage",
    },
    CATEGORY_ICONS = {
      cpu: "./tag-ui/Img/SVG/tag-workstation-cpu.svg",
      ram: "./tag-ui/Img/SVG/tag-workstation-memory.svg",
      gpu: "./tag-ui/Img/SVG/tag-workstation-gpu.svg",
      storage: "./tag-ui/Img/SVG/tag-workstation-storage.svg",
      workstation: "./images/workstation/icon_workstation.svg",
      upgrade: "./images/workstation/icon_upgrade.svg",
      warning: "./images/workstation/icon_warning.svg",
      sell: "./images/workstation/icon_sell.svg",
      confirm: "./images/workstation/icon_confirm.svg",
      cancel: "./images/workstation/icon_cancel.svg",
    },
    PLAYER_BASELINE_CHASSIS_IDS = {
      1: DEFAULT_CHASSIS_ID,
      2: "balanced-office-chassis",
      3: "pro-office-chassis",
      4: "accelerated-3d-chassis",
    },
    RESALE_FACTOR = 0.5,
    VACANT_MAINTENANCE_FACTOR = 0.5,
    TIMELINE_WARNING_WEEKS = 8,
    PART_MAINTENANCE_FACTOR = 0.75,
    MAX_PART_TIER = 18,
    FAR_FUTURE_DATE = date(40, 1, 1),
    CATALOG_START_DATE = date(1, 1, 1),
    PROJECT_SIZE_REQUIREMENTS = {
      small: { cpu: 1, ram: 1, gpu: 1, storage: 1 },
      medium: { cpu: 3, ram: 3, gpu: 2, storage: 2 },
      large: { cpu: 6, ram: 6, gpu: 5, storage: 5 },
      aaa: { cpu: 9, ram: 9, gpu: 8, storage: 8 },
    },
    CONTRACT_SIZE_REQUIREMENTS = {
      small: { cpu: 1, ram: 1, gpu: 1, storage: 1 },
      medium: { cpu: 2, ram: 2, gpu: 1, storage: 1 },
      large: { cpu: 4, ram: 3, gpu: 2, storage: 2 },
      enterprise: { cpu: 7, ram: 6, gpu: 5, storage: 4 },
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
      DRM: { cpu: 0.08, ram: 0.04, gpu: 0.01, storage: 0.04 },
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
      Sound: { cpu: 0.15, ram: 0.25, gpu: 0.15, storage: 0.45 },
    },
    ENGINE_WORK_ITEM_WEIGHTS = { cpu: 0.45, ram: 0.25, gpu: 0.2, storage: 0.1 },
    RESEARCH_WORK_ITEM_WEIGHTS = { cpu: 0.3, ram: 0.3, gpu: 0.1, storage: 0.3 },
    CONTRACT_WORK_ITEM_WEIGHTS = { cpu: 0.3, ram: 0.25, gpu: 0.2, storage: 0.25 },
    DEFAULT_WORK_ITEM_WEIGHTS = { cpu: 0.25, ram: 0.25, gpu: 0.25, storage: 0.25 },
    PROJECT_FACTOR_MIN = 0,
    PROJECT_FACTOR_MAX = 1,
    PROJECT_BUG_QUALITY_MIN = 0.1,
    DEFAULT_PROJECT_MODIFIERS = {
      speedFactor: 1,
      outputFactor: 1,
      researchFactor: 1,
      bugChanceMultiplier: 1,
      bugQualityPenalty: 0,
    };

  // Tier/cost/maintenance dưới đây là stat gameplay để cân bằng tiến trình studio,
  // không phải benchmark phần cứng thật tuyệt đối.
  const PARTS = [
      {
        id: "cpu-basic-1",
        category: "cpu",
        name: "Basic CPU",
        tier: 1,
        cost: 0,
        maintenance: 0,
        release: CATALOG_START_DATE,
        discontinue: date(2, 1, 1),
      },
      {
        id: "cpu-286-12",
        category: "cpu",
        name: "Intel 80286 12 MHz",
        tier: 2,
        cost: 35e3,
        maintenance: 1e3,
        release: date(2, 1, 1),
        discontinue: date(5, 1, 1),
        important: true,
      },
      {
        id: "cpu-am386dx-40",
        category: "cpu",
        vendor: "AMD",
        name: "AMD Am386DX-40",
        tier: 2,
        cost: 38e3,
        maintenance: 12e2,
        release: date(2, 1, 1),
        discontinue: date(5, 1, 1),
      },
      {
        id: "cpu-486dx-66",
        category: "cpu",
        name: "Intel 486DX-66",
        tier: 3,
        cost: 6e4,
        maintenance: 2e3,
        release: date(5, 1, 1),
        discontinue: date(8, 1, 1),
        important: true,
      },
      {
        id: "cpu-pentium-100",
        category: "cpu",
        name: "Intel Pentium 100",
        tier: 4,
        cost: 11e4,
        maintenance: 3e3,
        release: date(8, 1, 1),
        discontinue: date(11, 1, 1),
        important: true,
      },
      {
        id: "cpu-cyrix-6x86-p166",
        category: "cpu",
        vendor: "Cyrix",
        name: "Cyrix 6x86 P166+",
        tier: 4,
        cost: 95e3,
        maintenance: 28e2,
        release: date(8, 1, 1),
        discontinue: date(11, 1, 1),
      },
      {
        id: "cpu-pentium-ii-300",
        category: "cpu",
        name: "Intel Pentium II 300",
        tier: 5,
        cost: 2e5,
        maintenance: 5e3,
        release: date(10, 1, 1),
        discontinue: date(14, 1, 1),
        important: true,
      },
      {
        id: "cpu-k6-2-400",
        category: "cpu",
        vendor: "AMD",
        name: "AMD K6-2 400",
        tier: 5,
        cost: 18e4,
        maintenance: 45e2,
        release: date(10, 1, 1),
        discontinue: date(14, 1, 1),
      },
      {
        id: "cpu-athlon-1ghz",
        category: "cpu",
        name: "AMD Athlon 1 GHz",
        tier: 6,
        cost: 32e4,
        maintenance: 7e3,
        release: date(11, 1, 1),
        discontinue: date(16, 1, 1),
        important: true,
      },
      {
        id: "cpu-pentium-iii-600",
        category: "cpu",
        vendor: "Intel",
        name: "Intel Pentium III 600",
        tier: 6,
        cost: 29e4,
        maintenance: 65e2,
        release: date(11, 1, 1),
        discontinue: date(16, 1, 1),
      },
      {
        id: "cpu-pentium-4-24",
        category: "cpu",
        name: "Intel Pentium 4 2.4 GHz",
        tier: 7,
        cost: 48e4,
        maintenance: 9e3,
        release: date(12, 1, 1),
        discontinue: date(17, 1, 1),
        important: true,
      },
      {
        id: "cpu-athlon-xp-1800",
        category: "cpu",
        vendor: "AMD",
        name: "AMD Athlon XP 1800+",
        tier: 7,
        cost: 43e4,
        maintenance: 85e2,
        release: date(12, 1, 1),
        discontinue: date(17, 1, 1),
      },
      {
        id: "cpu-athlon-64-x2",
        category: "cpu",
        name: "AMD Athlon 64 X2",
        tier: 8,
        cost: 72e4,
        maintenance: 12e3,
        release: date(16, 1, 1),
        discontinue: date(19, 1, 1),
        important: true,
      },
      {
        id: "cpu-core-2-duo-e6600",
        category: "cpu",
        name: "Intel Core 2 Duo E6600",
        tier: 9,
        cost: 105e4,
        maintenance: 16e3,
        release: date(17, 1, 1),
        discontinue: date(20, 1, 1),
        important: true,
      },
      {
        id: "cpu-core-2-quad-q6600",
        category: "cpu",
        vendor: "Intel",
        name: "Intel Core 2 Quad Q6600",
        tier: 9,
        cost: 12e5,
        maintenance: 18e3,
        release: date(18, 1, 1),
        discontinue: date(21, 1, 1),
      },
      {
        id: "cpu-core-i7-920",
        category: "cpu",
        name: "Intel Core i7-920",
        tier: 10,
        cost: 15e5,
        maintenance: 22e3,
        release: date(19, 1, 1),
        discontinue: date(23, 1, 1),
        important: true,
      },
      {
        id: "cpu-core-i5-2500k",
        category: "cpu",
        vendor: "Intel",
        name: "Intel Core i5-2500K",
        tier: 10,
        cost: 24e5,
        maintenance: 29e3,
        release: date(20, 1, 1),
        discontinue: date(24, 1, 1),
      },
      {
        id: "cpu-ryzen-5-1600",
        category: "cpu",
        name: "AMD Ryzen 5 1600",
        tier: 11,
        cost: 22e5,
        maintenance: 28e3,
        release: date(25, 1, 1),
        discontinue: date(27, 1, 1),
        important: true,
      },
      {
        id: "cpu-core-i7-9700k",
        category: "cpu",
        name: "Intel Core i7-9700K",
        tier: 12,
        cost: 32e5,
        maintenance: 36e3,
        release: date(26, 1, 1),
        discontinue: date(29, 1, 1),
        important: true,
      },
      {
        id: "cpu-ryzen-7-3700x",
        category: "cpu",
        vendor: "AMD",
        name: "AMD Ryzen 7 3700X",
        tier: 12,
        cost: 34e5,
        maintenance: 38e3,
        release: date(26, 1, 1),
        discontinue: date(29, 1, 1),
      },
      {
        id: "cpu-ryzen-9-5900x",
        category: "cpu",
        name: "AMD Ryzen 9 5900X",
        tier: 13,
        cost: 45e5,
        maintenance: 48e3,
        release: date(27, 1, 1),
        discontinue: date(30, 1, 1),
        important: true,
      },
      {
        id: "cpu-core-i9-12900k",
        category: "cpu",
        name: "Intel Core i9-12900K",
        tier: 14,
        cost: 58e5,
        maintenance: 58e3,
        release: date(28, 1, 1),
        discontinue: date(31, 1, 1),
        important: true,
      },
      {
        id: "cpu-ryzen-9-7950x",
        category: "cpu",
        name: "AMD Ryzen 9 7950X",
        tier: 15,
        cost: 72e5,
        maintenance: 7e4,
        release: date(29, 1, 1),
        discontinue: date(32, 1, 1),
        important: true,
      },
      {
        id: "cpu-core-i9-14900k",
        category: "cpu",
        name: "Intel Core i9-14900K",
        tier: 16,
        cost: 86e5,
        maintenance: 82e3,
        release: date(30, 1, 1),
        discontinue: date(33, 1, 1),
        important: true,
      },
      {
        id: "cpu-ryzen-9-7950x3d",
        category: "cpu",
        vendor: "AMD",
        name: "AMD Ryzen 9 7950X3D",
        tier: 16,
        cost: 92e5,
        maintenance: 86e3,
        release: date(30, 1, 1),
        discontinue: date(33, 1, 1),
      },
      {
        id: "cpu-ryzen-9-9950x",
        category: "cpu",
        name: "AMD Ryzen 9 9950X",
        tier: 17,
        cost: 102e5,
        maintenance: 98e3,
        release: date(31, 1, 1),
        discontinue: date(34, 1, 1),
        important: true,
      },
      {
        id: "cpu-core-ultra-9-285k",
        category: "cpu",
        vendor: "Intel",
        name: "Intel Core Ultra 9 285K",
        tier: 17,
        cost: 108e5,
        maintenance: 102e3,
        release: date(31, 1, 1),
        discontinue: date(34, 1, 1),
      },
      {
        id: "cpu-ryzen-9-9950x3d2",
        category: "cpu",
        name: "AMD Ryzen 9 9950X3D2",
        tier: 18,
        cost: 125e5,
        maintenance: 115e3,
        release: date(33, 1, 1),
        discontinue: FAR_FUTURE_DATE,
        important: true,
      },

      {
        id: "ram-basic-1",
        category: "ram",
        name: "Basic RAM",
        tier: 1,
        cost: 0,
        maintenance: 0,
        release: CATALOG_START_DATE,
        discontinue: date(2, 1, 1),
      },
      {
        id: "ram-2mb-simm",
        category: "ram",
        name: "2 MB SIMM RAM",
        tier: 2,
        cost: 25e3,
        maintenance: 700,
        release: date(2, 1, 1),
        discontinue: date(5, 1, 1),
        important: true,
      },
      {
        id: "ram-8mb-fastpage",
        category: "ram",
        name: "8 MB Fast Page RAM",
        tier: 3,
        cost: 4e4,
        maintenance: 1e3,
        release: date(5, 1, 1),
        discontinue: date(8, 1, 1),
        important: true,
      },
      {
        id: "ram-16mb-kingston-edo",
        category: "ram",
        vendor: "Kingston",
        name: "16 MB Kingston EDO RAM",
        tier: 3,
        cost: 45e3,
        maintenance: 12e2,
        release: date(5, 1, 1),
        discontinue: date(8, 1, 1),
      },
      {
        id: "ram-32mb-edo",
        category: "ram",
        name: "32 MB EDO RAM",
        tier: 4,
        cost: 9e4,
        maintenance: 2e3,
        release: date(8, 1, 1),
        discontinue: date(11, 1, 1),
        important: true,
      },
      {
        id: "ram-64mb-crucial-edo",
        category: "ram",
        vendor: "Crucial",
        name: "64 MB Crucial EDO RAM",
        tier: 4,
        cost: 1e5,
        maintenance: 22e2,
        release: date(8, 1, 1),
        discontinue: date(11, 1, 1),
      },
      {
        id: "ram-128mb-sdram",
        category: "ram",
        name: "128 MB SDRAM",
        tier: 5,
        cost: 16e4,
        maintenance: 4e3,
        release: date(10, 1, 1),
        discontinue: date(14, 1, 1),
        important: true,
      },
      {
        id: "ram-256mb-corsair-sdram",
        category: "ram",
        vendor: "Corsair",
        name: "256 MB Corsair SDRAM",
        tier: 5,
        cost: 18e4,
        maintenance: 42e2,
        release: date(10, 1, 1),
        discontinue: date(14, 1, 1),
      },
      {
        id: "ram-256mb-pc100",
        category: "ram",
        name: "256 MB PC100 SDRAM",
        tier: 6,
        cost: 24e4,
        maintenance: 5e3,
        release: date(11, 1, 1),
        discontinue: date(16, 1, 1),
        important: true,
      },
      {
        id: "ram-512mb-kingston-pc133",
        category: "ram",
        vendor: "Kingston",
        name: "512 MB Kingston PC133",
        tier: 6,
        cost: 27e4,
        maintenance: 55e2,
        release: date(11, 1, 1),
        discontinue: date(16, 1, 1),
      },
      {
        id: "ram-512mb-ddr266",
        category: "ram",
        name: "512 MB DDR-266",
        tier: 7,
        cost: 36e4,
        maintenance: 7e3,
        release: date(12, 1, 1),
        discontinue: date(17, 1, 1),
        important: true,
      },
      {
        id: "ram-1gb-corsair-ddr400",
        category: "ram",
        vendor: "Corsair",
        name: "1 GB Corsair DDR-400",
        tier: 7,
        cost: 4e5,
        maintenance: 75e2,
        release: date(12, 1, 1),
        discontinue: date(17, 1, 1),
      },
      {
        id: "ram-1gb-ddr2-533",
        category: "ram",
        name: "1 GB DDR2-533",
        tier: 8,
        cost: 54e4,
        maintenance: 9e3,
        release: date(16, 1, 1),
        discontinue: date(19, 1, 1),
        important: true,
      },
      {
        id: "ram-2gb-ddr2-800",
        category: "ram",
        name: "2 GB DDR2-800",
        tier: 9,
        cost: 78e4,
        maintenance: 12e3,
        release: date(18, 1, 1),
        discontinue: date(21, 1, 1),
        important: true,
      },
      {
        id: "ram-4gb-corsair-ddr2-1066",
        category: "ram",
        vendor: "Corsair",
        name: "4 GB Corsair DDR2-1066",
        tier: 9,
        cost: 86e4,
        maintenance: 13e3,
        release: date(18, 1, 1),
        discontinue: date(21, 1, 1),
      },
      {
        id: "ram-4gb-ddr3-1333",
        category: "ram",
        name: "4 GB DDR3-1333",
        tier: 10,
        cost: 112e4,
        maintenance: 16e3,
        release: date(19, 1, 1),
        discontinue: date(24, 1, 1),
        important: true,
      },
      {
        id: "ram-8gb-ddr3-1600",
        category: "ram",
        name: "8 GB DDR3-1600",
        tier: 11,
        cost: 16e5,
        maintenance: 21e3,
        release: date(23, 1, 1),
        discontinue: date(27, 1, 1),
        important: true,
      },
      {
        id: "ram-16gb-crucial-ddr3-1866",
        category: "ram",
        vendor: "Crucial",
        name: "16 GB Crucial DDR3-1866",
        tier: 11,
        cost: 18e5,
        maintenance: 23e3,
        release: date(23, 1, 1),
        discontinue: date(27, 1, 1),
      },
      {
        id: "ram-16gb-ddr4-2666",
        category: "ram",
        name: "16 GB DDR4-2666",
        tier: 12,
        cost: 23e5,
        maintenance: 28e3,
        release: date(25, 1, 1),
        discontinue: date(29, 1, 1),
        important: true,
      },
      {
        id: "ram-32gb-ddr4-3600",
        category: "ram",
        name: "32 GB DDR4-3600",
        tier: 13,
        cost: 34e5,
        maintenance: 38e3,
        release: date(27, 1, 1),
        discontinue: date(30, 1, 1),
        important: true,
      },
      {
        id: "ram-32gb-corsair-ddr4-3200",
        category: "ram",
        vendor: "Corsair",
        name: "32 GB Corsair DDR4-3200",
        tier: 13,
        cost: 25e5,
        maintenance: 31e3,
        release: date(26, 1, 1),
        discontinue: date(30, 1, 1),
      },
      {
        id: "ram-32gb-ddr5-5200",
        category: "ram",
        name: "32 GB DDR5-5200",
        tier: 14,
        cost: 44e5,
        maintenance: 46e3,
        release: date(28, 1, 1),
        discontinue: date(31, 1, 1),
        important: true,
      },
      {
        id: "ram-64gb-ddr5-6000",
        category: "ram",
        name: "64 GB DDR5-6000",
        tier: 15,
        cost: 58e5,
        maintenance: 58e3,
        release: date(29, 1, 1),
        discontinue: date(33, 1, 1),
        important: true,
      },
      {
        id: "ram-64gb-corsair-ddr5-5600",
        category: "ram",
        vendor: "Corsair",
        name: "64 GB Corsair DDR5-5600",
        tier: 15,
        cost: 62e5,
        maintenance: 62e3,
        release: date(29, 1, 1),
        discontinue: date(33, 1, 1),
      },
      {
        id: "ram-96gb-ddr5-6400",
        category: "ram",
        name: "96 GB DDR5-6400",
        tier: 16,
        cost: 74e5,
        maintenance: 72e3,
        release: date(30, 1, 1),
        discontinue: date(34, 1, 1),
        important: true,
      },
      {
        id: "ram-128gb-ddr5-7200",
        category: "ram",
        name: "128 GB DDR5-7200",
        tier: 17,
        cost: 92e5,
        maintenance: 9e4,
        release: date(31, 1, 1),
        discontinue: date(35, 1, 1),
        important: true,
      },
      {
        id: "ram-128gb-gskill-ddr5-6800",
        category: "ram",
        vendor: "G.Skill",
        name: "128 GB G.Skill DDR5-6800",
        tier: 17,
        cost: 96e5,
        maintenance: 94e3,
        release: date(31, 1, 1),
        discontinue: date(35, 1, 1),
      },
      {
        id: "ram-192gb-ddr5-8000",
        category: "ram",
        name: "192 GB DDR5-8000",
        tier: 18,
        cost: 115e5,
        maintenance: 108e3,
        release: date(33, 1, 1),
        discontinue: FAR_FUTURE_DATE,
        important: true,
      },

      {
        id: "gpu-basic-1",
        category: "gpu",
        name: "Basic GPU",
        tier: 1,
        cost: 0,
        maintenance: 0,
        release: CATALOG_START_DATE,
        discontinue: date(2, 1, 1),
      },
      {
        id: "gpu-vga-256kb",
        category: "gpu",
        name: "VGA 256 KB",
        tier: 2,
        cost: 3e4,
        maintenance: 700,
        release: date(2, 1, 1),
        discontinue: date(5, 1, 1),
        important: true,
      },
      {
        id: "gpu-svga-1mb",
        category: "gpu",
        name: "SVGA 1 MB",
        tier: 3,
        cost: 5e4,
        maintenance: 1e3,
        release: date(5, 1, 1),
        discontinue: date(8, 1, 1),
        important: true,
      },
      {
        id: "gpu-ati-mach64",
        category: "gpu",
        vendor: "AMD/ATI",
        name: "ATI Mach64",
        tier: 3,
        cost: 48e3,
        maintenance: 12e2,
        release: date(5, 1, 1),
        discontinue: date(8, 1, 1),
      },
      {
        id: "gpu-voodoo-1",
        category: "gpu",
        name: "3dfx Voodoo Graphics",
        tier: 4,
        cost: 12e4,
        maintenance: 3e3,
        release: date(8, 1, 1),
        discontinue: date(11, 1, 1),
        important: true,
      },
      {
        id: "gpu-s3-virge",
        category: "gpu",
        vendor: "S3",
        name: "S3 ViRGE",
        tier: 4,
        cost: 11e4,
        maintenance: 28e2,
        release: date(8, 1, 1),
        discontinue: date(11, 1, 1),
      },
      {
        id: "gpu-geforce-256",
        category: "gpu",
        name: "GeForce 256",
        tier: 5,
        cost: 22e4,
        maintenance: 5e3,
        release: date(10, 1, 1),
        discontinue: date(14, 1, 1),
        important: true,
      },
      {
        id: "gpu-riva-tnt2",
        category: "gpu",
        vendor: "NVIDIA",
        name: "RIVA TNT2",
        tier: 5,
        cost: 2e5,
        maintenance: 45e2,
        release: date(10, 1, 1),
        discontinue: date(14, 1, 1),
      },
      {
        id: "gpu-radeon-9700-pro",
        category: "gpu",
        name: "ATI Radeon 9700 Pro",
        tier: 6,
        cost: 34e4,
        maintenance: 7e3,
        release: date(12, 1, 1),
        discontinue: date(17, 1, 1),
        important: true,
      },
      {
        id: "gpu-radeon-7500",
        category: "gpu",
        vendor: "AMD/ATI",
        name: "ATI Radeon 7500",
        tier: 6,
        cost: 31e4,
        maintenance: 65e2,
        release: date(11, 1, 1),
        discontinue: date(16, 1, 1),
      },
      {
        id: "gpu-geforce-6800-ultra",
        category: "gpu",
        name: "GeForce 6800 Ultra",
        tier: 7,
        cost: 52e4,
        maintenance: 1e4,
        release: date(16, 1, 1),
        discontinue: date(19, 1, 1),
        important: true,
      },
      {
        id: "gpu-geforce-fx-5900",
        category: "gpu",
        vendor: "NVIDIA",
        name: "GeForce FX 5900",
        tier: 7,
        cost: 49e4,
        maintenance: 95e2,
        release: date(13, 1, 1),
        discontinue: date(17, 1, 1),
      },
      {
        id: "gpu-geforce-8800-gtx",
        category: "gpu",
        name: "GeForce 8800 GTX",
        tier: 8,
        cost: 78e4,
        maintenance: 14e3,
        release: date(17, 1, 1),
        discontinue: date(20, 1, 1),
        important: true,
      },
      {
        id: "gpu-radeon-x1900-xt",
        category: "gpu",
        vendor: "AMD/ATI",
        name: "Radeon X1900 XT",
        tier: 8,
        cost: 82e4,
        maintenance: 15e3,
        release: date(17, 1, 1),
        discontinue: date(20, 1, 1),
      },
      {
        id: "gpu-radeon-hd-5870",
        category: "gpu",
        name: "Radeon HD 5870",
        tier: 9,
        cost: 115e4,
        maintenance: 19e3,
        release: date(19, 1, 1),
        discontinue: date(23, 1, 1),
        important: true,
      },
      {
        id: "gpu-geforce-gtx-280",
        category: "gpu",
        vendor: "NVIDIA",
        name: "GeForce GTX 280",
        tier: 9,
        cost: 12e5,
        maintenance: 2e4,
        release: date(19, 1, 1),
        discontinue: date(23, 1, 1),
      },
      {
        id: "gpu-geforce-gtx-680",
        category: "gpu",
        name: "GeForce GTX 680",
        tier: 10,
        cost: 17e5,
        maintenance: 25e3,
        release: date(22, 1, 1),
        discontinue: date(25, 1, 1),
        important: true,
      },
      {
        id: "gpu-geforce-gtx-1080",
        category: "gpu",
        name: "GeForce GTX 1080",
        tier: 11,
        cost: 25e5,
        maintenance: 33e3,
        release: date(25, 1, 1),
        discontinue: date(27, 1, 1),
        important: true,
      },
      {
        id: "gpu-radeon-rx-580",
        category: "gpu",
        vendor: "AMD/ATI",
        name: "Radeon RX 580",
        tier: 11,
        cost: 23e5,
        maintenance: 31e3,
        release: date(25, 1, 1),
        discontinue: date(27, 1, 1),
      },
      {
        id: "gpu-radeon-rx-6800-xt",
        category: "gpu",
        name: "Radeon RX 6800 XT",
        tier: 12,
        cost: 37e5,
        maintenance: 44e3,
        release: date(27, 1, 1),
        discontinue: date(30, 1, 1),
        important: true,
      },
      {
        id: "gpu-geforce-rtx-3080",
        category: "gpu",
        name: "GeForce RTX 3080",
        tier: 13,
        cost: 52e5,
        maintenance: 58e3,
        release: date(27, 1, 1),
        discontinue: date(30, 1, 1),
        important: true,
      },
      {
        id: "gpu-geforce-rtx-3090",
        category: "gpu",
        vendor: "NVIDIA",
        name: "GeForce RTX 3090",
        tier: 13,
        cost: 68e5,
        maintenance: 68e3,
        release: date(27, 1, 1),
        discontinue: date(30, 1, 1),
      },
      {
        id: "gpu-geforce-rtx-4090",
        category: "gpu",
        name: "GeForce RTX 4090",
        tier: 15,
        cost: 92e5,
        maintenance: 86e3,
        release: date(29, 1, 1),
        discontinue: date(33, 1, 1),
        important: true,
      },
      {
        id: "gpu-radeon-rx-7900-xtx",
        category: "gpu",
        name: "Radeon RX 7900 XTX",
        tier: 15,
        cost: 84e5,
        maintenance: 78e3,
        release: date(29, 1, 1),
        discontinue: date(33, 1, 1),
        important: true,
      },
      {
        id: "gpu-radeon-rx-9070-xt",
        category: "gpu",
        name: "Radeon RX 9070 XT",
        tier: 17,
        cost: 112e5,
        maintenance: 105e3,
        release: date(32, 1, 1),
        discontinue: FAR_FUTURE_DATE,
        important: true,
      },
      {
        id: "gpu-geforce-rtx-5090",
        category: "gpu",
        name: "GeForce RTX 5090",
        tier: 18,
        cost: 145e5,
        maintenance: 125e3,
        release: date(32, 1, 1),
        discontinue: FAR_FUTURE_DATE,
        important: true,
      },

      {
        id: "storage-basic-1",
        category: "storage",
        name: "Basic Storage",
        tier: 1,
        cost: 0,
        maintenance: 0,
        release: CATALOG_START_DATE,
        discontinue: date(2, 1, 1),
      },
      {
        id: "storage-80mb-hdd",
        category: "storage",
        name: "80 MB HDD",
        tier: 2,
        cost: 22e3,
        maintenance: 700,
        release: date(2, 1, 1),
        discontinue: date(5, 1, 1),
        important: true,
      },
      {
        id: "storage-540mb-hdd",
        category: "storage",
        name: "540 MB HDD",
        tier: 3,
        cost: 35e3,
        maintenance: 1e3,
        release: date(5, 1, 1),
        discontinue: date(8, 1, 1),
        important: true,
      },
      {
        id: "storage-wd-caviar-420mb",
        category: "storage",
        vendor: "Western Digital",
        name: "Western Digital Caviar 420 MB",
        tier: 3,
        cost: 32e3,
        maintenance: 12e2,
        release: date(5, 1, 1),
        discontinue: date(8, 1, 1),
      },
      {
        id: "storage-2gb-hdd",
        category: "storage",
        name: "2 GB HDD",
        tier: 4,
        cost: 8e4,
        maintenance: 2e3,
        release: date(8, 1, 1),
        discontinue: date(11, 1, 1),
        important: true,
      },
      {
        id: "storage-seagate-barracuda-2gb",
        category: "storage",
        vendor: "Seagate",
        name: "Seagate Barracuda 2 GB",
        tier: 4,
        cost: 75e3,
        maintenance: 22e2,
        release: date(8, 1, 1),
        discontinue: date(11, 1, 1),
      },
      {
        id: "storage-20gb-ide",
        category: "storage",
        name: "20 GB IDE HDD",
        tier: 5,
        cost: 15e4,
        maintenance: 3e3,
        release: date(10, 1, 1),
        discontinue: date(14, 1, 1),
        important: true,
      },
      {
        id: "storage-ibm-deskstar-16gp",
        category: "storage",
        vendor: "IBM",
        name: "IBM Deskstar 16GP",
        tier: 5,
        cost: 14e4,
        maintenance: 35e2,
        release: date(10, 1, 1),
        discontinue: date(14, 1, 1),
      },
      {
        id: "storage-80gb-ide",
        category: "storage",
        name: "80 GB IDE HDD",
        tier: 6,
        cost: 23e4,
        maintenance: 5e3,
        release: date(12, 1, 1),
        discontinue: date(17, 1, 1),
        important: true,
      },
      {
        id: "storage-wd-caviar-120gb",
        category: "storage",
        vendor: "Western Digital",
        name: "Western Digital Caviar 120 GB",
        tier: 6,
        cost: 21e4,
        maintenance: 55e2,
        release: date(12, 1, 1),
        discontinue: date(17, 1, 1),
      },
      {
        id: "storage-250gb-sata",
        category: "storage",
        name: "250 GB SATA HDD",
        tier: 7,
        cost: 35e4,
        maintenance: 7e3,
        release: date(16, 1, 1),
        discontinue: date(19, 1, 1),
        important: true,
      },
      {
        id: "storage-wd-raptor-74gb",
        category: "storage",
        vendor: "Western Digital",
        name: "Western Digital Raptor 74 GB",
        tier: 7,
        cost: 38e4,
        maintenance: 8e3,
        release: date(16, 1, 1),
        discontinue: date(19, 1, 1),
      },
      {
        id: "storage-500gb-sata",
        category: "storage",
        name: "500 GB SATA HDD",
        tier: 8,
        cost: 52e4,
        maintenance: 9e3,
        release: date(18, 1, 1),
        discontinue: date(21, 1, 1),
        important: true,
      },
      {
        id: "storage-samsung-spinpoint-500gb",
        category: "storage",
        vendor: "Samsung",
        name: "Samsung Spinpoint 500 GB",
        tier: 8,
        cost: 5e5,
        maintenance: 85e2,
        release: date(18, 1, 1),
        discontinue: date(21, 1, 1),
      },
      {
        id: "storage-120gb-ssd",
        category: "storage",
        name: "120 GB SATA SSD",
        tier: 9,
        cost: 8e5,
        maintenance: 12e3,
        release: date(19, 1, 1),
        discontinue: date(23, 1, 1),
        important: true,
      },
      {
        id: "storage-intel-x25m-80gb",
        category: "storage",
        vendor: "Intel",
        name: "Intel X25-M 80 GB SSD",
        tier: 9,
        cost: 86e4,
        maintenance: 13e3,
        release: date(19, 1, 1),
        discontinue: date(23, 1, 1),
      },
      {
        id: "storage-512gb-ssd",
        category: "storage",
        name: "512 GB SATA SSD",
        tier: 10,
        cost: 12e5,
        maintenance: 16e3,
        release: date(23, 1, 1),
        discontinue: date(27, 1, 1),
        important: true,
      },
      {
        id: "storage-1tb-nvme",
        category: "storage",
        name: "1 TB NVMe SSD",
        tier: 11,
        cost: 18e5,
        maintenance: 22e3,
        release: date(25, 1, 1),
        discontinue: date(29, 1, 1),
        important: true,
      },
      {
        id: "storage-samsung-850-evo-500gb",
        category: "storage",
        vendor: "Samsung",
        name: "Samsung 850 EVO 500 GB",
        tier: 11,
        cost: 17e5,
        maintenance: 21e3,
        release: date(24, 1, 1),
        discontinue: date(28, 1, 1),
      },
      {
        id: "storage-2tb-nvme",
        category: "storage",
        name: "2 TB NVMe SSD",
        tier: 12,
        cost: 27e5,
        maintenance: 3e4,
        release: date(26, 1, 1),
        discontinue: date(30, 1, 1),
        important: true,
      },
      {
        id: "storage-4tb-nvme",
        category: "storage",
        name: "4 TB NVMe SSD",
        tier: 13,
        cost: 39e5,
        maintenance: 42e3,
        release: date(27, 1, 1),
        discontinue: date(30, 1, 1),
        important: true,
      },
      {
        id: "storage-8tb-nvme",
        category: "storage",
        name: "8 TB NVMe SSD",
        tier: 14,
        cost: 5e6,
        maintenance: 52e3,
        release: date(28, 1, 1),
        discontinue: date(32, 1, 1),
        important: true,
      },
      {
        id: "storage-sabrent-rocket-8tb",
        category: "storage",
        vendor: "Sabrent",
        name: "Sabrent Rocket 8 TB NVMe",
        tier: 14,
        cost: 54e5,
        maintenance: 56e3,
        release: date(28, 1, 1),
        discontinue: date(32, 1, 1),
      },
      {
        id: "storage-samsung-990-pro-4tb",
        category: "storage",
        name: "Samsung 990 PRO 4 TB NVMe",
        tier: 15,
        cost: 64e5,
        maintenance: 64e3,
        release: date(29, 1, 1),
        discontinue: date(33, 1, 1),
        important: true,
      },
      {
        id: "storage-crucial-t700-4tb",
        category: "storage",
        name: "Crucial T700 4 TB Gen5 NVMe",
        tier: 16,
        cost: 82e5,
        maintenance: 8e4,
        release: date(30, 1, 1),
        discontinue: date(34, 1, 1),
        important: true,
      },
      {
        id: "storage-samsung-9100-pro-8tb",
        category: "storage",
        name: "Samsung 9100 PRO 8 TB Gen5 NVMe",
        tier: 18,
        cost: 126e5,
        maintenance: 116e3,
        release: date(32, 1, 1),
        discontinue: FAR_FUTURE_DATE,
        important: true,
      },
    ],
    CHASSIS = [
      {
        id: DEFAULT_CHASSIS_ID,
        name: "Basic Office Chassis",
        description: "A basic frame with one slot for each core component.",
        tierMax: 1,
        slots: { cpu: 1, ram: 1, gpu: 1, storage: 1 },
        cost: 5e4,
        maintenance: 500,
        officeLevel: 1,
        release: CATALOG_START_DATE,
        discontinue: date(2, 1, 1),
        important: true,
      },
      {
        id: "balanced-office-chassis",
        name: "Balanced Office Chassis",
        description: "A stable staff workstation frame for early office teams.",
        tierMax: 2,
        slots: { cpu: 1, ram: 1, gpu: 1, storage: 1 },
        cost: 12e4,
        maintenance: 1e3,
        officeLevel: 2,
        release: date(2, 1, 1),
        discontinue: date(8, 1, 1),
        important: true,
      },
      {
        id: "pro-office-chassis",
        name: "Pro Office Chassis",
        description: "A stronger frame for a growing studio.",
        tierMax: 4,
        slots: { cpu: 1, ram: 2, gpu: 1, storage: 1 },
        cost: 3e5,
        maintenance: 2e3,
        officeLevel: 2,
        release: date(8, 1, 1),
        discontinue: date(11, 1, 1),
        important: true,
      },
      {
        id: "accelerated-3d-chassis",
        name: "3D Accelerated Chassis",
        description: "A frame with extra memory capacity for serious 3D production.",
        tierMax: 5,
        slots: { cpu: 1, ram: 2, gpu: 1, storage: 1 },
        cost: 58e4,
        maintenance: 35e2,
        officeLevel: 2,
        release: date(10, 1, 1),
        discontinue: date(14, 1, 1),
        important: true,
      },
      {
        id: "internet-era-chassis",
        name: "Internet Era Chassis",
        description: "An expandable frame for larger engines and content pipelines.",
        tierMax: 6,
        slots: { cpu: 1, ram: 2, gpu: 2, storage: 1 },
        cost: 85e4,
        maintenance: 5e3,
        officeLevel: 3,
        release: date(11, 1, 1),
        discontinue: date(16, 1, 1),
        important: true,
      },
      {
        id: "dual-core-dev-chassis",
        name: "Dual-Core Dev Chassis",
        description: "A workstation frame for parallel research and content production.",
        tierMax: 8,
        slots: { cpu: 2, ram: 2, gpu: 2, storage: 1 },
        cost: 14e5,
        maintenance: 8e3,
        officeLevel: 3,
        release: date(16, 1, 1),
        discontinue: date(19, 1, 1),
        important: true,
      },
      {
        id: "hd-content-chassis",
        name: "HD Content Chassis",
        description: "A high-capacity frame for graphics-heavy projects.",
        tierMax: 10,
        slots: { cpu: 2, ram: 3, gpu: 2, storage: 2 },
        cost: 22e5,
        maintenance: 12e3,
        officeLevel: 3,
        release: date(19, 1, 1),
        discontinue: date(23, 1, 1),
        important: true,
      },
      {
        id: "indie-pro-chassis",
        name: "Indie Pro Chassis",
        description: "A fast SSD-era frame for feature-rich multi-platform games.",
        tierMax: 11,
        slots: { cpu: 2, ram: 3, gpu: 2, storage: 2 },
        cost: 32e5,
        maintenance: 18e3,
        officeLevel: 3,
        release: date(22, 1, 1),
        discontinue: date(27, 1, 1),
        important: true,
      },
      {
        id: "modern-studio-chassis",
        name: "Modern Studio Chassis",
        description: "A current-generation frame for large teams and AAA projects.",
        tierMax: 13,
        slots: { cpu: 2, ram: 4, gpu: 3, storage: 3 },
        cost: 5e6,
        maintenance: 26e3,
        officeLevel: 4,
        release: date(27, 1, 1),
        discontinue: date(30, 1, 1),
        important: true,
      },
      {
        id: "ddr5-studio-chassis",
        name: "DDR5 Studio Chassis",
        description: "A DDR5-era frame for high-throughput production teams.",
        tierMax: 15,
        slots: { cpu: 2, ram: 4, gpu: 3, storage: 3 },
        cost: 78e5,
        maintenance: 38e3,
        officeLevel: 4,
        release: date(29, 1, 1),
        discontinue: date(32, 1, 1),
        important: true,
      },
      {
        id: "pcie5-creator-chassis",
        name: "PCIe 5 Creator Chassis",
        description: "A PCIe 5 frame with enough bandwidth for modern GPUs and Gen5 storage.",
        tierMax: 17,
        slots: { cpu: 2, ram: 4, gpu: 3, storage: 4 },
        cost: 12e6,
        maintenance: 52e3,
        officeLevel: 4,
        release: date(31, 1, 1),
        discontinue: date(33, 1, 1),
        important: true,
      },
      {
        id: "ai-mega-studio-chassis",
        name: "AI Mega Studio Chassis",
        description: "A workstation frame for AI-assisted pipelines and massive asset builds.",
        tierMax: 18,
        slots: { cpu: 2, ram: 4, gpu: 4, storage: 4 },
        cost: 18e6,
        maintenance: 72e3,
        officeLevel: 4,
        release: date(32, 1, 1),
        discontinue: FAR_FUTURE_DATE,
        important: true,
      },
    ],
    PRESETS = [
      {
        id: DEFAULT_PRESET_ID,
        name: "Basic Office PC",
        chassisId: DEFAULT_CHASSIS_ID,
        parts: {
          cpu: ["cpu-basic-1"],
          ram: ["ram-basic-1"],
          gpu: ["gpu-basic-1"],
          storage: ["storage-basic-1"],
        },
      },
      {
        id: "balanced-office-pc",
        name: "Balanced Office PC",
        chassisId: "balanced-office-chassis",
        parts: {
          cpu: ["cpu-286-12"],
          ram: ["ram-2mb-simm"],
          gpu: ["gpu-vga-256kb"],
          storage: ["storage-80mb-hdd"],
        },
      },
      {
        id: "pro-office-pc",
        name: "Powerful Workstation",
        chassisId: "pro-office-chassis",
        parts: {
          cpu: ["cpu-pentium-100"],
          ram: ["ram-32mb-edo"],
          gpu: ["gpu-voodoo-1"],
          storage: ["storage-2gb-hdd"],
        },
      },
      {
        id: "accelerated-3d-workstation",
        name: "3D Accelerated Workstation",
        chassisId: "accelerated-3d-chassis",
        parts: {
          cpu: ["cpu-pentium-ii-300"],
          ram: ["ram-128mb-sdram"],
          gpu: ["gpu-geforce-256"],
          storage: ["storage-20gb-ide"],
        },
      },
      {
        id: "internet-era-workstation",
        name: "Internet Era Workstation",
        chassisId: "internet-era-chassis",
        parts: {
          cpu: ["cpu-athlon-1ghz"],
          ram: ["ram-256mb-pc100"],
          gpu: ["gpu-radeon-9700-pro"],
          storage: ["storage-80gb-ide"],
        },
      },
      {
        id: "dual-core-dev-rig",
        name: "Dual-Core Dev Rig",
        chassisId: "dual-core-dev-chassis",
        parts: {
          cpu: ["cpu-athlon-64-x2"],
          ram: ["ram-1gb-ddr2-533"],
          gpu: ["gpu-geforce-6800-ultra"],
          storage: ["storage-250gb-sata"],
        },
      },
      {
        id: "hd-content-workstation",
        name: "HD Content Workstation",
        chassisId: "hd-content-chassis",
        parts: {
          cpu: ["cpu-core-i7-920"],
          ram: ["ram-4gb-ddr3-1333"],
          gpu: ["gpu-radeon-hd-5870"],
          storage: ["storage-120gb-ssd"],
        },
      },
      {
        id: "indie-pro-workstation",
        name: "Indie Pro Workstation",
        chassisId: "indie-pro-chassis",
        parts: {
          cpu: ["cpu-core-i7-920"],
          ram: ["ram-8gb-ddr3-1600"],
          gpu: ["gpu-geforce-gtx-680"],
          storage: ["storage-512gb-ssd"],
        },
      },
      {
        id: "modern-studio-workstation",
        name: "Modern Studio Workstation",
        chassisId: "modern-studio-chassis",
        parts: {
          cpu: ["cpu-ryzen-9-5900x"],
          ram: ["ram-32gb-ddr4-3600"],
          gpu: ["gpu-geforce-rtx-3080"],
          storage: ["storage-4tb-nvme"],
        },
      },
      {
        id: "ddr5-studio-workstation",
        name: "DDR5 Studio Workstation",
        chassisId: "ddr5-studio-chassis",
        parts: {
          cpu: ["cpu-ryzen-9-7950x"],
          ram: ["ram-64gb-ddr5-6000"],
          gpu: ["gpu-geforce-rtx-4090"],
          storage: ["storage-samsung-990-pro-4tb"],
        },
      },
      {
        id: "pcie5-creator-workstation",
        name: "PCIe 5 Creator Workstation",
        chassisId: "pcie5-creator-chassis",
        parts: {
          cpu: ["cpu-ryzen-9-9950x"],
          ram: ["ram-128gb-ddr5-7200"],
          gpu: ["gpu-radeon-rx-9070-xt"],
          storage: ["storage-crucial-t700-4tb"],
        },
      },
      {
        id: "ai-mega-studio-workstation",
        name: "AI Mega Studio Workstation",
        chassisId: "ai-mega-studio-chassis",
        parts: {
          cpu: ["cpu-ryzen-9-9950x3d2"],
          ram: ["ram-192gb-ddr5-8000"],
          gpu: ["gpu-geforce-rtx-5090"],
          storage: ["storage-samsung-9100-pro-8tb"],
        },
      },
    ];

  enrichPartVendors();

  WorkstationService.DEFAULT_CHASSIS_ID = DEFAULT_CHASSIS_ID;
  WorkstationService.DEFAULT_PARTS = DEFAULT_PARTS;
  WorkstationService.PART_CATEGORIES = PART_CATEGORIES;
  WorkstationService.RESALE_FACTOR = RESALE_FACTOR;
  WorkstationService.VACANT_MAINTENANCE_FACTOR = VACANT_MAINTENANCE_FACTOR;
  WorkstationService.TIMELINE_WARNING_WEEKS = TIMELINE_WARNING_WEEKS;
  WorkstationService.PROACTIVE_LEGACY_WARNING_WEEKS = TIMELINE_WARNING_WEEKS;
  WorkstationService.PART_MAINTENANCE_FACTOR = PART_MAINTENANCE_FACTOR;
  WorkstationService.PROJECT_FACTOR_MIN = PROJECT_FACTOR_MIN;
  WorkstationService.PROJECT_FACTOR_MAX = PROJECT_FACTOR_MAX;
  WorkstationService.PROJECT_BUG_QUALITY_MIN = PROJECT_BUG_QUALITY_MIN;
  WorkstationService.DEFAULT_PROJECT_MODIFIERS = DEFAULT_PROJECT_MODIFIERS;

  WorkstationService.getPartCategories = function () {
    return PART_CATEGORIES.slice();
  };
  WorkstationService.getCategoryLabel = function (category) {
    return (CATEGORY_LABELS[category] || category).localize("workstation part category");
  };
  WorkstationService.getCategoryIcon = function (category) {
    return CATEGORY_ICONS[category] || CATEGORY_ICONS.workstation;
  };
  WorkstationService.getAllParts = function () {
    return PARTS.slice();
  };
  WorkstationService.getAllChassis = function () {
    return CHASSIS.slice();
  };
  WorkstationService.getAllPresets = function () {
    return PRESETS.slice();
  };
  WorkstationService.getPart = function (partId, category) {
    let part = PARTS.first(function (item) {
      return item.id === partId;
    });
    if (!part && category) part = WorkstationService.getDefaultPart(category);
    return part;
  };
  WorkstationService.getDefaultPart = function (category) {
    return PARTS.first(function (item) {
      return item.id === DEFAULT_PARTS[category];
    });
  };
  WorkstationService.getPresetById = function (presetId) {
    return (
      PRESETS.first(function (item) {
        return item.id === presetId;
      }) || null
    );
  };
  WorkstationService.getChassis = function (chassisId) {
    return (
      CHASSIS.first(function (item) {
        return item.id === chassisId;
      }) || CHASSIS[0]
    );
  };
  WorkstationService.getChassisById = function (chassisId) {
    return (
      CHASSIS.first(function (item) {
        return item.id === chassisId;
      }) || null
    );
  };
  WorkstationService.getDefaultChassis = function () {
    return CHASSIS[0];
  };
  WorkstationService.getDefaultPresetForChassis = function (chassisId) {
    return (
      PRESETS.first(function (item) {
        return item.chassisId === chassisId;
      }) || PRESETS[0]
    );
  };
  WorkstationService.getPlayerBaselineChassisId = function (level) {
    level = normalizeOfficeLevel(level);
    return PLAYER_BASELINE_CHASSIS_IDS[level] || DEFAULT_CHASSIS_ID;
  };
  WorkstationService.getPlayerBaselineChassis = function (level) {
    return WorkstationService.getChassis(WorkstationService.getPlayerBaselineChassisId(level));
  };
  WorkstationService.getPlayerBaselineParts = function (level) {
    const chassis = WorkstationService.getPlayerBaselineChassis(level),
      preset = WorkstationService.getDefaultPresetForChassis(chassis.id),
      parts = {};
    for (let i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i],
        categoryParts = getPartIdList(preset.parts && preset.parts[category]),
        partId = categoryParts.length ? categoryParts[0] : DEFAULT_PARTS[category],
        part = WorkstationService.getPart(partId, category);
      parts[category] = [part.id];
    }
    return parts;
  };
  WorkstationService.getActiveChassis = function (company) {
    return CHASSIS.filter((chassis) => {
      return WorkstationService.isChassisActive(company, chassis);
    });
  };
  WorkstationService.getAvailableChassis = function (company) {
    return WorkstationService.getActiveChassis(company);
  };
  WorkstationService.getNextLockedActiveChassis = function (company) {
    return null;
  };
  WorkstationService.getAvailableParts = function (company, category) {
    return PARTS.filter((part) => {
      return part.category === category && WorkstationService.isPartActive(company, part);
    });
  };
  WorkstationService.getActivePartsByCategory = function (company, category) {
    return WorkstationService.getAvailableParts(company, category);
  };
  WorkstationService.getActivePartsByVendor = function (company, category, vendor) {
    return WorkstationService.getAvailableParts(company, category).filter((part) => {
      return part.vendor === vendor;
    });
  };
  WorkstationService.getVendorsByCategory = function (category) {
    const vendors = [];
    for (let i = 0; i < PARTS.length; i++) {
      let part = PARTS[i];
      part.category === category &&
        part.vendor &&
        -1 === vendors.indexOf(part.vendor) &&
        vendors.push(part.vendor);
    }
    return vendors;
  };
  WorkstationService.getAvailableUpgradeParts = function (company, slot, category, partIndex) {
    partIndex = parseInt(partIndex, 10);
    isNaN(partIndex) && (partIndex = 0);
    const workstation = WorkstationService.getWorkstation(company, slot),
      chassis = workstation ? WorkstationService.getChassis(workstation.chassisId) : null,
      currentPartId = workstation ? getInstalledPartId(workstation, category, partIndex) : null,
      currentPart = currentPartId ? WorkstationService.getPart(currentPartId, category) : null;
    return WorkstationService.getAvailableParts(company, category)
      .filter((part) => {
        return (
          (!currentPart || (part.id !== currentPart.id && part.tier > currentPart.tier)) &&
          (!chassis || part.tier <= chassis.tierMax)
        );
      })
      .sort(sortPartsByTier);
  };
  WorkstationService.isPartActive = function (company, part) {
    return "active" === WorkstationService.getAvailabilityStatus(company, part);
  };
  WorkstationService.isChassisActive = function (company, chassis) {
    return "active" === WorkstationService.getAvailabilityStatus(company, chassis);
  };
  WorkstationService.getAvailabilityStatus = function (company, item) {
    if (!item) return "unknown";
    if (!item.release && !item.discontinue) return "active";
    const now = getCompanyWeek(company);
    if (null === now) return "active";
    const release = item.release ? dateToWeek(item.release) : 0,
      discontinue = item.discontinue ? dateToWeek(item.discontinue) : 999999;
    if (now < release) return "unreleased";
    return now >= discontinue ? "discontinued" : "active";
  };
  WorkstationService.getAvailabilityLabel = function (company, item, installed) {
    const status = WorkstationService.getAvailabilityStatus(company, item);
    return installed && "discontinued" === status
      ? "Discontinued · Legacy installed".localize("workstation part status")
      : "active" === status
        ? "Active".localize("workstation part status")
        : "discontinued" === status
          ? "Discontinued".localize("workstation part status")
          : "Unreleased".localize("workstation part status");
  };
  WorkstationService.getInstalledPartStatus = function (company, slot, category) {
    const workstation = WorkstationService.getWorkstation(company, slot),
      partId = workstation && workstation.parts ? getInstalledPartId(workstation, category, 0) : null,
      part = partId ? WorkstationService.getPart(partId, category) : null;
    return {
      part: part,
      status: WorkstationService.getAvailabilityStatus(company, part),
      label: WorkstationService.getAvailabilityLabel(company, part, true),
    };
  };
  WorkstationService.getWorkstationBaseMaintenance = function (workstation) {
    if (!workstation) return 0;
    let chassis = WorkstationService.getChassis(workstation.chassisId),
      maintenance = getMaintenanceValue(chassis),
      parts = workstation.parts || {};
    for (let i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i],
        partIds = getPartIdList(parts[category]);
      for (let j = 0; j < partIds.length; j++) {
        let part = partIds[j] ? WorkstationService.getPart(partIds[j], category) : null;
        maintenance += Math.floor(getMaintenanceValue(part) * PART_MAINTENANCE_FACTOR);
      }
    }
    return maintenance;
  };
  WorkstationService.getMonthlyMaintenanceFactor = function (company, workstation) {
    if (!workstation) return 0;
    let slot = parseInt(workstation.slot, 10);
    isNaN(slot) && (slot = 0);
    if (0 === slot) return 1;
    return WorkstationService.isSlotOccupied(company, slot) ? 1 : VACANT_MAINTENANCE_FACTOR;
  };
  WorkstationService.getMonthlyMaintenanceForSlot = function (company, slot) {
    const workstation = WorkstationService.getWorkstation(company, slot);
    if (!workstation) return 0;
    return Math.floor(
      WorkstationService.getWorkstationBaseMaintenance(workstation) *
        WorkstationService.getMonthlyMaintenanceFactor(company, workstation)
    );
  };
  WorkstationService.getMonthlyMaintenance = function (company) {
    if (!company) return 0;
    company.workstations = WorkstationService.normalizeCompanyWorkstations(company);
    let total = 0;
    for (let slot in company.workstations)
      if (company.workstations.hasOwnProperty(slot))
        total += WorkstationService.getMonthlyMaintenanceForSlot(company, slot);
    return isNaN(total) ? 0 : Math.floor(total);
  };
  WorkstationService.hasLegacyInstalledParts = function (company, slot) {
    const workstation = WorkstationService.getWorkstation(company, slot);
    if (!workstation || !workstation.parts) return false;
    for (let i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i],
        partIds = getPartIdList(workstation.parts[category]);
      for (let j = 0; j < partIds.length; j++) {
        let part = partIds[j] ? WorkstationService.getPart(partIds[j], category) : null;
        if ("discontinued" === WorkstationService.getAvailabilityStatus(company, part)) return true;
      }
    }
    return false;
  };
  WorkstationService.getTimelineNewsEvents = function (company) {
    if (!company) return [];
    company.flags || (company.flags = {});
    company.flags.workstationTimelineNewsShown || (company.flags.workstationTimelineNewsShown = []);
    const now = getCompanyWeek(company);
    if (null === now || 0 === now) return [];
    const shown = company.flags.workstationTimelineNewsShown,
      groups = {};
    collectTimelineEvents(groups, CHASSIS, now, "release", "chassis");
    collectTimelineEvents(groups, PARTS, now, "release");
    collectTimelineEvents(groups, CHASSIS, now, "warning", "chassis");
    collectTimelineEvents(groups, PARTS, now, "warning");
    const events = [];
    for (let key in groups)
      if (groups.hasOwnProperty(key) && -1 === shown.indexOf(key)) {
        shown.push(key);
        events.push(groups[key]);
      }
    return events;
  };
  WorkstationService.getProactiveLegacyWarnings = function (company) {
    if (!company) return [];
    company.flags || (company.flags = {});
    company.flags.workstationProactiveLegacyShown ||
      (company.flags.workstationProactiveLegacyShown = []);
    company.workstations = WorkstationService.normalizeCompanyWorkstations(company);
    const now = getCompanyWeek(company);
    if (null === now || 0 === now) return [];
    const shown = company.flags.workstationProactiveLegacyShown,
      warningWeeks = WorkstationService.PROACTIVE_LEGACY_WARNING_WEEKS,
      groups = {};
    for (let slot in company.workstations)
      if (company.workstations.hasOwnProperty(slot)) {
        let workstation = company.workstations[slot];
        if (!workstation || !workstation.parts) continue;
        for (let i = 0; i < PART_CATEGORIES.length; i++) {
          let category = PART_CATEGORIES[i],
            partIds = getPartIdList(workstation.parts[category]);
          for (let j = 0; j < partIds.length; j++) {
            let partId = partIds[j];
            if (!partId) continue;
            let part = WorkstationService.getPart(partId, category);
            if (!part || !part.discontinue) continue;
            let discontinueWeek = dateToWeek(part.discontinue);
            if (now < discontinueWeek && now >= discontinueWeek - warningWeeks) {
              let id = "workstation-proactive-legacy-" + part.id;
              if (-1 !== shown.indexOf(id)) continue;
              groups[id] || (groups[id] = { id: id, part: part, category: category, slots: [] });
              groups[id].slots.push(parseInt(slot, 10));
            }
          }
        }
      }
    const warnings = [];
    for (let key in groups)
      if (groups.hasOwnProperty(key) && -1 === shown.indexOf(key)) {
        shown.push(key);
        warnings.push(groups[key]);
      }
    return warnings;
  };
  WorkstationService.getProjectHardwareRequirement = function (game, selectedFeatures) {
    let i, category;

    game && game.currentGame && !game.gameSize && (game = game.currentGame);
    game || (game = {});
    const size = normalizeGameSize(game.gameSize),
      base = PROJECT_SIZE_REQUIREMENTS[size],
      requiredTiers = copyCategoryValues(base),
      featureBonuses = emptyCategoryValues(),
      features = collectProjectFeatures(game, selectedFeatures);
    for (i = 0; i < features.length; i++) {
      let feature = features[i],
        weights = getFeatureRequirementWeights(feature),
        value = getFeatureRequirementValue(feature);
      for (category in weights)
        weights.hasOwnProperty(category) && (featureBonuses[category] += value * weights[category]);
    }
    for (i = 0; i < PART_CATEGORIES.length; i++) {
      category = PART_CATEGORIES[i];
      requiredTiers[category] = Math.ceil(requiredTiers[category] + featureBonuses[category]).clamp(
        1,
        MAX_PART_TIER
      );
    }
    return {
      gameSize: size,
      baseTiers: copyCategoryValues(base),
      featureBonuses: featureBonuses,
      requiredTiers: requiredTiers,
      selectedFeatureCount: features.length,
    };
  };
  WorkstationService.getProjectWorkItemWeights = function (workItem) {
    return copyCategoryValues(getWorkItemWeights(workItem));
  };
  WorkstationService.getEngineHardwareRequirement = function (engineDev) {
    let i;

    const parts = engineDev && engineDev.parts ? engineDev.parts : [],
      requiredTiers = { cpu: 1, ram: 1, gpu: 1, storage: 1 };
    for (i = 0; i < parts.length; i++) {
      let part = parts[i],
        value = getFeatureRequirementValue(part),
        weights = getFeatureRequirementWeights(part);
      value ||
        (value =
          "undefined" != typeof runtimeGlobals.Research && runtimeGlobals.Research.getEnginePoints
            ? Math.max(1, runtimeGlobals.Research.getEnginePoints(part) / 10)
            : 1);
      requiredTiers.cpu += value * weights.cpu * 0.85;
      requiredTiers.ram += value * weights.ram * 0.75;
      requiredTiers.gpu += value * weights.gpu * 0.9;
      requiredTiers.storage += value * weights.storage * 0.65;
    }
    for (i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i];
      requiredTiers[category] = Math.ceil(requiredTiers[category]).clamp(1, MAX_PART_TIER);
    }
    return {
      kind: "engine",
      requiredTiers: requiredTiers,
      selectedFeatureCount: parts.length,
    };
  };
  WorkstationService.getResearchHardwareRequirement = function (research) {
    research = getResearchDefinition(research);
    let value = getFeatureRequirementValue(research);
    value || (value = research && research.duration ? Math.max(1, research.duration / 5e3) : 1);
    const weights = getFeatureRequirementWeights(research),
      requiredTiers = {};
    for (let i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i];
      requiredTiers[category] = Math.ceil(1 + value * weights[category] * 0.75).clamp(1, MAX_PART_TIER);
    }
    return {
      kind: "research",
      research: research,
      requiredTiers: requiredTiers,
      selectedFeatureCount: research ? 1 : 0,
    };
  };
  WorkstationService.getStaffProjectHardwareStatus = function (
    company,
    staffMember,
    game,
    workItem,
    selectedFeatures
  ) {
    const requirement = WorkstationService.getProjectHardwareRequirement(
        game || (company && company.currentGame),
        selectedFeatures
      ),
      weights = getWorkItemWeights(workItem),
      status = getHardwareStatus(company, staffMember, requirement, weights);
    status.kind = "project";
    return status;
  };
  WorkstationService.getStaffProjectModifiers = function (
    company,
    staffMember,
    game,
    workItem,
    selectedFeatures
  ) {
    return WorkstationService.getStaffProjectHardwareStatus(
      company,
      staffMember,
      game,
      workItem,
      selectedFeatures
    );
  };
  WorkstationService.getStaffEngineHardwareStatus = function (company, staffMember, engineDev) {
    const status = getHardwareStatus(
      company,
      staffMember,
      WorkstationService.getEngineHardwareRequirement(engineDev),
      ENGINE_WORK_ITEM_WEIGHTS
    );
    status.kind = "engine";
    return status;
  };
  WorkstationService.getStaffResearchHardwareStatus = function (company, staffMember, research) {
    const status = getHardwareStatus(
      company,
      staffMember,
      WorkstationService.getResearchHardwareRequirement(research),
      RESEARCH_WORK_ITEM_WEIGHTS
    );
    status.kind = "research";
    return status;
  };
  WorkstationService.getContractHardwareRequirement = function (contract) {
    const size = contract && contract.size ? contract.size : "small",
      base = CONTRACT_SIZE_REQUIREMENTS[size] || CONTRACT_SIZE_REQUIREMENTS.small,
      requiredTiers = copyCategoryValues(base);
    for (let i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i];
      requiredTiers[category] = requiredTiers[category].clamp(1, MAX_PART_TIER);
    }
    return {
      kind: "contract",
      contractSize: size,
      requiredTiers: requiredTiers,
      selectedFeatureCount: 0,
    };
  };
  WorkstationService.getStaffContractHardwareStatus = function (company, staffMember, contract) {
    const status = getHardwareStatus(
      company,
      staffMember,
      WorkstationService.getContractHardwareRequirement(contract),
      CONTRACT_WORK_ITEM_WEIGHTS
    );
    status.kind = "contract";
    return status;
  };
  WorkstationService.getProjectHardwareWarnings = function (
    company,
    game,
    selectedFeatures,
    workItems
  ) {
    if (!company || !company.staff) return [];
    game || (game = company.currentGame);
    (workItems && 0 < workItems.length) || (workItems = [null]);
    const warnings = [];
    for (let i = 0; i < company.staff.length; i++) {
      let staffMember = company.staff[i],
        worstStatus = null;
      for (let j = 0; j < workItems.length; j++) {
        let status = WorkstationService.getStaffProjectHardwareStatus(
          company,
          staffMember,
          game,
          workItems[j],
          selectedFeatures
        );
        (!worstStatus ||
          status.deficitScore + status.legacyScore >
            worstStatus.deficitScore + worstStatus.legacyScore) &&
          (worstStatus = status);
      }
      worstStatus &&
        !worstStatus.ok &&
        ((worstStatus.message = getProjectWarningMessage(worstStatus)), warnings.push(worstStatus));
    }
    warnings.sort((left, right) => {
      return right.deficitScore + right.legacyScore - (left.deficitScore + left.legacyScore);
    });
    return warnings;
  };
  WorkstationService.createDefaultWorkstation = function (slot, occupied) {
    return WorkstationService.createWorkstation(slot, DEFAULT_CHASSIS_ID, null, occupied);
  };
  WorkstationService.createWorkstation = function (slot, chassisId, presetId, occupied) {
    let chassis = WorkstationService.getChassis(chassisId),
      preset = presetId
        ? WorkstationService.getPresetById(presetId)
        : WorkstationService.getDefaultPresetForChassis(chassis.id),
      parts = createEmptyPartsForChassis(chassis);
    if (!preset || preset.chassisId !== chassis.id)
      preset = WorkstationService.getDefaultPresetForChassis(chassis.id);
    for (let i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i],
        presetParts = getPartIdList(preset.parts && preset.parts[category]),
        slotCount = getChassisSlotCount(chassis, category);
      for (let index = 0; index < slotCount; index++) {
        let partId = presetParts[index];
        partId && (parts[category][index] = WorkstationService.getPart(partId, category).id);
      }
    }
    return {
      slot: parseInt(slot, 10),
      chassisId: chassis.id,
      chassisCostBasis: 0,
      parts: parts,
      partCostBasis: createEmptyPartCostBasis(chassis),
      occupied: true === occupied,
      state: true === occupied ? "occupied" : "vacant",
    };
  };
  WorkstationService.applyPlayerBaselineForLevel = function (company, level) {
    if (!company) return { ok: false, reason: "no-company" };
    level = normalizeOfficeLevel(undefined === level || null === level ? company.currentLevel : level);
    company.workstations || (company.workstations = {});
    let targetChassis = WorkstationService.getPlayerBaselineChassis(level),
      baselineChassis = resolveAvailableBaselineChassis(company, targetChassis),
      baselinePreset = WorkstationService.getDefaultPresetForChassis(baselineChassis.id),
      workstation = WorkstationService.getWorkstation(company, 0),
      upgradedSlots = [],
      upgradedChassisSlots = [];
    workstation ||
      ((workstation = WorkstationService.createDefaultWorkstation(0, true)),
      (company.workstations[0] = workstation));
    workstation.slot = 0;
    workstation.occupied = true;
    workstation.state = "occupied";
    for (let slot in company.workstations)
      if (company.workstations.hasOwnProperty(slot)) {
        let targetWorkstation = company.workstations[slot];
        if (!targetWorkstation) continue;
        let currentChassis = WorkstationService.getChassis(targetWorkstation.chassisId),
          strongerChassisId = getStrongerChassisId(targetWorkstation.chassisId, baselineChassis.id),
          strongerChassis = WorkstationService.getChassis(strongerChassisId);
        if (!currentChassis || currentChassis.id !== strongerChassis.id) {
          targetWorkstation.chassisId = strongerChassis.id;
          targetWorkstation.chassisCostBasis = 0;
          upgradedChassisSlots.push(targetWorkstation.slot);
        }
        targetWorkstation.parts = normalizePartsForChassis(targetWorkstation.parts, strongerChassis);
        targetWorkstation.partCostBasis = normalizePartCostBasis(
          targetWorkstation.partCostBasis,
          targetWorkstation.parts,
          strongerChassis
        );
      }
    return {
      ok: true,
      level: level,
      chassis: baselineChassis,
      preset: baselinePreset,
      workstation: workstation,
      upgradedSlots: upgradedSlots,
      upgradedChassisSlots: upgradedChassisSlots,
    };
  };
  WorkstationService.getMaxStaffSlot = function (company) {
    if (!company || 2 > company.currentLevel) return 0;
    return 4 === company.currentLevel ? 6 : 4;
  };
  WorkstationService.isStaffSlotAllowed = function (company, slot) {
    slot = parseInt(slot, 10);
    return 0 < slot && slot <= WorkstationService.getMaxStaffSlot(company);
  };
  WorkstationService.getFirstOpenStaffSlot = function (company) {
    let slot;

    if (!company || !company.staff) return null;
    if (1 < company.maxStaff && company.staff.length >= company.maxStaff) return null;
    const maxSlot = WorkstationService.getMaxStaffSlot(company);
    for (slot = 1; slot <= maxSlot; slot++)
      if (
        !company.staff.some((member) => {
          return member.slot == slot;
        })
      )
        return slot;
    return null;
  };
  WorkstationService.getWorkstation = function (company, slot) {
    if (!company) return null;
    company.workstations || (company.workstations = {});
    return company.workstations[slot] || null;
  };
  WorkstationService.hasWorkstation = function (company, slot) {
    return !!WorkstationService.getWorkstation(company, slot);
  };
  WorkstationService.isStaffSearchLocked = function (slot) {
    const searchData =
      "undefined" != typeof GameManager && GameManager.uiSettings
        ? GameManager.uiSettings.findStaffData
        : null;
    return !!(searchData && searchData.slot == slot);
  };
  WorkstationService.isSlotOccupied = function (company, slot) {
    slot = parseInt(slot, 10);
    return !!(
      company &&
      company.staff &&
      company.staff.some((member) => {
        return member && member.slot == slot;
      })
    );
  };
  WorkstationService.canPurchaseChassisForSlot = function (company, slot, chassisId) {
    slot = parseInt(slot, 10);
    let chassis = WorkstationService.getChassisById(chassisId),
      reason = null;
    if (!company) reason = "no-company";
    else if (1 >= company.maxStaff) reason = "staff-management-locked";
    else if (company.staff && company.staff.length >= company.maxStaff) reason = "staff-cap-reached";
    else if (!WorkstationService.isStaffSlotAllowed(company, slot)) reason = "invalid-slot";
    else if (WorkstationService.hasWorkstation(company, slot)) reason = "slot-has-workstation";
    else if (
      company.staff &&
      company.staff.some((member) => {
        return member.slot == slot;
      })
    )
      reason = "slot-occupied";
    else if (WorkstationService.isStaffSearchLocked(slot)) reason = "staff-search-running";
    else if (!chassis) reason = "invalid-chassis";
    else if (!WorkstationService.isChassisActive(company, chassis)) reason = "chassis-not-active";
    else if (company.cash < chassis.cost) reason = "not-enough-cash";
    return {
      ok: null === reason,
      reason: reason,
      chassis: chassis,
      preset: chassis ? WorkstationService.getDefaultPresetForChassis(chassis.id) : null,
      slot: slot,
      cost: chassis ? chassis.cost : 0,
    };
  };
  WorkstationService.purchaseChassisForSlot = function (company, slot, chassisId) {
    const result = WorkstationService.canPurchaseChassisForSlot(company, slot, chassisId);
    if (!result.ok) return result;
    company.workstations || (company.workstations = {});
    company.adjustCash(-result.chassis.cost, "Workstation".localize("cash log"));
    company.workstations[result.slot] = WorkstationService.createWorkstation(
      result.slot,
      result.chassis.id,
      result.preset ? result.preset.id : null,
      false
    );
    company.workstations[result.slot].chassisCostBasis = result.chassis.cost || 0;
    result.workstation = company.workstations[result.slot];
    return result;
  };
  WorkstationService.getAvailableReplacementChassis = function (company, slot) {
    const workstation = WorkstationService.getWorkstation(company, slot),
      current = workstation ? WorkstationService.getChassis(workstation.chassisId) : null,
      list = [];
    if (!current) return list;
    for (let i = 0; i < CHASSIS.length; i++) {
      let chassis = CHASSIS[i];
      if (chassis.id === current.id) continue;
      if (!WorkstationService.isChassisActive(company, chassis)) continue;
      if (chassis.tierMax < current.tierMax) continue;
      list.push(chassis);
    }
    return list;
  };
  WorkstationService.getChassisResaleValue = function (chassis) {
    if (chassis && chassis.chassisId) return Math.floor(getChassisCostBasis(chassis) * RESALE_FACTOR);
    if ("string" === typeof chassis) chassis = WorkstationService.getChassis(chassis);
    return chassis ? Math.floor((chassis.cost || 0) * RESALE_FACTOR) : 0;
  };
  WorkstationService.canChangeChassis = function (company, slot, chassisId) {
    slot = parseInt(slot, 10);
    let reason = null,
      workstation = WorkstationService.getWorkstation(company, slot),
      currentChassis = workstation ? WorkstationService.getChassis(workstation.chassisId) : null,
      newChassis = WorkstationService.getChassisById(chassisId),
      resaleValue = WorkstationService.getChassisResaleValue(workstation),
      netCost = newChassis ? Math.max(0, (newChassis.cost || 0) - resaleValue) : 0;
    if (!company) reason = "no-company";
    else if (!workstation) reason = "no-workstation";
    else if (!newChassis) reason = "invalid-chassis";
    else if (currentChassis && newChassis.id === currentChassis.id) reason = "same-chassis";
    else if (currentChassis && newChassis.tierMax < currentChassis.tierMax)
      reason = "downgrade-chassis";
    else if (!WorkstationService.isChassisActive(company, newChassis)) reason = "chassis-not-active";
    else if (company.cash < netCost) reason = "not-enough-cash";
    return {
      ok: null === reason,
      reason: reason,
      slot: slot,
      workstation: workstation,
      currentChassis: currentChassis,
      newChassis: newChassis,
      newCost: newChassis ? newChassis.cost || 0 : 0,
      resaleValue: resaleValue,
      netCost: netCost,
    };
  };
  WorkstationService.changeChassis = function (company, slot, chassisId) {
    const result = WorkstationService.canChangeChassis(company, slot, chassisId);
    if (!result.ok) return result;
    company.adjustCash(
      -result.netCost,
      "Workstation chassis".localize("cash log") + ": " + result.newChassis.name.localize()
    );
    result.workstation.chassisId = result.newChassis.id;
    result.workstation.chassisCostBasis = result.newChassis.cost || 0;
    result.workstation.parts = normalizePartsForChassis(result.workstation.parts, result.newChassis);
    result.workstation.partCostBasis = normalizePartCostBasis(
      result.workstation.partCostBasis,
      result.workstation.parts,
      result.newChassis
    );
    return result;
  };
  WorkstationService.markSlotVacant = function (company, slot) {
    const workstation = WorkstationService.getWorkstation(company, slot);
    workstation && ((workstation.occupied = false), (workstation.state = "vacant"));
    return workstation;
  };
  WorkstationService.getWorkstationResaleValue = function (workstation) {
    if (!workstation) return 0;
    let value = getChassisCostBasis(workstation),
      parts = workstation.parts || {};
    for (let i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i],
        partIds = getPartIdList(parts[category]);
      for (let j = 0; j < partIds.length; j++) value += getPartCostBasis(workstation, category, j);
    }
    return Math.floor(value * RESALE_FACTOR);
  };
  WorkstationService.canSellWorkstation = function (company, slot) {
    slot = parseInt(slot, 10);
    let reason = null,
      workstation = company && company.workstations ? company.workstations[slot] : null;
    if (!company) reason = "no-company";
    else if (0 === slot) reason = "player-workstation";
    else if (!workstation) reason = "no-workstation";
    else if (WorkstationService.isSlotOccupied(company, slot) || workstation.occupied)
      reason = "slot-occupied";
    else if (WorkstationService.isStaffSearchLocked(slot)) reason = "staff-search-running";
    return {
      ok: null === reason,
      reason: reason,
      slot: slot,
      workstation: workstation,
      resaleValue: WorkstationService.getWorkstationResaleValue(workstation),
    };
  };
  WorkstationService.sellWorkstation = function (company, slot) {
    const result = WorkstationService.canSellWorkstation(company, slot);
    if (!result.ok) return result;
    company.adjustCash(result.resaleValue, "Workstation resale".localize("cash log"));
    delete company.workstations[result.slot];
    return result;
  };
  WorkstationService.getPartResaleValue = function (part) {
    if ("string" === typeof part) part = WorkstationService.getPart(part);
    return part ? Math.floor((part.cost || 0) * RESALE_FACTOR) : 0;
  };
  WorkstationService.getInstalledPartResaleValue = function (workstation, category, partIndex) {
    return Math.floor(getPartCostBasis(workstation, category, partIndex) * RESALE_FACTOR);
  };
  WorkstationService.canUpgradePart = function (company, slot, category, partId, partIndex) {
    slot = parseInt(slot, 10);
    partIndex = parseInt(partIndex, 10);
    isNaN(partIndex) && (partIndex = 0);
    let reason = null,
      workstation = WorkstationService.getWorkstation(company, slot),
      chassis = workstation ? WorkstationService.getChassis(workstation.chassisId) : null,
      currentPartId =
        workstation && workstation.parts ? getInstalledPartId(workstation, category, partIndex) : null,
      currentPart = currentPartId ? WorkstationService.getPart(currentPartId, category) : null,
      newPart = WorkstationService.getPart(partId),
      resaleValue = WorkstationService.getInstalledPartResaleValue(workstation, category, partIndex),
      netCost = newPart ? Math.max(0, (newPart.cost || 0) - resaleValue) : 0;
    if (!company) reason = "no-company";
    else if (-1 === PART_CATEGORIES.indexOf(category)) reason = "invalid-category";
    else if (!workstation) reason = "no-workstation";
    else if (partIndex < 0 || partIndex >= getChassisSlotCount(chassis, category))
      reason = "invalid-part-slot";
    else if (!newPart || newPart.category !== category) reason = "invalid-part";
    else if (currentPart && newPart.id === currentPart.id) reason = "same-part";
    else if (currentPart && newPart.tier <= currentPart.tier) reason = "not-upgrade";
    else if (newPart.tier > chassis.tierMax) reason = "part-tier-too-high";
    else if (!WorkstationService.isPartActive(company, newPart)) reason = "part-not-active";
    else if (company.cash < netCost) reason = "not-enough-cash";
    return {
      ok: null === reason,
      reason: reason,
      slot: slot,
      category: category,
      partIndex: partIndex,
      workstation: workstation,
      currentPart: currentPart,
      newPart: newPart,
      newCost: newPart ? newPart.cost || 0 : 0,
      resaleValue: resaleValue,
      netCost: netCost,
    };
  };
  WorkstationService.upgradePart = function (company, slot, category, partId, partIndex) {
    const result = WorkstationService.canUpgradePart(company, slot, category, partId, partIndex);
    if (!result.ok) return result;
    company.adjustCash(
      -result.netCost,
      "Workstation upgrade".localize("cash log") + ": " + result.newPart.name.localize()
    );
    setInstalledPart(result.workstation, category, result.partIndex, result.newPart);
    return result;
  };
  WorkstationService.canUpgradeAllParts = function (company, slot, category, partId) {
    return createPartUpgradeBatch(company, slot, category, partId, false, "all");
  };
  WorkstationService.upgradeAllParts = function (company, slot, category, partId) {
    const result = WorkstationService.canUpgradeAllParts(company, slot, category, partId);
    return applyPartUpgradeBatch(company, result);
  };
  WorkstationService.canQuickUpgradeParts = function (company, slot) {
    return createQuickUpgradeBatch(company, slot);
  };
  WorkstationService.quickUpgradeParts = function (company, slot) {
    const result = WorkstationService.canQuickUpgradeParts(company, slot);
    return applyPartUpgradeBatch(company, result);
  };
  function createPartUpgradeBatch(company, slot, category, partId, quick, mode) {
    slot = parseInt(slot, 10);
    let reason = null,
      workstation = WorkstationService.getWorkstation(company, slot),
      chassis = workstation ? WorkstationService.getChassis(workstation.chassisId) : null,
      newPart = WorkstationService.getPart(partId),
      operations = [],
      newCost = 0,
      resaleValue = 0,
      netCost = 0;
    if (!company) reason = "no-company";
    else if (-1 === PART_CATEGORIES.indexOf(category)) reason = "invalid-category";
    else if (!workstation) reason = "no-workstation";
    else if (!newPart || newPart.category !== category) reason = "invalid-part";
    else if (newPart.tier > chassis.tierMax) reason = "part-tier-too-high";
    else if (!WorkstationService.isPartActive(company, newPart)) reason = "part-not-active";
    if (null === reason) {
      const count = getChassisSlotCount(chassis, category);
      for (let index = 0; index < count; index++) {
        let operation = createPartUpgradeOperation(workstation, category, index, newPart);
        operation && operations.push(operation);
      }
      if (!operations.length) reason = "no-upgrade";
      for (let i = 0; i < operations.length; i++) {
        newCost += operations[i].newCost;
        resaleValue += operations[i].resaleValue;
        netCost += operations[i].netCost;
      }
      if (null === reason && company.cash < netCost) reason = "not-enough-cash";
    }
    return {
      ok: null === reason,
      reason: reason,
      mode: mode || (quick ? "quick" : "all"),
      slot: slot,
      category: category,
      workstation: workstation,
      newPart: newPart,
      operations: operations,
      newCost: newCost,
      resaleValue: resaleValue,
      netCost: netCost,
    };
  }
  function createQuickUpgradeBatch(company, slot) {
    let i;

    slot = parseInt(slot, 10);
    let reason = null,
      workstation = WorkstationService.getWorkstation(company, slot),
      chassis = workstation ? WorkstationService.getChassis(workstation.chassisId) : null,
      operations = [],
      newCost = 0,
      resaleValue = 0,
      netCost = 0;
    if (!company) reason = "no-company";
    else if (!workstation) reason = "no-workstation";
    if (null === reason)
      for (i = 0; i < PART_CATEGORIES.length; i++) {
        let category = PART_CATEGORIES[i],
          count = getChassisSlotCount(chassis, category);
        for (let index = 0; index < count; index++) {
          let currentPartId = getInstalledPartId(workstation, category, index),
            currentPart = currentPartId ? WorkstationService.getPart(currentPartId, category) : null,
            bestPart = getLatestUpgradePart(company, chassis, category, currentPart);
          if (bestPart) {
            let operation = createPartUpgradeOperation(workstation, category, index, bestPart);
            operation && operations.push(operation);
          }
        }
      }
    if (null === reason) {
      if (!operations.length) reason = "no-upgrade";
      for (i = 0; i < operations.length; i++) {
        newCost += operations[i].newCost;
        resaleValue += operations[i].resaleValue;
        netCost += operations[i].netCost;
      }
      if (null === reason && company.cash < netCost) reason = "not-enough-cash";
    }
    return {
      ok: null === reason,
      reason: reason,
      mode: "quick",
      slot: slot,
      workstation: workstation,
      operations: operations,
      newCost: newCost,
      resaleValue: resaleValue,
      netCost: netCost,
    };
  }
  function createPartUpgradeOperation(workstation, category, partIndex, newPart) {
    const currentPartId = getInstalledPartId(workstation, category, partIndex),
      currentPart = currentPartId ? WorkstationService.getPart(currentPartId, category) : null;
    if (currentPart && newPart.tier <= currentPart.tier) return null;
    const resaleValue = WorkstationService.getInstalledPartResaleValue(
        workstation,
        category,
        partIndex
      ),
      netCost = Math.max(0, (newPart.cost || 0) - resaleValue);
    return {
      slot: workstation ? workstation.slot : null,
      category: category,
      partIndex: partIndex,
      currentPart: currentPart,
      newPart: newPart,
      newCost: newPart.cost || 0,
      resaleValue: resaleValue,
      netCost: netCost,
    };
  }
  function applyPartUpgradeBatch(company, result) {
    if (!result.ok) return result;
    const label =
      "quick" === result.mode
        ? "Workstation quick upgrade".localize("cash log")
        : "Workstation upgrade".localize("cash log") + ": " + result.newPart.name.localize();
    company.adjustCash(-result.netCost, label);
    for (let i = 0; i < result.operations.length; i++) {
      let operation = result.operations[i];
      setInstalledPart(result.workstation, operation.category, operation.partIndex, operation.newPart);
    }
    return result;
  }
  function setInstalledPart(workstation, category, partIndex, part) {
    workstation.parts || (workstation.parts = {});
    workstation.parts[category] || (workstation.parts[category] = []);
    workstation.parts[category][partIndex] = part.id;
    const chassis = WorkstationService.getChassis(workstation.chassisId);
    workstation.partCostBasis || (workstation.partCostBasis = createEmptyPartCostBasis(chassis));
    workstation.partCostBasis = normalizePartCostBasis(
      workstation.partCostBasis,
      workstation.parts,
      chassis
    );
    workstation.partCostBasis[category][partIndex] = part.cost || 0;
  }
  function getLatestUpgradePart(company, chassis, category, currentPart) {
    let parts = WorkstationService.getAvailableParts(company, category),
      best = null;
    for (let i = 0; i < parts.length; i++) {
      let part = parts[i];
      if (part.tier > chassis.tierMax) continue;
      if (currentPart && part.tier <= currentPart.tier) continue;
      if (isBetterLatestPart(part, best)) best = part;
    }
    return best;
  }
  function isBetterLatestPart(part, best) {
    if (!best) return true;
    if ((part.tier || 0) !== (best.tier || 0)) return (part.tier || 0) > (best.tier || 0);
    const partRelease = part.release ? dateToWeek(part.release) : 0,
      bestRelease = best.release ? dateToWeek(best.release) : 0;
    if (partRelease !== bestRelease) return partRelease > bestRelease;
    if ((part.cost || 0) !== (best.cost || 0)) return (part.cost || 0) > (best.cost || 0);
    return part.name < best.name;
  }
  WorkstationService.getStaffSlots = function (company) {
    const slots = [];
    if (!company || !company.staff) return slots;
    for (let i = 0; i < company.staff.length; i++) {
      let staffMember = company.staff[i];
      staffMember &&
        0 !== staffMember.slot &&
        -1 === slots.indexOf(staffMember.slot) &&
        slots.push(staffMember.slot);
    }
    return slots;
  };
  WorkstationService.normalizeCompanyWorkstations = function (company) {
    let workstations = company && company.workstations ? company.workstations : {};
    workstations = normalizeWorkstationCollection(workstations);
    ensureWorkstation(workstations, 0, true);
    const staffSlots = WorkstationService.getStaffSlots(company);
    for (let i = 0; i < staffSlots.length; i++) ensureWorkstation(workstations, staffSlots[i], true);
    syncOccupancy(workstations, company ? company.staff : []);
    return workstations;
  };
  WorkstationService.migrateCompanySave = function (companyData) {
    if (!companyData) return companyData;
    companyData.workstations = normalizeWorkstationCollection(companyData.workstations);
    ensureWorkstation(companyData.workstations, 0, true);
    const staff = companyData.staff || [];
    for (let i = 0; i < staff.length; i++) {
      let staffMember = staff[i],
        slot = staffMember && undefined !== staffMember.slot ? staffMember.slot : 0;
      if (0 !== slot) ensureWorkstation(companyData.workstations, slot, true);
    }
    syncOccupancy(companyData.workstations, staff);
    return companyData;
  };
  WorkstationService.serializeCompanyWorkstations = function (company) {
    const workstations = WorkstationService.normalizeCompanyWorkstations(company),
      data = {};
    for (let slot in workstations)
      if (workstations.hasOwnProperty(slot)) data[slot] = serializeWorkstation(workstations[slot]);
    return data;
  };

  function getProjectModifiers(deficitScore, legacyScore, powerScore) {
    const speedPenalty = 0.08 * deficitScore + 0.06 * legacyScore,
      outputPenalty = 0.1 * deficitScore + 0.08 * legacyScore,
      bugPressure = 0.25 * deficitScore + 0.35 * legacyScore,
      speedBonus = 0.04 * powerScore,
      outputBonus = 0.06 * powerScore,
      bugReduction = 0.06 * powerScore,
      bugMultiplier = 1 + bugPressure - bugReduction;
    return {
      speedFactor: Math.max(0.05, 1 - speedPenalty + speedBonus),
      outputFactor: Math.max(0.05, 1 - outputPenalty + outputBonus),
      researchFactor: Math.max(0.05, 1 - outputPenalty + outputBonus),
      bugChanceMultiplier: Math.max(0, bugMultiplier),
      bugQualityPenalty: (bugMultiplier - 1) * 0.1,
    };
  }

  function getHardwareStatus(company, staffMember, requirement, weights) {
    let slot = staffMember && undefined !== staffMember.slot ? parseInt(staffMember.slot, 10) : 0,
      workstation = WorkstationService.getWorkstation(company, slot),
      categoryStatus = {},
      deficitScore = 0,
      legacyScore = 0,
      powerScore = 0,
      worstCategory = null,
      worstScore = 0;
    isNaN(slot) && (slot = 0);
    weights || (weights = DEFAULT_WORK_ITEM_WEIGHTS);
    requirement ||
      (requirement = { requiredTiers: copyCategoryValues(PROJECT_SIZE_REQUIREMENTS.small) });
    for (let i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i],
        chassis = workstation
          ? WorkstationService.getChassis(workstation.chassisId)
          : WorkstationService.getDefaultChassis(),
        slotCount = getChassisSlotCount(chassis, category),
        requiredTier =
          requirement.requiredTiers && requirement.requiredTiers[category]
            ? requirement.requiredTiers[category]
            : 1,
        requiredTotalTier = requiredTier * slotCount,
        actualTotalTier = getInstalledTierTotal(workstation, category),
        deficit = Math.max(0, requiredTotalTier - actualTotalTier),
        legacyDeficit = getLegacyDeficit(company, workstation, category, requiredTier),
        materiallyLegacy = 0 < legacyDeficit,
        weight =
          undefined !== weights[category] ? weights[category] : DEFAULT_WORK_ITEM_WEIGHTS[category],
        weightedDeficit = deficit * weight,
        weightedLegacy = legacyDeficit * weight * 0.75,
        power = Math.max(0, actualTotalTier - slotCount),
        weightedPower = power * weight;
      deficitScore += weightedDeficit;
      legacyScore += weightedLegacy;
      powerScore += weightedPower;
      if (weightedDeficit + weightedLegacy > worstScore) {
        worstScore = weightedDeficit + weightedLegacy;
        worstCategory = category;
      }
      categoryStatus[category] = {
        parts: getInstalledParts(workstation, category),
        slotCount: slotCount,
        actualTotalTier: actualTotalTier,
        requiredTier: requiredTier,
        requiredTotalTier: requiredTotalTier,
        deficit: deficit,
        power: power,
        availability: 0 < legacyDeficit ? "legacy" : "active",
        materiallyLegacy: !!materiallyLegacy,
        weight: weight,
      };
    }
    return {
      ok: 0 === deficitScore && 0 === legacyScore,
      staffId: staffMember ? staffMember.id : null,
      staffName:
        staffMember && staffMember.name
          ? staffMember.name
          : "Staff".localize("workstation project warning"),
      slot: slot,
      workstation: workstation,
      requirement: requirement,
      workItemWeights: copyCategoryValues(weights),
      categoryStatus: categoryStatus,
      deficitScore: deficitScore,
      legacyScore: legacyScore,
      powerScore: powerScore,
      worstCategory: worstCategory,
      modifiers: getProjectModifiers(deficitScore, legacyScore, powerScore),
    };
  }

  function getProjectWarningMessage(status) {
    const category = status.worstCategory
      ? WorkstationService.getCategoryLabel(status.worstCategory)
      : "hardware".localize("workstation project warning");
    return "Project hardware risk: {0}'s Workstation is below the {1} requirement."
      .localize("workstation project warning")
      .format(status.staffName, category);
  }

  function normalizeGameSize(gameSize) {
    return "aaa" === gameSize || "large" === gameSize || "medium" === gameSize || "small" === gameSize
      ? gameSize
      : "small";
  }

  function collectProjectFeatures(game, selectedFeatures) {
    const features = [],
      seen = {};
    addFeatures(features, seen, game && game.features);
    addFeatures(features, seen, selectedFeatures);
    return features;
  }

  function addFeatures(features, seen, source) {
    source || (source = []);
    for (let i = 0; i < source.length; i++) {
      let feature = source[i],
        key = feature && feature.id ? feature.id : "feature-" + i;
      feature && !seen[key] && ((seen[key] = true), features.push(feature));
    }
  }

  function getFeatureRequirementWeights(feature) {
    return feature && feature.category && FEATURE_REQUIREMENT_WEIGHTS[feature.category]
      ? FEATURE_REQUIREMENT_WEIGHTS[feature.category]
      : DEFAULT_WORK_ITEM_WEIGHTS;
  }

  function getFeatureRequirementValue(feature) {
    if (!feature) return 0;
    let value = 0;
    undefined !== feature.v && null !== feature.v
      ? (value = parseFloat(feature.v))
      : undefined !== feature.techLevel &&
        null !== feature.techLevel &&
        (value = parseFloat(feature.techLevel));
    isNaN(value) && (value = 0);
    return value;
  }

  function getResearchDefinition(research) {
    if (!research) return null;
    if (research.category || research.v || research.techLevel) return research;
    if ("undefined" != typeof runtimeGlobals.Research && runtimeGlobals.Research.getAllItems) {
      const allItems = runtimeGlobals.Research.getAllItems();
      for (let i = 0; i < allItems.length; i++) if (allItems[i].id === research.id) return allItems[i];
      return research;
    }
    return research;
  }

  function getWorkItemWeights(workItem) {
    if (!workItem) return DEFAULT_WORK_ITEM_WEIGHTS;
    let id = workItem.id || workItem.category,
      weights = WORK_ITEM_CATEGORY_WEIGHTS[id];
    weights || (workItem.category && (weights = WORK_ITEM_CATEGORY_WEIGHTS[workItem.category]));
    return weights || DEFAULT_WORK_ITEM_WEIGHTS;
  }

  function copyCategoryValues(source) {
    const result = {};
    for (let i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i],
        value = source && undefined !== source[category] ? source[category] : 0;
      result[category] = value;
    }
    return result;
  }

  function emptyCategoryValues() {
    return copyCategoryValues(null);
  }

  function collectTimelineEvents(groups, items, now, type, kind) {
    for (let i = 0; i < items.length; i++) {
      let item = items[i];
      if (!item.important) continue;
      let targetDate = "warning" === type ? item.discontinue : item.release;
      if (!targetDate) continue;
      let eventWeek = dateToWeek(targetDate);
      "warning" === type && (eventWeek -= TIMELINE_WARNING_WEEKS);
      if (now !== eventWeek) continue;
      kind || (kind = "part");
      let id = "workstation-" + kind + "-" + type + "-" + eventWeek,
        group = groups[id];
      group || (group = groups[id] = { id: id, type: type, kind: kind, week: eventWeek, items: [] });
      group.items.push(item);
    }
  }

  function normalizeWorkstationCollection(raw) {
    const workstations = {};
    raw || (raw = {});
    if ("[object Array]" === Object.prototype.toString.call(raw))
      for (let i = 0; i < raw.length; i++) {
        let item = normalizeWorkstation(raw[i]);
        item && (workstations[item.slot] = item);
      }
    else
      for (let slot in raw)
        if (raw.hasOwnProperty(slot)) {
          let workstation = normalizeWorkstation(raw[slot], slot);
          workstation && (workstations[workstation.slot] = workstation);
        }
    return workstations;
  }

  function normalizeWorkstation(raw, fallbackSlot) {
    if (!raw) return null;
    let slot = undefined !== raw.slot ? raw.slot : fallbackSlot;
    slot = parseInt(slot, 10);
    isNaN(slot) && (slot = 0);
    const chassis = WorkstationService.getChassis(raw.chassisId),
      parts = raw.parts || {},
      normalized = WorkstationService.createWorkstation(slot, chassis.id, null, true === raw.occupied);
    normalized.parts = normalizePartsForChassis(parts, chassis);
    normalized.chassisCostBasis = getValidCostBasis(raw.chassisCostBasis);
    normalized.partCostBasis = normalizePartCostBasis(raw.partCostBasis, normalized.parts, chassis);
    normalized.state = raw.state || (true === normalized.occupied ? "occupied" : "vacant");
    if ("occupied" === normalized.state) normalized.occupied = true;
    if ("vacant" === normalized.state) normalized.occupied = false;
    return normalized;
  }

  function ensureWorkstation(workstations, slot, occupied) {
    slot = parseInt(slot, 10);
    isNaN(slot) && (slot = 0);
    let workstation = workstations[slot];
    workstation ||
      ((workstation = WorkstationService.createDefaultWorkstation(slot, occupied)),
      (workstations[slot] = workstation));
    true === occupied && ((workstation.occupied = true), (workstation.state = "occupied"));
    return workstation;
  }

  function syncOccupancy(workstations, staff) {
    const occupiedSlots = {};
    staff || (staff = []);
    for (let i = 0; i < staff.length; i++) {
      let slot = staff[i] && undefined !== staff[i].slot ? parseInt(staff[i].slot, 10) : 0;
      isNaN(slot) && (slot = 0);
      occupiedSlots[slot] = true;
    }
    for (let key in workstations)
      if (workstations.hasOwnProperty(key)) {
        let workstation = workstations[key],
          occupied = true === occupiedSlots[workstation.slot];
        workstation.occupied = occupied;
        workstation.state = occupied ? "occupied" : "vacant";
      }
    workstations[0] && ((workstations[0].occupied = true), (workstations[0].state = "occupied"));
  }

  function serializeWorkstation(workstation) {
    return {
      slot: workstation.slot,
      chassisId: workstation.chassisId,
      chassisCostBasis: getChassisCostBasis(workstation),
      parts: {
        cpu: getPartIdList(workstation.parts.cpu),
        ram: getPartIdList(workstation.parts.ram),
        gpu: getPartIdList(workstation.parts.gpu),
        storage: getPartIdList(workstation.parts.storage),
      },
      partCostBasis: normalizePartCostBasis(
        workstation.partCostBasis,
        workstation.parts,
        WorkstationService.getChassis(workstation.chassisId)
      ),
      occupied: workstation.occupied,
      state: workstation.state,
    };
  }

  function getMaintenanceValue(item) {
    const value = item ? parseFloat(item.maintenance) : 0;
    return isNaN(value) || 0 > value ? 0 : value;
  }

  function resolveAvailableBaselineChassis(company, targetChassis) {
    if (!targetChassis) return WorkstationService.getDefaultChassis();
    if (WorkstationService.isChassisActive(company, targetChassis)) return targetChassis;
    let best = null;
    for (let i = 0; i < CHASSIS.length; i++) {
      let chassis = CHASSIS[i];
      if (
        WorkstationService.isChassisActive(company, chassis) &&
        chassis.tierMax <= targetChassis.tierMax &&
        (!best || chassis.tierMax > best.tierMax)
      )
        best = chassis;
    }
    return best || WorkstationService.getDefaultChassis();
  }

  function getStrongerChassisId(currentChassisId, targetChassisId) {
    const current = WorkstationService.getChassis(currentChassisId),
      target = WorkstationService.getChassis(targetChassisId);
    return current && current.tierMax >= target.tierMax ? current.id : target.id;
  }

  function getChassisSlotCount(chassis, category) {
    return chassis && chassis.slots && 0 < chassis.slots[category] ? chassis.slots[category] : 1;
  }

  function createEmptyPartsForChassis(chassis) {
    const parts = {};
    for (let i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i],
        count = getChassisSlotCount(chassis, category);
      parts[category] = [];
      for (let index = 0; index < count; index++) parts[category].push(null);
    }
    return parts;
  }

  function createEmptyPartCostBasis(chassis) {
    const basis = {};
    for (let i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i],
        count = getChassisSlotCount(chassis, category);
      basis[category] = [];
      for (let index = 0; index < count; index++) basis[category].push(0);
    }
    return basis;
  }

  function normalizePartsForChassis(rawParts, chassis) {
    const parts = createEmptyPartsForChassis(chassis);
    rawParts || (rawParts = {});
    for (let i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i],
        source = getPartIdList(rawParts[category]),
        count = getChassisSlotCount(chassis, category);
      for (let index = 0; index < count; index++) {
        let partId = source[index],
          part = partId ? getPartById(partId) : null;
        parts[category][index] = part && part.category === category ? part.id : null;
      }
    }
    return parts;
  }

  function normalizePartCostBasis(rawBasis, parts, chassis) {
    const basis = createEmptyPartCostBasis(chassis);
    rawBasis || (rawBasis = {});
    parts || (parts = {});
    for (let i = 0; i < PART_CATEGORIES.length; i++) {
      let category = PART_CATEGORIES[i],
        source = getPartIdList(rawBasis[category]),
        installed = getPartIdList(parts[category]),
        count = getChassisSlotCount(chassis, category);
      for (let index = 0; index < count; index++)
        basis[category][index] = installed[index] ? getValidCostBasis(source[index]) : 0;
    }
    return basis;
  }

  function getValidCostBasis(value) {
    value = parseFloat(value);
    return isNaN(value) || 0 > value ? 0 : value;
  }

  function getChassisCostBasis(workstation) {
    return workstation ? getValidCostBasis(workstation.chassisCostBasis) : 0;
  }

  function getPartCostBasis(workstation, category, index) {
    if (!workstation || !workstation.partCostBasis) return 0;
    const values = getPartIdList(workstation.partCostBasis[category]);
    return getValidCostBasis(values[index]);
  }

  function getPartIdList(value) {
    if (!value) return [];
    if ("[object Array]" === Object.prototype.toString.call(value)) return value.slice();
    return [value];
  }

  function getInstalledPartId(workstation, category, index) {
    if (!workstation || !workstation.parts) return null;
    const parts = getPartIdList(workstation.parts[category]);
    return parts[index] || null;
  }

  function getInstalledParts(workstation, category) {
    const result = [],
      ids = workstation && workstation.parts ? getPartIdList(workstation.parts[category]) : [];
    for (let i = 0; i < ids.length; i++) {
      let part = ids[i] ? getPartById(ids[i]) : null;
      part && result.push(part);
    }
    return result;
  }

  function getPartById(partId) {
    return (
      PARTS.first(function (item) {
        return item.id === partId;
      }) || null
    );
  }

  function sortPartsByTier(left, right) {
    if ((left.tier || 0) !== (right.tier || 0)) return (left.tier || 0) - (right.tier || 0);
    if ((left.cost || 0) !== (right.cost || 0)) return (left.cost || 0) - (right.cost || 0);
    return left.name < right.name ? -1 : left.name > right.name ? 1 : 0;
  }

  function getInstalledTierTotal(workstation, category) {
    let parts = getInstalledParts(workstation, category),
      total = 0;
    for (let i = 0; i < parts.length; i++) total += parts[i].tier || 0;
    return total;
  }

  function getLegacyDeficit(company, workstation, category, requiredTier) {
    let parts = getInstalledParts(workstation, category),
      deficit = 0;
    for (let i = 0; i < parts.length; i++) {
      let part = parts[i];
      "discontinued" === WorkstationService.getAvailabilityStatus(company, part) &&
        2 <= requiredTier - part.tier &&
        (deficit += requiredTier - part.tier);
    }
    return deficit;
  }

  function enrichPartVendors() {
    for (let i = 0; i < PARTS.length; i++) {
      let part = PARTS[i];
      if (part.vendor) continue;
      part.vendor = inferVendor(part);
    }
  }

  function inferVendor(part) {
    if (!part || !part.name) return "Generic";
    if (
      0 === part.id.indexOf("cpu-amd") ||
      -1 !== part.name.indexOf("AMD") ||
      -1 !== part.name.indexOf("Athlon") ||
      -1 !== part.name.indexOf("Ryzen")
    )
      return "AMD";
    if ("cpu" === part.category) return "Intel";
    if (-1 !== part.name.indexOf("Kingston")) return "Kingston";
    if (-1 !== part.name.indexOf("Corsair")) return "Corsair";
    if ("ram" === part.category) return "Crucial";
    if (-1 !== part.name.indexOf("3dfx")) return "3dfx";
    if (-1 !== part.name.indexOf("ATI") || -1 !== part.name.indexOf("Radeon")) return "AMD/ATI";
    if ("gpu" === part.category) return "NVIDIA";
    if (-1 !== part.name.indexOf("Samsung")) return "Samsung";
    if (-1 !== part.name.indexOf("Western")) return "Western Digital";
    if ("storage" === part.category) return "Seagate";
    return "Generic";
  }

  function getCompanyWeek(company) {
    if (!company) return null;
    if ("number" === typeof company.currentWeek) return Math.floor(company.currentWeek);
    if (company.getCurrentDate) return dateToWeek(company.getCurrentDate());
    return null;
  }

  function normalizeOfficeLevel(level) {
    level = parseInt(level, 10);
    isNaN(level) && (level = 1);
    1 > level && (level = 1);
    4 < level && (level = 4);
    return level;
  }

  function date(year, month, week) {
    return { year: year, month: month, week: week };
  }

  function dateToWeek(value) {
    return 48 * (value.year - 1) + 4 * (value.month - 1) + (value.week - 1);
  }
})();

publishRuntime({
  get WorkstationService() {
    return WorkstationService;
  },
  set WorkstationService(value) {
    WorkstationService = value;
  },
});

export { WorkstationService };
