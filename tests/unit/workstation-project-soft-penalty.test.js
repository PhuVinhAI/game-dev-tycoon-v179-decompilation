import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Project Hardware Requirement và buff Workstation', () => {
  it('chỉ sinh điểm hợp đồng khi nhân viên đang gõ hoặc ghi chép', () => {
    const ctx = loadCharacterRuntime();
    ctx.Missions.BASE_ENGINE_DURATION = 1000;
    ctx.Missions.BASE_POINTS = 20;
    ctx.GameManager.company = { getRandom: () => 0 };
    const contract = { requiredD: 100, spawnedD: 0, remainingD: 100, requiredT: 0, spawnedT: 0 };
    ctx.GameManager.currentContract = contract;
    const staff = Object.create(ctx.Character.prototype);
    Object.assign(staff, {
      working: true,
      designFactor: 1,
      efficiency: 1,
      researchFactor: 0,
      contractProgress: { d: 0, t: 0, r: 0 },
      getCurrentQualityFactor: () => 1,
      getWorkstationContractStatus: () => ({ modifiers: ctx.WorkstationService.DEFAULT_PROJECT_MODIFIERS }),
      spawnPoints() {},
    });
    for (const animation of ['sitBack', 'thinking']) {
      staff.currentAnimation = animation;
      staff._doContractWork(1000);
    }
    expect(contract.remainingD).toBe(100);
    staff.currentAnimation = 'typing';
    staff._doContractWork(1000);
    expect(contract.remainingD).toBeLessThan(100);
  });

  it('tính requirement từ game size và selected features theo tier rõ ràng', () => {
    const ctx = loadWorkstationServiceRuntime();

    const small = ctx.WorkstationService.getProjectHardwareRequirement({ gameSize: 'small' }, []);
    const largeGraphic = ctx.WorkstationService.getProjectHardwareRequirement({ gameSize: 'large' }, [
      { id: '3D Graphics V5', category: 'Graphic', v: 10 },
    ]);
    const aaaEngine = ctx.WorkstationService.getProjectHardwareRequirement({ gameSize: 'aaa' }, [
      { id: 'Advanced Physics', category: 'Engine', v: 8 },
      { id: 'No loading screens', category: 'Level Design', v: 8 },
    ]);

    expect(small.requiredTiers).toEqual({ cpu: 1, ram: 1, gpu: 1, storage: 1 });
    expect(largeGraphic.baseTiers).toEqual({ cpu: 6, ram: 6, gpu: 5, storage: 5 });
    expect(largeGraphic.requiredTiers).toEqual({ cpu: 7, ram: 7, gpu: 8, storage: 6 });
    expect(aaaEngine.requiredTiers.cpu).toBeGreaterThan(aaaEngine.baseTiers.cpu);
    expect(aaaEngine.requiredTiers.storage).toBeGreaterThan(aaaEngine.baseTiers.storage);
  });

  it('cảnh báo theo từng staff, không để máy mạnh trong team che máy yếu và không tạo hard gate', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createProjectCompany(ctx, {
      weakSlots: [1],
      strongSlots: [0, 2],
      game: createLarge3DGame(),
    });

    const warnings = ctx.WorkstationService.getProjectHardwareWarnings(company, company.currentGame, [], [
      { id: 'Graphic', type: 'focus' },
    ]);

    expect(warnings.map((warning) => warning.slot)).toEqual([1]);
    expect(warnings[0].staffName).toBe('Dev yếu');
    expect(warnings[0].message).toContain('Dev yếu');
    expect(ctx.WorkstationService.canStartProject).toBeUndefined();
    expect(ctx.WorkstationService.canSelectFeature).toBeUndefined();
  });

  it('modifier per-staff giảm output và progress của staff dùng Workstation yếu', () => {
    const ctx = loadCharacterRuntime();
    const company = createProjectCompany(ctx, {
      weakSlots: [1],
      strongSlots: [0, 2],
      game: createLarge3DGame(),
    });
    ctx.GameManager.company = company;
    ctx.GameManager.currentFeature = { id: 'Graphic', type: 'focus', duration: 1000, progress: 0 };

    const weak = createCharacter(ctx, { id: 1, slot: 1, name: 'Dev yếu' });
    const strong = createCharacter(ctx, { id: 2, slot: 2, name: 'Dev mạnh' });

    weak._calcFeature();
    strong._calcFeature();

    expect(weak.currentFeature.d).toBeLessThan(strong.currentFeature.d);
    expect(weak.currentFeature.t).toBeLessThan(strong.currentFeature.t);
    expect(weak.currentFeature.r).toBeLessThan(strong.currentFeature.r);
    expect(strong.getWorkstationProjectStatus({ id: 'Graphic', type: 'focus' }).modifiers.outputFactor).toBeGreaterThan(1);
    expect(strong.getWorkstationProjectStatus({ id: 'Graphic', type: 'focus' }).modifiers.researchFactor).toBeGreaterThan(1);

    weak.currentFeature = createProgressFeature();
    strong.currentFeature = createProgressFeature();
    ctx.GameManager.currentFeature = { id: 'Graphic', type: 'focus', duration: 1000, progress: 0 };
    ctx.GameManager.gameTime = 500;

    weak._doWork(500);
    strong._doWork(500);

    expect(weak.currentFeature.progress).toBeLessThan(strong.currentFeature.progress);
    expect(strong.currentFeature.progress).toBeGreaterThan(0.5);
  });

  it('máy tier cao hơn tiếp tục tăng buff thay vì bị chặn ở mức đủ chuẩn', () => {
    const ctx = loadCharacterRuntime();
    const company = createProjectCompany(ctx, {
      weakSlots: [],
      strongSlots: [1],
      game: createLarge3DGame(),
    });
    company.workstations[2] = ctx.WorkstationService.createWorkstation(2, 'modern-studio-chassis', null, true);
    fillModernWorkstationParts(company.workstations[2]);
    company.staff.push({ id: 3, slot: 2, name: 'Dev cực mạnh' });
    ctx.GameManager.company = company;
    ctx.GameManager.currentFeature = { id: 'Graphic', type: 'focus', duration: 1000, progress: 0 };

    const strong = createCharacter(ctx, { id: 2, slot: 1, name: 'Dev mạnh' });
    const strongest = createCharacter(ctx, { id: 3, slot: 2, name: 'Dev cực mạnh' });
    const strongStatus = strong.getWorkstationProjectStatus({ id: 'Graphic', type: 'focus' });
    const strongestStatus = strongest.getWorkstationProjectStatus({ id: 'Graphic', type: 'focus' });

    expect(strongStatus.powerScore).toBeGreaterThan(0);
    expect(strongestStatus.powerScore).toBeGreaterThan(strongStatus.powerScore);
    expect(strongestStatus.modifiers.speedFactor).toBeGreaterThan(strongStatus.modifiers.speedFactor);
    expect(strongestStatus.modifiers.outputFactor).toBeGreaterThan(strongStatus.modifiers.outputFactor);
    expect(strongestStatus.modifiers.researchFactor).toBeGreaterThan(strongStatus.modifiers.researchFactor);
  });

  it('khe trống không tăng yêu cầu và dàn máy tối đa vẫn có trần hiệu suất và tỷ lệ sinh lỗi', () => {
    const ctx = loadWorkstationServiceRuntime();
    const service = ctx.WorkstationService;
    const company = createProjectCompany(ctx, { weakSlots: [0], strongSlots: [] });
    const staff = company.staff[0];
    const game = { gameSize: 'small', features: [] };
    const base = service.getStaffProjectHardwareStatus(company, staff, game);
    const chassis = service.getChassis('ai-mega-studio-chassis');
    company.workstations[0].chassisId = chassis.id;
    const emptySlots = service.getStaffProjectHardwareStatus(company, staff, game);
    expect(emptySlots.modifiers).toEqual(base.modifiers);
    expect(emptySlots.categoryStatus.gpu.requiredTier).toBe(base.categoryStatus.gpu.requiredTier);
    expect(emptySlots.categoryStatus.gpu.slotCount).toBeGreaterThan(base.categoryStatus.gpu.slotCount);

    for (const category of service.getPartCategories()) {
      const part = service.getAllParts().filter((item) => item.category === category)
        .sort((a, b) => b.tier - a.tier)[0];
      company.workstations[0].parts[category] = Array(chassis.slots[category]).fill(part.id);
    }
    const modifiers = service.getStaffProjectHardwareStatus(company, staff, game).modifiers;
    expect(modifiers.speedFactor).toBeCloseTo(1.2);
    expect(modifiers.outputFactor).toBeCloseTo(1.25);
    expect(modifiers.bugChanceMultiplier).toBeCloseTo(0.8);
  });

  it('bug pressure tăng vì Workstation yếu hoặc legacy outdated nhưng skill vẫn còn tác dụng', () => {
    const ctx = loadCharacterRuntime();
    const company = createProjectCompany(ctx, {
      weakSlots: [1, 3],
      strongSlots: [0, 2],
      game: createLarge3DGame(),
      randomValue: 0.1,
    });
    ctx.GameManager.company = company;
    ctx.GameManager.currentFeature = { id: 'Graphic', type: 'focus', duration: 1000, progress: 0 };

    const weak = createCharacter(ctx, { id: 1, slot: 1, name: 'Dev yếu' });
    const strong = createCharacter(ctx, { id: 2, slot: 2, name: 'Dev mạnh' });
    weak.currentFeature = createProgressFeature();
    strong.currentFeature = createProgressFeature();
    weak.spawnPoints = function(count, type) {
      this.spawnedTypes.push(type);
    };
    strong.spawnPoints = function(count, type) {
      this.spawnedTypes.push(type);
    };

    strong._chanceToSpawnRandombug(company, 0);
    expect(strong.spawnedTypes).toEqual([]);
    expect(company.currentGame.freeBugCount).toBe(0);

    weak._chanceToSpawnRandombug(company, 0);
    expect(weak.spawnedTypes).toEqual(['b']);
    expect(company.currentGame.freeBugCount).toBe(1);

    const junior = createCharacter(ctx, { id: 3, slot: 3, name: 'Junior', designFactor: 0.5 });
    const senior = createCharacter(ctx, { id: 4, slot: 3, name: 'Senior', designFactor: 1 });
    junior._calcFeature();
    senior._calcFeature();

    expect(senior.currentFeature.d).toBeGreaterThan(junior.currentFeature.d);
  });

  it('UI warning hiển thị risk Workstation nhưng không khóa nút tiếp tục', () => {
    const dom = createWarningDomHarness();
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/ui/develop/features.js'], {
      $: dom.$,
      jQuery: dom.$,
      GameManager: {
        uiSettings: {},
        addTickListener() {},
        company: null,
      },
      UI: {},
    });
    ctx.GameManager.company = createProjectCompany(ctx, {
      weakSlots: [1],
      strongSlots: [0, 2],
      game: createLarge3DGame(),
    });

    const warnings = ctx.UI.updateWorkstationProjectWarning(dom.container, ctx.GameManager.company.currentGame, [], [
      { id: 'Graphic', type: 'focus' },
    ]);

    expect(warnings).toHaveLength(1);
    expect(dom.warning.textValue).toContain('Dev yếu');
    expect(dom.warning.classes.has('showState')).toBe(true);
    expect(dom.okButton.classes.has('disabledButton')).toBe(false);
    expect(dom.okButton.handlers.click).toBeUndefined();
  });
});

