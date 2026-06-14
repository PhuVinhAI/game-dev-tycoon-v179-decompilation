import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Chi phí duy trì Workstation theo tháng', () => {
  it('tính full maintenance cho occupied/player và reduced maintenance cho vacant', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ cash: 1000000 });
    company.workstations[0] = createWorkstation(0, 'basic-office-chassis', {
      cpu: 'cpu-486dx-66',
      ram: 'ram-8mb-fastpage',
      gpu: 'gpu-svga-1mb',
      storage: 'storage-540mb-hdd',
    }, true);
    company.workstations[1] = createWorkstation(1, 'basic-office-chassis', {
      cpu: 'cpu-486dx-66',
      ram: 'ram-8mb-fastpage',
      gpu: 'gpu-svga-1mb',
      storage: 'storage-540mb-hdd',
    }, true);
    company.workstations[2] = createWorkstation(2, 'basic-office-chassis', {
      cpu: 'cpu-486dx-66',
      ram: 'ram-8mb-fastpage',
      gpu: 'gpu-svga-1mb',
      storage: 'storage-540mb-hdd',
    }, false);
    company.staff.push({ id: 7, slot: 1, salary: 10000 });

    expect(ctx.WorkstationService.getMonthlyMaintenanceForSlot(company, 0)).toBe(4250);
    expect(ctx.WorkstationService.getMonthlyMaintenanceForSlot(company, 1)).toBe(4250);
    expect(ctx.WorkstationService.getMonthlyMaintenanceForSlot(company, 2)).toBe(2125);
    expect(ctx.WorkstationService.getMonthlyMaintenance(company)).toBe(10625);
  });

  it('bán Workstation trống làm chi phí tháng sau không còn tính máy đó', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany({ cash: 1000000 });
    company.workstations[1] = createWorkstation(1, 'basic-office-chassis', {
      cpu: 'cpu-486dx-66',
      ram: 'ram-8mb-fastpage',
      gpu: 'gpu-svga-1mb',
      storage: 'storage-540mb-hdd',
    }, false);

    expect(ctx.WorkstationService.getMonthlyMaintenance(company)).toBe(2625);

    const sale = ctx.WorkstationService.sellWorkstation(company, 1);

    expect(sale.ok).toBe(true);
    expect(ctx.WorkstationService.getMonthlyMaintenance(company)).toBe(500);
  });

  it('monthly cost trừ cash, ghi cash log dễ hiểu, không tạo NaN và cộng vào game costs khi đang dev', () => {
    const ctx = loadGeneralRuntime();
    const company = createCompany({ cash: 1000000 });
    company.currentGame = { costs: 1000, releaseWeek: null };
    company.workstations[0] = createWorkstation(0, 'basic-office-chassis', {
      cpu: 'cpu-486dx-66',
      ram: 'ram-8mb-fastpage',
      gpu: 'gpu-svga-1mb',
      storage: 'storage-540mb-hdd',
    }, true);
    company.workstations[1] = createWorkstation(1, 'basic-office-chassis', {
      cpu: 'cpu-486dx-66',
      ram: 'ram-8mb-fastpage',
      gpu: 'gpu-svga-1mb',
      storage: 'storage-540mb-hdd',
    }, true);
    company.workstations[2] = createWorkstation(2, 'basic-office-chassis', {
      cpu: 'cpu-486dx-66',
      ram: 'ram-8mb-fastpage',
      gpu: 'gpu-svga-1mb',
      storage: 'storage-540mb-hdd',
    }, false);
    company.staff.push({ id: 7, slot: 1, salary: 10000 });

    expect(ctx.General.getMonthlyCosts(company)).toBe(52625);
    ctx.General.payMonthlyCosts(company);

    expect(company.cash).toBe(947375);
    expect(company.cashLog).toEqual([
      { amount: -42000, label: 'monthly costs' },
      { amount: -10625, label: 'Workstation maintenance' },
    ]);
    expect(company.cashLog.every((entry) => !Number.isNaN(entry.amount))).toBe(true);
    expect(company.currentGame.costs).toBe(53625);
  });

  it('UI detail hiển thị maintenance dự kiến theo trạng thái slot', () => {
    const dom = createWorkstationModalDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/ui/company/staff.js'], {
      ...createStaffUiGlobals(dom, calls),
    });
    ctx.GameManager.company = createCompany({ cash: 1000000 });
    ctx.GameManager.company.workstations[1] = createWorkstation(1, 'basic-office-chassis', {
      cpu: 'cpu-486dx-66',
      ram: 'ram-8mb-fastpage',
      gpu: 'gpu-svga-1mb',
      storage: 'storage-540mb-hdd',
    }, true);
    ctx.GameManager.company.workstations[2] = createWorkstation(2, 'basic-office-chassis', {
      cpu: 'cpu-486dx-66',
      ram: 'ram-8mb-fastpage',
      gpu: 'gpu-svga-1mb',
      storage: 'storage-540mb-hdd',
    }, false);
    ctx.GameManager.company.staff.push({ id: 7, slot: 1, salary: 10000 });

    ctx.UI.showWorkstationWindow(1);
    expect(dom.findOne('.workstationMaintenanceLabel').textValue).toBe(
      'Basic Office Chassis | slots CPU 1, RAM 1, GPU 1, Storage 1 | max tier 1 | 4K per month'
    );

    ctx.UI.showWorkstationWindow(2);
    expect(dom.findOne('.workstationMaintenanceLabel').textValue).toBe(
      'Basic Office Chassis | slots CPU 1, RAM 1, GPU 1, Storage 1 | max tier 1 | 2K per month'
    );
  });
});

