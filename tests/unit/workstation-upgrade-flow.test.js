import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Nâng cấp linh kiện Workstation', () => {
  it('nâng từng category bằng net cost sau resale và không tạo loose part inventory', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 1000000 });

    const upgrades = [
      ['cpu', 'cpu-286-12', 35000],
      ['ram', 'ram-2mb-simm', 25000],
      ['gpu', 'gpu-vga-256kb', 30000],
      ['storage', 'storage-80mb-hdd', 22000],
    ];

    upgrades.forEach(([category, partId, netCost]) => {
      const beforeCash = company.cash;
      const result = ctx.WorkstationService.upgradePart(company, 1, category, partId, 0);

      expect(result).toMatchObject({
        ok: true,
        category,
        netCost,
        resaleValue: 0,
      });
      expect(company.cash).toBe(beforeCash - netCost);
      expect(company.workstations[1].parts[category][0]).toBe(partId);
    });

    expect(company.cashLog.map((entry) => entry.label)).toEqual([
      'Workstation upgrade: Intel 80286 12 MHz',
      'Workstation upgrade: 2 MB SIMM RAM',
      'Workstation upgrade: VGA 256 KB',
      'Workstation upgrade: 80 MB HDD',
    ]);
    expect(company.parts).toBeUndefined();
    expect(company.partInventory).toBeUndefined();
    expect(company.workstationParts).toBeUndefined();
  });

  it('tính net cost bằng giá part mới trừ resale part cũ', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 1000000, currentWeek: weekFromDate(8, 1, 1) });
    company.workstations[1] = createSavedWorkstation(1, 'occupied', 'pro-office-chassis');
    company.workstations[1].parts.cpu[0] = 'cpu-486dx-66';
    company.workstations[1].partCostBasis = { cpu: [60000], ram: [0, 0], gpu: [0], storage: [0] };

    const preview = ctx.WorkstationService.canUpgradePart(company, 1, 'cpu', 'cpu-pentium-100', 0);
    expect(preview).toMatchObject({
      ok: true,
      newCost: 110000,
      resaleValue: 30000,
      netCost: 80000,
    });

    const result = ctx.WorkstationService.upgradePart(company, 1, 'cpu', 'cpu-pentium-100', 0);
    expect(result).toMatchObject({ ok: true, netCost: 80000, resaleValue: 30000 });
    expect(company.cash).toBe(920000);
    expect(company.workstations[1].parts.cpu[0]).toBe('cpu-pentium-100');
  });

  it('tab All nâng cùng một linh kiện vào mọi slot trống hoặc thấp tier trong category', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ currentLevel: 3, maxStaff: 5, cash: 1000000, currentWeek: weekFromDate(15, 1, 1) });
    company.workstations[1] = createSavedWorkstation(1, 'occupied', 'internet-era-chassis');
    company.workstations[1].parts.gpu = ['gpu-radeon-9700-pro', null];
    company.workstations[1].partCostBasis = { cpu: [0], ram: [0, 0], gpu: [340000, 0], storage: [0] };

    const preview = ctx.WorkstationService.canUpgradeAllParts(company, 1, 'gpu', 'gpu-radeon-9700-pro');
    expect(preview).toMatchObject({
      ok: true,
      newCost: 340000,
      resaleValue: 0,
      netCost: 340000,
    });
    expect(preview.operations.map((operation) => operation.partIndex)).toEqual([1]);

    const result = ctx.WorkstationService.upgradeAllParts(company, 1, 'gpu', 'gpu-radeon-9700-pro');
    expect(result.ok).toBe(true);
    expect(company.cash).toBe(660000);
    expect(company.workstations[1].parts.gpu).toEqual(['gpu-radeon-9700-pro', 'gpu-radeon-9700-pro']);
    expect(company.cashLog.map((entry) => entry.label)).toEqual(['Workstation upgrade: ATI Radeon 9700 Pro']);
  });

  it('nâng cấp nhanh preview rồi thay mọi slot bằng linh kiện active tier mới nhất của chassis', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ currentLevel: 3, maxStaff: 5, cash: 2000000, currentWeek: weekFromDate(15, 1, 1) });
    company.workstations[1] = createSavedWorkstation(1, 'occupied', 'internet-era-chassis');

    const preview = ctx.WorkstationService.canQuickUpgradeParts(company, 1);
    expect(preview).toMatchObject({
      ok: true,
      newCost: 1770000,
      resaleValue: 0,
      netCost: 1770000,
    });
    expect(preview.operations).toHaveLength(6);

    const result = ctx.WorkstationService.quickUpgradeParts(company, 1);
    expect(result.ok).toBe(true);
    expect(company.cash).toBe(230000);
    expect(company.workstations[1].parts).toMatchObject({
      cpu: ['cpu-athlon-1ghz'],
      ram: ['ram-512mb-kingston-pc133', 'ram-512mb-kingston-pc133'],
      gpu: ['gpu-radeon-9700-pro', 'gpu-radeon-9700-pro'],
      storage: ['storage-80gb-ide'],
    });
    expect(company.cashLog.map((entry) => entry.label)).toEqual(['Workstation quick upgrade']);
  });

  it('chặn thiếu tiền, sai category, downgrade và same part', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 34999 });

    expect(ctx.WorkstationService.upgradePart(company, 1, 'cpu', 'cpu-286-12', 0)).toMatchObject({
      ok: false,
      reason: 'not-enough-cash',
      netCost: 35000,
    });
    expect(company.workstations[1].parts.cpu[0]).toBe('cpu-basic-1');
    expect(company.cash).toBe(34999);
    expect(company.cashLog).toEqual([]);

    company.cash = 1000000;
    expect(ctx.WorkstationService.canUpgradePart(company, 1, 'cpu', 'ram-8mb-fastpage', 0)).toMatchObject({
      ok: false,
      reason: 'invalid-part',
    });
    expect(ctx.WorkstationService.canUpgradePart(company, 1, 'cpu', 'cpu-basic-1', 0)).toMatchObject({
      ok: false,
      reason: 'same-part',
    });
    ctx.WorkstationService.upgradePart(company, 1, 'cpu', 'cpu-286-12', 0);
    expect(ctx.WorkstationService.canUpgradePart(company, 1, 'cpu', 'cpu-basic-1', 0)).toMatchObject({
      ok: false,
      reason: 'not-upgrade',
    });
  });

  it('save/load sau upgrade giữ đúng part mới', () => {
    const ctx = loadWorkstationRuntime();
    const save = createCompanySaveFixture();
    save.currentWeek = weekFromDate(8, 1, 1);
    save.workstations = {
      0: createSavedWorkstation(0, 'occupied'),
      1: createSavedWorkstation(1, 'occupied', 'pro-office-chassis'),
    };

    const loaded = ctx.Company.load(save);
    const upgrade = ctx.WorkstationService.upgradePart(loaded, 1, 'gpu', 'gpu-voodoo-1', 0);
    expect(upgrade.ok).toBe(true);

    const reloaded = ctx.Company.load(loaded.save());
    expect(reloaded.workstations[1].parts.gpu[0]).toBe('gpu-voodoo-1');
  });

  it('đổi Chassis từng Workstation, trừ net cost sau resale khung và giữ part hợp lệ', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 1000000, currentWeek: weekFromDate(8, 1, 1) });
    company.workstations[1].chassisCostBasis = 120000;
    company.workstations[1].parts.cpu[0] = 'cpu-286-12';
    company.workstations[1].partCostBasis = { cpu: [35000], ram: [0], gpu: [0], storage: [0] };

    const preview = ctx.WorkstationService.canChangeChassis(company, 1, 'pro-office-chassis');
    expect(preview).toMatchObject({
      ok: true,
      newCost: 300000,
      resaleValue: 60000,
      netCost: 240000,
    });

    const result = ctx.WorkstationService.changeChassis(company, 1, 'pro-office-chassis');
    expect(result).toMatchObject({ ok: true, netCost: 240000 });
    expect(company.cash).toBe(760000);
    expect(company.cashLog.map((entry) => entry.label)).toEqual([
      'Workstation chassis: Pro Office Chassis',
    ]);
    expect(company.workstations[1]).toMatchObject({
      chassisId: 'pro-office-chassis',
      parts: {
        cpu: ['cpu-286-12'],
        ram: ['ram-basic-1', null],
        gpu: ['gpu-basic-1'],
        storage: ['storage-basic-1'],
      },
    });
  });

  it('chặn đổi Chassis khi thiếu tiền, cùng Chassis hoặc downgrade', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 239999, currentWeek: weekFromDate(8, 1, 1) });
    company.workstations[1].chassisCostBasis = 120000;

    expect(ctx.WorkstationService.canChangeChassis(company, 1, 'balanced-office-chassis')).toMatchObject({
      ok: false,
      reason: 'same-chassis',
    });
    expect(ctx.WorkstationService.changeChassis(company, 1, 'pro-office-chassis')).toMatchObject({
      ok: false,
      reason: 'not-enough-cash',
      netCost: 240000,
    });

    company.cash = 1000000;
    ctx.WorkstationService.changeChassis(company, 1, 'pro-office-chassis');
    expect(ctx.WorkstationService.canChangeChassis(company, 1, 'basic-office-chassis')).toMatchObject({
      ok: false,
      reason: 'downgrade-chassis',
    });
  });

  it('hiển thị đủ nhóm linh kiện với icon TAG và nâng cấp được linh kiện đã chọn', () => {
    const dom = createWorkstationModalDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/ui/company/staff.js'], {
      ...createStaffUiGlobals(dom, calls),
    });
    ctx.GameManager.company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 35000 });

    ctx.UI.showWorkstationWindow(1);

    expect(dom.findAll('.workstationPartCategory').length).toBe(4);
    expect(dom.findAll('.workstationPartIcon').map((icon) => icon.attrs.src)).toEqual([
      './tag-ui/Img/SVG/tag-workstation-cpu.svg',
      './tag-ui/Img/SVG/tag-workstation-memory.svg',
      './tag-ui/Img/SVG/tag-workstation-gpu.svg',
      './tag-ui/Img/SVG/tag-workstation-storage.svg',
    ]);
    expect(dom.findAll('.workstationCurrentPart').map((entry) => entry.textValue)).toEqual([
      'CPU #1: Basic CPU',
      'RAM #1: Basic RAM',
      'GPU #1: Basic GPU',
      'Storage #1: Basic Storage',
    ]);

    const cpuUpgrade = dom.findAll('.workstationUpgradeItem')[0];
    cpuUpgrade.handlers.click();
    expect(dom.findOne('.windowCostLabel').textValue).toBe('New: 35K | No resale | Net: 35K');
    dom.findOne('.okButton').handlers.click();

    expect(ctx.GameManager.company.cash).toBe(0);
    expect(ctx.GameManager.company.workstations[1].parts.cpu[0]).toBe('cpu-286-12');
    expect(dom.findOne('.windowCostLabel').textValue).toBe('Upgraded');
    expect(dom.findAll('.workstationCurrentPart')[0].textValue).toBe('CPU #1: Intel 80286 12 MHz');
  });

  it('smoke UI: nâng linh kiện dùng tab category/vendor và sắp theo tier tăng dần', () => {
    const dom = createWorkstationModalDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/ui/company/staff.js'], {
      ...createStaffUiGlobals(dom, calls),
    });
    ctx.GameManager.company = createCompany({ currentLevel: 3, maxStaff: 5, cash: 1000000, currentWeek: weekFromDate(15, 1, 1) });
    ctx.GameManager.company.workstations[1] = createSavedWorkstation(1, 'occupied', 'internet-era-chassis');

    ctx.UI.showWorkstationWindow(1);

    expect(dom.findAll('.workstationCategoryTab').map((entry) => entry.textValue)).toEqual(['CPU', 'RAM', 'GPU', 'Storage']);
    expect(dom.findAll('.workstationVendorTab').map((entry) => entry.textValue)).toEqual(['All', 'AMD', 'Intel']);
    expect(dom.findAll('.workstationUpgradeItem').map((entry) => entry.data.partId)).toEqual([
      'cpu-pentium-iii-600',
      'cpu-athlon-1ghz',
    ]);

    dom.findAll('.workstationCategoryTab')[2].handlers.click();
    expect(dom.findAll('.workstationSlotTab').map((entry) => entry.textValue)).toEqual(['All', '#1', '#2']);
    expect(dom.findAll('.workstationVendorTab').map((entry) => entry.textValue)).toEqual(['All', 'AMD/ATI']);
    expect(dom.findAll('.workstationUpgradeItem').map((entry) => entry.data.partId)).toEqual([
      'gpu-radeon-7500',
      'gpu-radeon-9700-pro',
    ]);

    dom.findAll('.workstationVendorTab')[1].handlers.click();
    expect(dom.findAll('.workstationUpgradeItem').map((entry) => entry.data.partId)).toEqual([
      'gpu-radeon-7500',
      'gpu-radeon-9700-pro',
    ]);
  });

  it('smoke UI: dùng dialog Chassis riêng khi đổi Workstation', () => {
    const dom = createWorkstationModalDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/ui/company/staff.js'], {
      ...createStaffUiGlobals(dom, calls),
    });
    ctx.GameManager.company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 300000, currentWeek: weekFromDate(8, 1, 1) });
    ctx.GameManager.company.workstations[1].chassisCostBasis = 120000;

    ctx.UI.showWorkstationWindow(1);

    expect(dom.findOne('.workstation' + 'UpgradeAllButton')).toBeUndefined();
    expect(dom.findOne('.workstationChangeChassisButton').textValue).toBe('Change Chassis');

    dom.findOne('.workstationChangeChassisButton').handlers.click();
    expect(calls).toContainEqual(['close']);
    expect(calls).toContainEqual(['modal', '#buyWorkstationDialog']);
    expect(dom.findOne('.buyWindowTitle').textValue).toBe('Change Workstation Chassis');
    expect(dom.findAll('.workstationPresetItem').map((entry) => entry.data.chassisId)).toEqual(['pro-office-chassis']);
    expect(dom.findOne('.buyWindowCostLabel').textValue).toBe('New: 300K | Resale: 60K | Net: 240K');

    dom.findOne('.buyOkButton').handlers.click();

    expect(ctx.GameManager.company.cash).toBe(60000);
    expect(ctx.GameManager.company.workstations[1].chassisId).toBe('pro-office-chassis');
    expect(calls).toContainEqual(['modal', '#workstationDialog']);
  });

  it('smoke UI: thiếu tiền làm đỏ net cost và từ chối upgrade rõ ràng', () => {
    const dom = createWorkstationModalDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/ui/company/staff.js'], {
      ...createStaffUiGlobals(dom, calls),
    });
    ctx.GameManager.company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 34999 });

    ctx.UI.showWorkstationWindow(1);
    dom.findAll('.workstationUpgradeItem')[0].handlers.click();
    dom.findOne('.okButton').handlers.click();

    expect(dom.findOne('.windowCostLabel').textValue).toBe('New: 35K | No resale | Net: 35K');
    expect(dom.findOne('.windowCostLabel').classes.has('red')).toBe(true);
    expect(dom.findOne('.okButtonWrapper').effectLog).toEqual([
      ['shake', { times: 2, distance: 5 }, 50],
    ]);
    expect(ctx.GameManager.company.workstations[1].parts.cpu[0]).toBe('cpu-basic-1');
    expect(ctx.GameManager.company.cash).toBe(34999);
  });
});