function loadWorkstationServiceRuntime() {
  return loadRefactorRuntime(['src/domain/workstation/workstation-service.js'], {
    GameManager: { uiSettings: {} },
  });
}

function loadCharacterRuntime() {
  return loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/domain/models/character.js'], {
    GameManager: {
      uiSettings: {},
      gameTime: 0,
      SECONDS_PER_WEEK: 4,
      company: null,
      currentFeature: null,
      staffCountWorkingOnFeature() {
        return 1;
      },
      increaseSpawnedPoints() {},
    },
    General: {
      getD() {
        return 20;
      },
      getT() {
        return 20;
      },
      getR() {
        return 10;
      },
      getOptimalTeamSize() {
        return 1;
      },
      getEffectiveWorkload() {
        return 100;
      },
      getGameSizePointsFactor() {
        return 1;
      },
    },
    LevelCalculator: {
      getXpForLevel(level) {
        return level * 100;
      },
      getLevel() {
        return 5;
      },
      getLevelFractional() {
        return 5;
      },
    },
    SpawnedPointsSerializer: {
      load(item) {
        return item;
      },
      save(item) {
        return item;
      },
    },
    VisualsManager: {
      characterOverlays: [],
      getCharacterOverlay() {
        return {
          continueSitBack() {},
          spawnPoint() {},
          spawnBugRemovePoint() {},
          saveState() {
            return {};
          },
        };
      },
      removeStaff() {},
    },
    Missions: {},
    Training: {
      getAllTrainings() {
        return [];
      },
    },
    Tutorial: {
      needsAHoliday() {},
    },
    GameFlags: { G782: false, ghg6: false },
  });
}

