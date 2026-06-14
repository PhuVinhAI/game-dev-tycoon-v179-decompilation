import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Flow mua Workstation trước khi tuyển nhân viên', () => {
  it('giữ gate Staff Management và giới hạn slot theo level văn phòng', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ currentLevel: 2, maxStaff: 1, cash: 100000 });

    expect(ctx.WorkstationService.canPurchaseChassisForSlot(company, 1, 'basic-office-chassis')).toMatchObject({
      ok: false,
      reason: 'staff-management-locked',
    });

    company.maxStaff = 5;
    expect(ctx.WorkstationService.isStaffSlotAllowed(company, 1)).toBe(true);
    expect(ctx.WorkstationService.isStaffSlotAllowed(company, 4)).toBe(true);
    expect(ctx.WorkstationService.isStaffSlotAllowed(company, 5)).toBe(false);

    company.currentLevel = 3;
    expect(ctx.WorkstationService.isStaffSlotAllowed(company, 4)).toBe(true);
    expect(ctx.WorkstationService.isStaffSlotAllowed(company, 5)).toBe(false);

    company.currentLevel = 4;
    expect(ctx.WorkstationService.isStaffSlotAllowed(company, 6)).toBe(true);
    expect(ctx.WorkstationService.isStaffSlotAllowed(company, 7)).toBe(false);
  });

  it('mua Chassis trừ tiền, ghi cash log và chặn khi thiếu tiền hoặc đang tìm staff cùng slot', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 60000 });

    const result = ctx.WorkstationService.purchaseChassisForSlot(company, 1, 'basic-office-chassis');

    expect(result.ok).toBe(true);
    expect(company.cash).toBe(10000);
    expect(company.cashLog).toEqual([{ amount: -50000, label: 'Workstation' }]);
    expect(company.workstations[1]).toMatchObject({
      slot: 1,
      chassisId: 'basic-office-chassis',
      occupied: false,
      state: 'vacant',
    });

    const poorCompany = createCompany({ currentLevel: 2, maxStaff: 5, cash: 49999 });
    expect(ctx.WorkstationService.purchaseChassisForSlot(poorCompany, 1, 'basic-office-chassis')).toMatchObject({
      ok: false,
      reason: 'not-enough-cash',
    });
    expect(poorCompany.workstations[1]).toBeUndefined();

    ctx.GameManager.uiSettings.findStaffData = { slot: 2 };
    const searchingCompany = createCompany({ currentLevel: 2, maxStaff: 5, cash: 100000 });
    expect(ctx.WorkstationService.canPurchaseChassisForSlot(searchingCompany, 2, 'basic-office-chassis')).toMatchObject({
      ok: false,
      reason: 'staff-search-running',
    });
  });

  it('smoke UI: nút slot trống đổi từ mua Workstation sang tuyển nhân viên và có nút xem Workstation sau khi mua', () => {
    const dom = createDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/visuals/visuals-manager.js'], {
      ...createVisualGlobals(dom, calls),
    });

    ctx.GameManager.company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 100000 });
    ctx.VisualsManager.refreshHiringButtons();

    let button = dom.findOne('.hireStaffButtonBase');
    expect(dom.findOne('.hireButtonLabel').textValue).toBe('Buy Workstation');
    button.handlers.click();
    expect(calls).toContainEqual(['buy', 1]);

    ctx.WorkstationService.purchaseChassisForSlot(ctx.GameManager.company, 1, 'basic-office-chassis');
    ctx.VisualsManager.refreshHiringButtons();

    button = dom.findOne('.hireStaffButtonBase');
    expect(dom.findOne('.hireButtonLabel').textValue).toBe('Fill Position');
    button.handlers.click();
    expect(calls).toContainEqual(['find', 1]);
    dom.findOne('.viewWorkstationButton').handlers.click({ stopPropagation() {} });
    expect(calls).toContainEqual(['workstation', 1]);
  });

  it('smoke UI: staff search đang chạy khóa action slot tương ứng', () => {
    const dom = createDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/visuals/visuals-manager.js'], {
      ...createVisualGlobals(dom, calls),
    });
    ctx.GameManager.company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 100000 });
    ctx.GameManager.uiSettings.findStaffData = { slot: 1, startWeek: 0, targetWeek: 2 };

    ctx.VisualsManager.refreshHiringButtons();

    const button = dom.findOne('.hireStaffButtonBase');
    expect(dom.findOne('.hireButtonLabel').textValue).toBe('Searching...');
    expect(button.handlers.click).toBeUndefined();
    expect(button.classes.has('buyWorkstationButton')).toBe(false);
  });

  it('smoke UI: slot trống level 4 có thể tới slot 6', () => {
    const dom = createDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/visuals/visuals-manager.js'], {
      ...createVisualGlobals(dom, calls),
    });
    ctx.GameManager.company = createCompany({ currentLevel: 4, maxStaff: 7, cash: 100000 });
    ctx.GameManager.company.staff.push({ id: 1, slot: 1 }, { id: 2, slot: 2 }, { id: 3, slot: 3 }, { id: 4, slot: 4 }, { id: 5, slot: 5 });

    ctx.VisualsManager.refreshHiringButtons();
    dom.findOne('.hireStaffButtonBase').handlers.click();

    expect(calls).toContainEqual(['buy', 6]);
  });

  it('smoke UI: khi chưa học Staff Management vẫn hiện hint thay vì mở mua máy', () => {
    const dom = createDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/visuals/visuals-manager.js'], {
      ...createVisualGlobals(dom, calls),
    });
    ctx.GameManager.company = createCompany({ currentLevel: 2, maxStaff: 1, cash: 100000 });

    ctx.VisualsManager.refreshHiringButtons();
    const button = dom.findOne('.hireStaffButtonBase');
    expect(dom.findOne('.hireButtonLabel').textValue).toBe('Fill Position');

    button.handlers.click();

    expect(calls).toContainEqual(['hint']);
    expect(calls.some((call) => call[0] === 'buy')).toBe(false);
    expect(ctx.GameManager.company.workstations[1]).toBeUndefined();
  });

  it('smoke UI: modal mua Chassis hiển thị giá, chặn thiếu tiền và mua được khi đủ tiền', () => {
    const dom = createModalDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/ui/company/staff.js'], {
      ...createStaffUiGlobals(dom, calls),
    });
    ctx.GameManager.company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 49999 });

    ctx.UI.showBuyWorkstationWindow(1);

    expect(dom.findOne('.workstationPresetItem')).toBeTruthy();
    expect(dom.findOne('.windowCostLabel').textValue).toBe('Cost: 50K');
    dom.findOne('.okButton').handlers.click();
    expect(dom.findOne('.okButtonWrapper').effectLog).toEqual([
      ['shake', { times: 2, distance: 5 }, 50],
    ]);
    expect(ctx.GameManager.company.workstations[1]).toBeUndefined();

    ctx.GameManager.company.cash = 60000;
    dom.findOne('.okButton').handlers.click();

    expect(ctx.GameManager.company.cash).toBe(10000);
    expect(ctx.GameManager.company.workstations[1]).toMatchObject({ slot: 1, state: 'vacant' });
    expect(calls).toContainEqual(['close']);
    expect(calls).toContainEqual(['addComputer', 1]);
    expect(calls).toContainEqual(['refreshHiringButtons']);
  });

  it('smoke UI: modal mua Chassis không rỗng khi năm mới nhưng office chưa đủ cấp', () => {
    const dom = createModalDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/ui/company/staff.js'], {
      ...createStaffUiGlobals(dom, calls),
    });
    ctx.GameManager.company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 1000000 });
    ctx.GameManager.company.currentWeek = weekFromDate(20, 1, 1);
    ctx.GameManager.company.getCurrentDate = function getCurrentDate() {
      return dateFromWeek(this.currentWeek);
    };

    ctx.UI.showBuyWorkstationWindow(1);

    expect(dom.findOne('.workstationPresetItem')).toBeUndefined();
    expect(dom.findOne('.workstationEmptyMessage').textValue).toBe(
      'No Workstation Chassis is available for this office. Dual-Core Dev Chassis is available in the current year, but requires office level 3.'
    );
    expect(dom.findOne('.windowCostLabel').textValue).toBe('No Chassis available');
    expect(dom.findOne('.windowCostLabel').classes.has('red')).toBe(true);
  });

  it('sa thải nhân viên giữ Workstation ở slot cũ và cho phép tái tuyển không gắn máy vào Character', () => {
    const calls = [];
    const ctx = loadCharacterWorkstationRuntime(calls);
    const company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 100000 });
    const staffMember = new ctx.Character({
      id: 7,
      name: 'Dev',
      dF: 0.5,
      tF: 0.5,
      speedF: 0.5,
      qualityF: 0.5,
      researchF: 0.5,
      salary: 10000,
      slot: 1,
      working: false,
      flags: {},
    });
    company.staff.push(staffMember);
    company.workstations[1] = ctx.WorkstationService.createWorkstation(1, 'basic-office-chassis', null, true);
    ctx.GameManager.company = company;

    staffMember.fire();

    expect(company.staff.map((staff) => staff.slot)).toEqual([0]);
    expect(company.workstations[1]).toMatchObject({ slot: 1, occupied: false, state: 'vacant' });
    expect(calls).toEqual([['removeStaff', 7, 1]]);

    const newStaff = { id: 8, slot: 1 };
    company.staff.push(newStaff);
    company.workstations = ctx.WorkstationService.normalizeCompanyWorkstations(company);

    expect(Object.keys(company.workstations).sort()).toEqual(['0', '1']);
    expect(company.workstations[1]).toMatchObject({ slot: 1, occupied: true, state: 'occupied' });
    expect(newStaff.workstation).toBeUndefined();
    expect(newStaff.workstationId).toBeUndefined();
  });

  it('bán Workstation vacant hoàn tiền resale và đóng slot về trạng thái mua lại', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 50000 });
    company.workstations[1] = ctx.WorkstationService.createWorkstation(1, 'basic-office-chassis', null, false);
    company.workstations[1].chassisCostBasis = 50000;

    const result = ctx.WorkstationService.sellWorkstation(company, 1);

    expect(result).toMatchObject({ ok: true, slot: 1, resaleValue: 25000 });
    expect(company.cash).toBe(75000);
    expect(company.cashLog).toEqual([{ amount: 25000, label: 'Workstation resale' }]);
    expect(company.workstations[1]).toBeUndefined();
    expect(ctx.WorkstationService.getFirstOpenStaffSlot(company)).toBe(1);
    expect(ctx.WorkstationService.canPurchaseChassisForSlot(company, 1, 'basic-office-chassis')).toMatchObject({ ok: true });
  });

  it('bán Workstation vừa mua không hoàn tiền cao hơn giá mua', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 200000 });
    company.currentWeek = weekFromDate(5, 1, 1);
    company.getCurrentDate = function getCurrentDate() {
      return dateFromWeek(this.currentWeek);
    };

    const purchase = ctx.WorkstationService.purchaseChassisForSlot(company, 1, 'balanced-office-chassis');
    expect(purchase).toMatchObject({ ok: true, cost: 160000 });
    expect(company.cash).toBe(40000);

    const result = ctx.WorkstationService.sellWorkstation(company, 1);

    expect(result).toMatchObject({ ok: true, resaleValue: 80000 });
    expect(company.cash).toBe(120000);
    expect(company.cash).toBeLessThan(200000);
  });

  it('chặn bán Workstation của player, slot occupied và slot đang chạy staff search', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 100000 });

    expect(ctx.WorkstationService.canSellWorkstation(company, 0)).toMatchObject({
      ok: false,
      reason: 'player-workstation',
    });

    company.staff.push({ id: 7, slot: 1 });
    company.workstations[1] = ctx.WorkstationService.createWorkstation(1, 'basic-office-chassis', null, true);
    expect(ctx.WorkstationService.canSellWorkstation(company, 1)).toMatchObject({
      ok: false,
      reason: 'slot-occupied',
    });

    company.workstations[2] = ctx.WorkstationService.createWorkstation(2, 'basic-office-chassis', null, false);
    ctx.GameManager.uiSettings.findStaffData = { slot: 2 };
    expect(ctx.WorkstationService.canSellWorkstation(company, 2)).toMatchObject({
      ok: false,
      reason: 'staff-search-running',
    });
  });

  it('smoke UI: trạng thái vacant có nút bán, occupied và searching không có nút bán', () => {
    const dom = createDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/visuals/visuals-manager.js'], {
      ...createVisualGlobals(dom, calls),
    });
    ctx.GameManager.company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 100000 });
    ctx.GameManager.company.workstations[1] = ctx.WorkstationService.createWorkstation(1, 'basic-office-chassis', null, false);

    let button = ctx.VisualsManager.createHireButton(2, 1);
    expect(button.find('.hireButtonLabel').text()).toBe('Fill Position');
    expect(button.find('.viewWorkstationButton').length).toBe(1);
    expect(button.find('.sellWorkstationButton').length).toBe(1);

    ctx.GameManager.company.staff.push({ id: 7, slot: 1 });
    ctx.GameManager.company.workstations[1].occupied = true;
    ctx.GameManager.company.workstations[1].state = 'occupied';
    button = ctx.VisualsManager.createHireButton(2, 1);
    expect(button.find('.viewWorkstationButton').length).toBe(1);
    expect(button.find('.sellWorkstationButton').length).toBe(0);

    ctx.GameManager.company.staff = ctx.GameManager.company.staff.filter((staff) => staff.slot !== 1);
    ctx.GameManager.company.workstations[2] = ctx.WorkstationService.createWorkstation(2, 'basic-office-chassis', null, false);
    ctx.GameManager.uiSettings.findStaffData = { slot: 2, startWeek: 0, targetWeek: 2 };
    button = ctx.VisualsManager.createHireButton(2, 2);
    expect(button.find('.hireButtonLabel').text()).toBe('Searching...');
    expect(button.find('.viewWorkstationButton').length).toBe(0);
    expect(button.find('.sellWorkstationButton').length).toBe(0);
    expect(button[0].handlers.click).toBeUndefined();
  });

  it('smoke UI: bán Workstation vacant làm nút quay lại mua Workstation', () => {
    const dom = createDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/visuals/visuals-manager.js'], {
      ...createVisualGlobals(dom, calls),
    });
    ctx.GameManager.company = createCompany({ currentLevel: 2, maxStaff: 5, cash: 100000 });
    ctx.GameManager.company.workstations[1] = ctx.WorkstationService.createWorkstation(1, 'basic-office-chassis', null, false);
    ctx.GameManager.company.workstations[1].chassisCostBasis = 50000;

    ctx.VisualsManager.refreshHiringButtons();
    dom.findOne('.sellWorkstationButton').handlers.click({ stopPropagation() {} });

    expect(ctx.GameManager.company.cash).toBe(125000);
    expect(ctx.GameManager.company.workstations[1]).toBeUndefined();
    expect(dom.findOne('.hireButtonLabel').textValue).toBe('Buy Workstation');
    expect(dom.findOne('.sellWorkstationButton')).toBeUndefined();
  });
});