function loadWorkstationServiceRuntime() {
  return loadRefactorRuntime(['src/domain/workstation/workstation-service.js'], {
    GameManager: { uiSettings: {} },
  });
}

function loadWorkstationRuntime() {
  return loadRefactorRuntime(
    [
      'src/domain/models/booth.js',
      'src/domain/workstation/workstation-service.js',
      'src/domain/models/character.js',
      'src/domain/models/company.js',
    ],
    createRuntimeGlobals()
  );
}

function createCompany(options) {
  const activeNotifications = [];
  activeNotifications.insertAt = function insertAt(index, item) {
    this.splice(index, 0, item);
  };
  const staff = [{ id: 0, slot: 0 }, { id: 7, slot: 1 }];
  staff.remove = function remove(item) {
    const index = this.indexOf(item);
    if (index >= 0) this.splice(index, 1);
    return this;
  };
  const currentWeek = options.currentWeek != null ? options.currentWeek : weekFromDate(2, 1, 1);
  return {
    currentLevel: options.currentLevel,
    maxStaff: options.maxStaff,
    cash: options.cash,
    cashLog: [],
    flags: {},
    staff,
    activeNotifications,
    workstations: {
      0: createSavedWorkstation(0, 'occupied'),
      1: createSavedWorkstation(1, 'occupied', 'balanced-office-chassis'),
    },
    currentWeek,
    adjustCash(amount, label) {
      this.cash += amount;
      if (label) this.cashLog.push({ amount, label });
    },
    getCurrentDate() {
      return dateFromWeek(currentWeek);
    },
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
    week: yearWeek % 4 + 1,
  };
}