function createProjectCompany(ctx, options) {
  const game = options.game || createLarge3DGame();
  const company = {
    currentLevel: 4,
    maxStaff: 7,
    cash: 1000000,
    cashLog: [],
    flags: {},
    currentGame: game,
    currentWeek: weekFromDate(25, 1, 1),
    staff: [
      { id: 0, slot: 0, name: 'Player' },
      { id: 1, slot: 1, name: 'Dev yếu' },
      { id: 2, slot: 2, name: 'Dev mạnh' },
    ],
    workstations: {},
    getRandom() {
      return options.randomValue === undefined ? 0.99 : options.randomValue;
    },
    getCurrentDate() {
      return dateFromWeek(this.currentWeek);
    },
    adjustCash(amount, label) {
      this.cash += amount;
      if (label) this.cashLog.push({ amount, label });
    },
  };

  const weakSlots = options.weakSlots || [];
  const strongSlots = options.strongSlots || [];
  for (let i = 0; i < weakSlots.length; i++) {
    company.workstations[weakSlots[i]] = ctx.WorkstationService.createWorkstation(weakSlots[i], 'basic-office-chassis', null, true);
  }
  for (let i = 0; i < strongSlots.length; i++) {
    company.workstations[strongSlots[i]] = ctx.WorkstationService.createWorkstation(strongSlots[i], 'indie-pro-chassis', null, true);
    fillStrongWorkstationParts(company.workstations[strongSlots[i]]);
  }
  for (let i = 0; i < company.staff.length; i++) {
    const slot = company.staff[i].slot;
    if (!company.workstations[slot]) {
      company.workstations[slot] = ctx.WorkstationService.createWorkstation(slot, 'indie-pro-chassis', null, true);
      fillStrongWorkstationParts(company.workstations[slot]);
    }
  }

  return company;
}