function loadWorkstationServiceRuntime() {
  return loadRefactorRuntime(['src/domain/workstation/workstation-service.js'], {
    GameManager: { uiSettings: {} },
  });
}

function loadCharacterWorkstationRuntime(calls) {
  return loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/domain/models/character.js'], {
    GameManager: { uiSettings: {}, company: null },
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
    VisualsManager: {
      removeStaff(character) {
        calls.push(['removeStaff', character.id, character.slot]);
      },
      getCharacterOverlay() {
        return {
          saveState() {
            return {};
          },
        };
      },
    },
  });
}

function createCompany(options) {
  const activeNotifications = [];
  activeNotifications.insertAt = function insertAt(index, item) {
    this.splice(index, 0, item);
  };
  const staff = [{ id: 0, slot: 0 }];
  staff.remove = function remove(item) {
    const index = this.indexOf(item);
    if (index >= 0) this.splice(index, 1);
    return this;
  };
  const company = {
    currentLevel: options.currentLevel,
    maxStaff: options.maxStaff,
    cash: options.cash,
    cashLog: [],
    flags: {},
    staff,
    workstations: {
      0: {
        slot: 0,
        chassisId: 'basic-office-chassis',
        parts: {
          cpu: ['cpu-basic-1'],
          ram: ['ram-basic-1'],
          gpu: ['gpu-basic-1'],
          storage: ['storage-basic-1'],
        },
        occupied: true,
        state: 'occupied',
      },
    },
    activeNotifications,
    adjustCash(amount, label) {
      this.cash += amount;
      if (label) this.cashLog.push({ amount, label });
    },
  };
  return company;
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

function createVisualGlobals(dom, calls) {
  return {
    window: { event: {} },
    document: {
      createElement() {
        return {
          width: 0,
          height: 0,
          getContext() {
            return {
              drawImage() {},
            };
          },
        };
      },
    },
    $: dom.$,
    jQuery: dom.$,
    PlatformShim: {
      ISLOWRES: false,
      toStaticHtml(html) {
        return html;
      },
    },
    createjs: {
      Tween: {
        _tweens: [],
        get() {
          return {};
        },
      },
      Bitmap: function Bitmap(canvas) {
        this.canvas = canvas;
      },
      Container: function Container() {},
    },
    VisualsManager: {
      currentXOffset: 0,
      computerImages: [],
    },
    CanvasManager: {
      globalScale: 1,
      backgroundStage: createStage(),
      backgroundOverlayStage: createStage(),
      characterStage: createStage(),
      foregroundStage: createStage(),
      leftScreen: {
        backgroundStage: createStage(),
        backgroundOverlayStage: createStage(),
        characterStage: createStage(),
        invalidateBackground() {},
      },
      rightScreen: {
        backgroundStage: createStage(),
        backgroundOverlayStage: createStage(),
        characterStage: createStage(),
        invalidateBackground() {},
      },
      invalidateBackground() {},
    },
    GameDev: {
      ResourceManager: {
        resources: {},
      },
    },
    ResourceKeys: {},
    UI: {
      maxFont(_weight, element, _size, text) {
        if (text !== undefined) element.text(text);
      },
      isStaffSearchInProgress() {
        return false;
      },
      showBuyWorkstationWindow(slot) {
        calls.push(['buy', slot]);
      },
      showFindStaffWindow(slot) {
        calls.push(['find', slot]);
      },
      showWorkstationWindow(slot) {
        calls.push(['workstation', slot]);
      },
    },
    Sound: {
      click() {
        calls.push(['click']);
      },
    },
    Tutorial: {
      getClickVerb() {
        return 'click';
      },
      hireMoreStaff() {
        calls.push(['hireMore']);
      },
      findStaff() {
        calls.push(['findTutorial']);
      },
    },
    Notification: function Notification(header, text) {
      this.header = header;
      this.text = text;
    },
    GameManager: {
      uiSettings: {},
      showPendingNotifications() {
        calls.push(['hint']);
      },
    },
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
        calls.push(['modal', selector]);
        if (options && options.onOpen) options.onOpen();
      },
      closeModal() {
        calls.push(['close']);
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

function createStage() {
  return {
    canvas: { width: 1366, height: 768 },
    children: [],
    addChild(child) {
      this.children.push(child);
      return child;
    },
    addChildAt(child, index) {
      this.children.splice(index, 0, child);
      return child;
    },
    removeChild(child) {
      this.children = this.children.filter((item) => item !== child);
    },
    removeAllChildren() {
      this.children = [];
    },
  };
}

function createDomHarness() {
  const canvas = createElement('div', ['canvasContainer']);
  const elementsById = { canvasContainer: canvas };

  function $(input) {
    if (input && input.__wrapper) return input;
    if (input && input.__element) return wrap([input]);
    if (typeof input === 'string' && input.charAt(0) === '<') return wrap([parseHtml(input)]);
    if (typeof input === 'string' && input.charAt(0) === '#') return wrap([elementsById[input.slice(1)] || createElement('div', [input.slice(1)])]);
    return wrap([]);
  }

  function findOne(selector) {
    return findAll([canvas], selector)[0];
  }

  return { $, findOne };
}

function createModalDomHarness() {
  const buyDialog = createElement('div', []);
  const list = createElement('div', ['workstationPresetList']);
  const costLabel = createElement('div', ['windowCostLabel']);
  const okWrapper = createElement('div', ['okButtonWrapper']);
  const okButton = createElement('div', ['okButton']);
  okWrapper.effectLog = [];
  buyDialog.children.push(list, costLabel, okWrapper);
  list.parent = buyDialog;
  costLabel.parent = buyDialog;
  okWrapper.parent = buyDialog;
  okWrapper.children.push(okButton);
  okButton.parent = okWrapper;
  const elementsById = { buyWorkstationDialog: buyDialog };
  const simpleModal = buyDialog;

  function $(input) {
    if (input && input.__wrapper) return input;
    if (input && input.__element) return wrap([input]);
    if (typeof input === 'string' && input.charAt(0) === '<') return wrap([parseGenericHtml(input)]);
    if (input === '.simplemodal-data') return wrap([simpleModal]);
    if (typeof input === 'string' && input.charAt(0) === '#') return wrap([elementsById[input.slice(1)] || createElement('div', [input.slice(1)])]);
    return wrap([]);
  }

  function findOne(selector) {
    return findAll([buyDialog], selector)[0];
  }

  return { $, findOne };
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
    css(styles) {
      elements.forEach((element) => Object.assign(element.styles, styles));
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

function parseHtml(html) {
  if (html.indexOf('hireStaffButtonBase') !== -1) {
    const labelMatch = /<div class="hireButtonLabel">([\s\S]*?)<\/div>/.exec(html);
    const root = createElement('div', ['hireStaffButtonBase', 'hireStaffButton']);
    const label = createElement('div', ['hireButtonLabel']);
    label.textValue = labelMatch ? labelMatch[1] : '';
    const progress = createElement('div', ['hireStaffProgress']);
    label.parent = root;
    progress.parent = root;
    root.children.push(label, progress);
    return root;
  }
  return createElement('div', parseClassList(html));
}

function parseGenericHtml(html) {
  const element = createElement('div', parseClassList(html));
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