function createStaffUiGlobals(dom, calls) {
  return {
    $: dom.$,
    jQuery: dom.$,
    GameManager: {
      uiSettings: {},
      addTickListener() {},
      company: null,
    },
    UI: {
      isStaffSearchInProgress() {
        return false;
      },
      getShortNumberString(value) {
        return value >= 1000 ? Math.round(value / 1000) + 'K' : String(value);
      },
      maxFont(_weight, element, _size, text) {
        if (text !== undefined) element.text(text);
      },
      showModalContent(selector, options) {
        if (dom.setActiveModal) dom.setActiveModal(selector);
        calls.push(['modal', selector]);
        if (options && options.onOpen) options.onOpen();
      },
      closeModal() {
        calls.push(['close']);
        if (arguments[0]) arguments[0]();
      },
    },
    VisualsManager: {
      addComputer(slot) {
        calls.push(['addComputer', slot]);
      },
      refreshHiringButtons() {
        calls.push(['refreshHiringButtons']);
      },
    },
    Tutorial: {
      hiringStaff() {},
    },
    Notification: function Notification() {},
    MersenneTwister: function MersenneTwister() {},
    TechTycoon: {
      eventKeys: { gameplay: {} },
      fire() {},
    },
  };
}

function createRuntimeGlobals() {
  return {
    PlatformShim: {
      getUserName() {
        return 'Player';
      },
    },
    GameManager: {
      getGUID() {
        return 'guid';
      },
      company: { currentLevel: 1 },
    },
    GameFlags: { ghg6: false },
    LevelCalculator: {
      getXpForLevel(level) {
        return level * 100;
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
    Notification: {
      load(item) {
        return {
          save() {
            return item;
          },
        };
      },
    },
    PlatformsSerializer: serializerById(),
    TopicsSerializer: serializerById(),
    EngineSerializer: serializerById(),
    EnginePartsSerializer: serializerById(),
    FeatureSerializer: serializerById(),
    Research: {
      bigProjects: [{ id: 'BigProject' }],
      getAllItems() {
        return [{ id: 'FeatureA' }, { id: 'SpecialA' }, { id: 'CustomEngine' }];
      },
    },
    Game: {
      load(data) {
        return data
          ? {
              title: data.title,
              save() {
                return data;
              },
            }
          : null;
      },
    },
    VisualsManager: {
      getCharacterOverlay(staffMember) {
        return {
          saveState() {
            return { owner: staffMember.id };
          },
        };
      },
    },
  };
}

function serializerById() {
  return {
    load(item) {
      return item;
    },
    save(item) {
      return item;
    },
  };
}

function createCompanySaveFixture() {
  return {
    uid: 'uid',
    name: 'Loaded Studio',
    timePlayed: 0,
    slot: 1,
    cash: 1000000,
    cashLog: [],
    fans: 0,
    fansChange: 0,
    flags: {},
    conferenceStandFactor: null,
    notifications: [],
    activeNotifications: [],
    sidebarNotifications: [],
    licencedPlatforms: [],
    availablePlatforms: [],
    staff: [createStaffSave(0, 'Player', 0), createStaffSave(5, 'Dev', 1)],
    maxStaff: 2,
    currentWeek: 10,
    topics: [],
    tutorialMessagesShown: [],
    triggerNotificationsShown: [],
    researchPoints: 0,
    researchEnabled: false,
    trainingEnabled: false,
    availableResearch: [],
    researchCompleted: [],
    engines: [],
    engineParts: [],
    specialItems: [],
    features: [],
    topScoreAchievements: 0,
    lastTopScore: 0,
    lastTopScoreIncrease: 0,
    scheduledStoriesShown: [],
    currentLevel: 2,
    currentGame: null,
    gameLog: [],
    trashedGames: [],
    conferenceHype: 0,
    seed: 1,
    randomCalled: 0,
    knowledge: {},
    eventTriggerCounts: {},
    mods: [],
  };
}

function createStaffSave(id, name, slot) {
  return {
    id,
    name,
    dF: 0.5,
    tF: 0.5,
    speedF: 0.5,
    qualityF: 0.5,
    researchF: 0.5,
    salary: id === 0 ? 0 : 100,
    slot,
    working: false,
    state: 'Idle',
    flags: {},
    spawnedPoints: [],
  };
}

function createSavedWorkstation(slot, state, chassisId) {
  return {
    slot,
    chassisId: chassisId || 'basic-office-chassis',
    parts: {
      cpu: ['cpu-basic-1'],
      ram: ['ram-basic-1'],
      gpu: ['gpu-basic-1'],
      storage: ['storage-basic-1'],
    },
    occupied: state === 'occupied',
    state,
  };
}

function createWorkstationModalDomHarness() {
  const dialog = createElement('div', []);
  const title = createElement('div', ['windowTitle']);
  const slotLabel = createElement('div', ['workstationSlotLabel']);
  const costLabel = createElement('div', ['windowCostLabel']);
  const list = createElement('div', ['workstationPartList']);
  const okWrapper = createElement('div', ['okButtonWrapper']);
  const okButton = createElement('div', ['okButton']);
  okWrapper.effectLog = [];
  dialog.children.push(title, slotLabel, costLabel, list, okWrapper);
  title.parent = dialog;
  slotLabel.parent = dialog;
  costLabel.parent = dialog;
  list.parent = dialog;
  okWrapper.parent = dialog;
  okWrapper.children.push(okButton);
  okButton.parent = okWrapper;
  const buyDialog = createElement('div', []);
  const buyTitle = createElement('div', ['windowTitle', 'buyWindowTitle']);
  const buyCostLabel = createElement('div', ['windowCostLabel', 'buyWindowCostLabel']);
  const buyList = createElement('div', ['workstationPresetList']);
  const buyOkWrapper = createElement('div', ['okButtonWrapper']);
  const buyOkButton = createElement('div', ['okButton', 'buyOkButton']);
  buyOkWrapper.effectLog = [];
  buyDialog.children.push(buyTitle, buyCostLabel, buyList, buyOkWrapper);
  buyTitle.parent = buyDialog;
  buyCostLabel.parent = buyDialog;
  buyList.parent = buyDialog;
  buyOkWrapper.parent = buyDialog;
  buyOkWrapper.children.push(buyOkButton);
  buyOkButton.parent = buyOkWrapper;
  const elementsById = {
    workstationDialog: dialog,
    buyWorkstationDialog: buyDialog,
    findStaffDialog: createElement('div', []),
  };
  let simpleModal = dialog;

  function $(input) {
    if (input && input.__wrapper) return input;
    if (input && input.__element) return wrap([input]);
    if (typeof input === 'string' && input.charAt(0) === '<') return wrap([parseGenericHtml(input)]);
    if (input === '.simplemodal-data') return wrap([simpleModal]);
    if (typeof input === 'string' && input.charAt(0) === '#') return wrap([elementsById[input.slice(1)] || createElement('div', [input.slice(1)])]);
    return wrap([]);
  }

  function findOne(selector) {
    return findAll([dialog, buyDialog], selector)[0];
  }

  function findAllInDialog(selector) {
    return findAll([dialog, buyDialog], selector);
  }

  function setActiveModal(selector) {
    if (selector && selector.charAt(0) === '#') simpleModal = elementsById[selector.slice(1)] || simpleModal;
  }

  return { $, findOne, findAll: findAllInDialog, setActiveModal };
}

function wrap(elements) {
  const api = {
    __wrapper: true,
    length: elements.length,
    0: elements[0],
    find(selector) {
      return wrap(findAll(elements, selector));
    },
    remove() {
      elements.forEach((element) => {
        if (element.parent) element.parent.children = element.parent.children.filter((child) => child !== element);
      });
      return this;
    },
    append(child) {
      const children = child && child.__wrapper ? child.__elements : [child];
      elements.forEach((element) => {
        children.forEach((entry) => {
          entry.parent = element;
          element.children.push(entry);
        });
      });
      return this;
    },
    attr(key, value) {
      if (!elements[0]) return value === undefined ? undefined : this;
      if (value === undefined) return elements[0].attrs[key];
      elements.forEach((element) => {
        element.attrs[key] = value;
      });
      return this;
    },
    text(value) {
      if (value === undefined) return elements[0] ? elements[0].textValue : '';
      elements.forEach((element) => {
        element.textValue = String(value);
      });
      return this;
    },
    empty() {
      elements.forEach((element) => {
        element.children = [];
      });
      return this;
    },
    data(key, value) {
      if (!elements[0]) return value === undefined ? undefined : this;
      if (value === undefined) return elements[0].data[key];
      elements.forEach((element) => {
        element.data[key] = value;
      });
      return this;
    },
    each(callback) {
      elements.forEach((element, index) => {
        callback.call(element, index, element);
      });
      return this;
    },
    effect(name, options, duration) {
      elements.forEach((element) => {
        if (element.effectLog) element.effectLog.push([name, options, duration]);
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
    toggleClass(className, enabled) {
      elements.forEach((element) => {
        if (enabled) element.classes.add(className);
        else element.classes.delete(className);
      });
      return this;
    },
    hasClass(className) {
      return elements[0] ? elements[0].classes.has(className) : false;
    },
    clickExcl(handler) {
      elements.forEach((element) => {
        element.handlers.click = handler;
      });
      return this;
    },
    unbind(eventName) {
      elements.forEach((element) => {
        if (!eventName || eventName === 'click') delete element.handlers.click;
      });
      return this;
    },
  };
  api.__elements = elements;
  return api;
}

function parseGenericHtml(html) {
  const tagMatch = /^<([a-z0-9]+)/i.exec(html);
  const element = createElement(tagMatch ? tagMatch[1] : 'div', parseClassList(html));
  const text = html.replace(/<[^>]+>/g, '');
  if (text) element.textValue = text;
  return element;
}

function parseClassList(html) {
  const match = /class="([^"]+)"/.exec(html);
  return match ? match[1].split(/\s+/) : [];
}

function createElement(tag, classes) {
  return {
    __element: true,
    tag,
    classes: new Set(classes || []),
    children: [],
    handlers: {},
    styles: {},
    attrs: {},
    data: {},
    effectLog: null,
    textValue: '',
    parent: null,
  };
}

function findAll(elements, selector) {
  const className = selector.charAt(0) === '.' ? selector.slice(1) : selector;
  const result = [];
  function visit(element) {
    if (!element) return;
    if (element.classes.has(className)) result.push(element);
    element.children.forEach(visit);
  }
  elements.forEach(visit);
  return result;
}