function fillStrongWorkstationParts(workstation) {
  workstation.parts = {
    cpu: ['cpu-core-i7-920', 'cpu-core-i7-920'],
    ram: ['ram-4gb-ddr3-1333', 'ram-4gb-ddr3-1333', 'ram-4gb-ddr3-1333'],
    gpu: ['gpu-geforce-gtx-680', 'gpu-geforce-gtx-680'],
    storage: ['storage-512gb-ssd', 'storage-512gb-ssd'],
  };
}

function fillModernWorkstationParts(workstation) {
  workstation.parts = {
    cpu: ['cpu-ryzen-9-5900x', 'cpu-ryzen-9-5900x'],
    ram: ['ram-32gb-ddr4-3600', 'ram-32gb-ddr4-3600', 'ram-32gb-ddr4-3600', 'ram-32gb-ddr4-3600'],
    gpu: ['gpu-geforce-rtx-3080', 'gpu-geforce-rtx-3080', 'gpu-geforce-rtx-3080'],
    storage: ['storage-4tb-nvme', 'storage-4tb-nvme', 'storage-4tb-nvme'],
  };
}

function createLarge3DGame() {
  return {
    title: 'Large 3D Game',
    gameSize: 'large',
    features: [{ id: '3D Graphics V5', category: 'Graphic', v: 10 }],
    flags: { staffContribution: {}, devTime: 0 },
    freeBugCount: 0,
    bugs: 0,
    hypePoints: 0,
  };
}

function createCharacter(ctx, options) {
  const character = new ctx.Character({
    id: options.id,
    name: options.name,
    slot: options.slot,
    dF: options.designFactor === undefined ? 1 : options.designFactor,
    tF: options.technologyFactor === undefined ? 1 : options.technologyFactor,
    speedF: 1,
    qualityF: 1,
    researchF: 1,
    salary: 0,
    efficiency: 1,
    state: ctx.CharacterState.Working,
    working: true,
    flags: {},
    spawnedPoints: [],
  });
  character.currentAnimation = 'typing';
  character.spawnedTypes = [];
  character.spawnPoints = function(count, type) {
    for (let i = 0; i < count; i++) this.spawnedTypes.push(type);
  };
  return character;
}

function createProgressFeature() {
  return {
    id: 'Graphic',
    type: 'focus',
    d: 0,
    t: 0,
    r: 0,
    currentD: 0,
    currentT: 0,
    currentR: 0,
    currentDf: 0,
    currentTf: 0,
    currentRf: 0,
    duration: 1000,
    progress: 0,
    startTime: 0,
  };
}

function weekFromDate(year, month, week) {
  return 48 * (year - 1) + 4 * (month - 1) + (week - 1);
}

function dateFromWeek(week) {
  const year = Math.floor(week / 48) + 1;
  const yearWeek = week % 48;
  return {
    year,
    month: Math.floor(yearWeek / 4) + 1,
    week: (yearWeek % 4) + 1,
  };
}

function createWarningDomHarness() {
  const warning = createElement(['workstationProjectWarning']);
  const okButton = createElement(['okButton', 'selectorButton']);
  const container = {
    find(selector) {
      if (selector === '.workstationProjectWarning') return wrap([warning]);
      if (selector === '.okButton') return wrap([okButton]);
      return wrap([]);
    },
  };

  function $(input) {
    if (input === '.simplemodal-data') return container;
    return wrap([]);
  }

  return { $, container, warning, okButton };
}

function createElement(classes) {
  return {
    classes: new Set(classes || []),
    handlers: {},
    textValue: '',
  };
}

function wrap(elements) {
  return {
    length: elements.length,
    text(value) {
      if (value === undefined) return elements[0] ? elements[0].textValue : '';
      elements.forEach((element) => {
        element.textValue = String(value);
      });
      return this;
    },
    addClass(className) {
      elements.forEach((element) => element.classes.add(className));
      return this;
    },
    removeClass(className) {
      elements.forEach((element) => element.classes.delete(className));
      return this;
    },
    find(selector) {
      return selector === '.workstationProjectWarning' ? wrap(elements.filter((element) => element.classes.has('workstationProjectWarning'))) : wrap([]);
    },
  };
}