function loadWorkstationServiceRuntime() {
  return loadRefactorRuntime(['src/domain/workstation/workstation-service.js'], {
    GameManager: { uiSettings: {} },
  });
}

function loadGeneralRuntime() {
  return loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/domain/simulation/general.js'], {
    GameManager: { flags: { gameLengthModifier: 1 }, uiSettings: {} },
    Sales: {
      processSales() {},
      sellSDKs() {},
      applyGridSales() {},
    },
    GameTrends: { updateTrends() {} },
    Media: { createFinishGameStories() {} },
    Platforms: { allPlatforms: [] },
    TechTycoon: { eventKeys: { gameplay: { weekProceeded: 'weekProceeded' } }, fire() {} },
  });
}

function createCompany(options) {
  const staff = [{ id: 0, slot: 0, salary: 0 }];
  staff.remove = function remove(item) {
    const index = this.indexOf(item);
    if (index >= 0) this.splice(index, 1);
    return this;
  };
  return {
    currentLevel: 2,
    maxStaff: 5,
    cash: options.cash,
    cashLog: [],
    flags: {},
    staff,
    currentWeek: 0,
    currentGame: null,
    workstations: {
      0: createWorkstation(0, 'basic-office-chassis', {
        cpu: 'cpu-basic-1',
        ram: 'ram-basic-1',
        gpu: 'gpu-basic-1',
        storage: 'storage-basic-1',
      }, true),
    },
    adjustCash(amount, label) {
      this.cash += amount;
      if (label) this.cashLog.push({ amount, label });
    },
    getCurrentDate() {
      return { year: 1, month: 1, week: 1 };
    },
    getDate(week) {
      return {
        year: Math.floor(week / 48) + 1,
        month: Math.floor(week % 48 / 4) + 1,
        week: week % 4 + 1,
      };
    },
  };
}

function createWorkstation(slot, chassisId, parts, occupied) {
  return {
    slot,
    chassisId,
    parts: normalizeParts(parts),
    occupied,
    state: occupied ? 'occupied' : 'vacant',
  };
}

function normalizeParts(parts) {
  return {
    cpu: Array.isArray(parts.cpu) ? parts.cpu : [parts.cpu],
    ram: Array.isArray(parts.ram) ? parts.ram : [parts.ram],
    gpu: Array.isArray(parts.gpu) ? parts.gpu : [parts.gpu],
    storage: Array.isArray(parts.storage) ? parts.storage : [parts.storage],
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

function createWorkstationModalDomHarness() {
  const dialog = createElement('div', []);
  const slotLabel = createElement('div', ['workstationSlotLabel']);
  const maintenanceLabel = createElement('div', ['workstationMaintenanceLabel']);
  const costLabel = createElement('div', ['windowCostLabel']);
  const list = createElement('div', ['workstationPartList']);
  const okWrapper = createElement('div', ['okButtonWrapper']);
  const okButton = createElement('div', ['okButton']);
  okWrapper.effectLog = [];
  dialog.children.push(slotLabel, maintenanceLabel, costLabel, list, okWrapper);
  slotLabel.parent = dialog;
  maintenanceLabel.parent = dialog;
  costLabel.parent = dialog;
  list.parent = dialog;
  okWrapper.parent = dialog;
  okWrapper.children.push(okButton);
  okButton.parent = okWrapper;
  const elementsById = {
    workstationDialog: dialog,
    buyWorkstationDialog: createElement('div', []),
    findStaffDialog: createElement('div', []),
  };
  const simpleModal = dialog;

  function $(input) {
    if (input && input.__wrapper) return input;
    if (input && input.__element) return wrap([input]);
    if (typeof input === 'string' && input.charAt(0) === '<') return wrap([parseGenericHtml(input)]);
    if (input === '.simplemodal-data') return wrap([simpleModal]);
    if (typeof input === 'string' && input.charAt(0) === '#') return wrap([elementsById[input.slice(1)] || createElement('div', [input.slice(1)])]);
    return wrap([]);
  }

  function findOne(selector) {
    return findAll([dialog], selector)[0];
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
