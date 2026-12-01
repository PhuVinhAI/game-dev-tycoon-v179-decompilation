import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Timeline phần cứng Workstation, shop và news', () => {
  it.each([35 / 30, 42 / 30])('giãn lịch mở bán, tin và ngừng bán theo hệ số %s', (modifier) => {
    const ctx = loadWorkstationServiceRuntime();
    ctx.GameManager.flags = { gameLengthModifier: modifier };
    const service = ctx.WorkstationService;
    const chassis = service.getChassis('pro-office-chassis');
    const releaseWeek = Math.round(weekFromDate(8, 1, 1) * modifier);
    const retireWeek = Math.round(weekFromDate(11, 1, 1) * modifier);
    const company = createCompanyAtWeek(releaseWeek - 1);
    expect(service.getAvailabilityStatus(company, chassis)).toBe('unreleased');
    company.currentWeek = releaseWeek;
    expect(service.getAvailabilityStatus(company, chassis)).toBe('active');
    expect(service.getTimelineNewsEvents(company).flatMap((event) => event.items)).toContain(chassis);
    company.currentWeek = retireWeek - 8;
    expect(service.getTimelineNewsEvents(company).flatMap((event) => event.items)).toContain(chassis);
    company.currentWeek = retireWeek;
    expect(service.getAvailabilityStatus(company, chassis)).toBe('discontinued');
  });

  it('catalog có đủ HardwarePart, Chassis và WorkstationPreset bundle rõ ràng', () => {
    const ctx = loadWorkstationServiceRuntime();

    expect(ctx.WorkstationService.getAllParts()).toHaveLength(108);
    expect(ctx.WorkstationService.getAllChassis()).toHaveLength(12);
    expect(ctx.WorkstationService.getAllPresets()).toHaveLength(12);

    expect(
      ctx.WorkstationService.getPartCategories().map((category) => [
        category,
        ctx.WorkstationService.getAllParts().filter((part) => part.category === category).length,
      ])
    ).toEqual([
      ['cpu', 28],
      ['ram', 28],
      ['gpu', 26],
      ['storage', 26],
    ]);

    ctx.WorkstationService.getAllParts().forEach((part) => {
      expect(part.release).toBeTruthy();
      expect(part.discontinue).toBeTruthy();
      expect(part.tier).toBeGreaterThan(0);
    });
    ctx.WorkstationService.getAllPresets().forEach((preset) => {
      expect(preset.chassisId).toBeTruthy();
      ctx.WorkstationService.getPartCategories().forEach((category) => {
        expect(Array.isArray(preset.parts[category])).toBe(true);
        expect(preset.parts[category].length).toBeGreaterThan(0);
      });
    });
    ctx.WorkstationService.getAllChassis().forEach((chassis) => {
      expect(chassis.release).toBeTruthy();
      expect(chassis.discontinue).toBeTruthy();
      expect(chassis.tierMax).toBeGreaterThan(0);
      expect(chassis.slots).toEqual(
        expect.objectContaining({
          cpu: expect.any(Number),
          ram: expect.any(Number),
          gpu: expect.any(Number),
          storage: expect.any(Number),
        })
      );
    });
  });

  it('shop chỉ list part/Chassis active tại ngày hiện tại và không tạo historical catalog', () => {
    const ctx = loadWorkstationServiceRuntime();
    const year1 = createCompanyAtWeek(0);
    const year2 = createCompanyAtDate(2, 1, 1);
    const year7 = createCompanyAtDate(7, 1, 1);
    const year12 = createCompanyAtDate(12, 1, 1);
    year12.currentLevel = 3;

    expect(ctx.WorkstationService.getAvailableParts(year1, 'cpu').map((part) => part.id)).toEqual([
      'cpu-basic-1',
    ]);
    expect(ctx.WorkstationService.getAvailableParts(year2, 'cpu').map((part) => part.id)).toEqual([
      'cpu-286-12',
      'cpu-am386dx-40',
    ]);
    expect(ctx.WorkstationService.getActiveChassis(year2).map((chassis) => chassis.id)).toEqual([
      'balanced-office-chassis',
    ]);
    expect(ctx.WorkstationService.getAvailableParts(year7, 'cpu').map((part) => part.id)).toEqual([
      'cpu-486dx-66',
    ]);
    expect(ctx.WorkstationService.getAvailableParts(year7, 'cpu').map((part) => part.id)).not.toContain('cpu-basic-1');
    expect(ctx.WorkstationService.getAvailableParts(year7, 'cpu').map((part) => part.id)).not.toContain('cpu-pentium-100');
    expect(ctx.WorkstationService.getActiveChassis(year7).map((chassis) => chassis.id)).toEqual([
      'balanced-office-chassis',
    ]);
    expect(ctx.WorkstationService.getAvailableParts(year12, 'cpu').map((part) => part.id)).toEqual([
      'cpu-pentium-ii-300',
      'cpu-k6-2-400',
      'cpu-athlon-1ghz',
      'cpu-pentium-iii-600',
      'cpu-pentium-4-24',
      'cpu-athlon-xp-1800',
    ]);
    expect(ctx.WorkstationService.getActiveChassis(year12).map((chassis) => chassis.id)).toEqual([
      'accelerated-3d-chassis',
      'internet-era-chassis',
    ]);

    expect(ctx.WorkstationService.getHistoricalParts).toBeUndefined();
    expect(ctx.WorkstationService.getSecondHandParts).toBeUndefined();
    expect(ctx.WorkstationService.getDynamicPriceEvents).toBeUndefined();
  });

  it('shop không khóa Chassis theo cấp văn phòng nữa, Chassis khả dụng theo năm', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompanyAtDate(16, 1, 1);
    company.currentLevel = 2;
    company.cash = 5E6;

    expect(ctx.WorkstationService.getActiveChassis(company).map((chassis) => chassis.id)).toContain('dual-core-dev-chassis');
    expect(ctx.WorkstationService.getNextLockedActiveChassis(company)).toBeNull();
    expect(ctx.WorkstationService.canPurchaseChassisForSlot(company, 2, 'dual-core-dev-chassis')).toMatchObject({
      ok: true,
    });
  });

  it('discontinued installed part vẫn load, hiện là legacy installed và không bị tự thay thế', () => {
    const ctx = loadCompanyRuntime();
    const save = createCompanySaveFixture();
    save.currentWeek = weekFromDate(15, 1, 1);
    save.workstations = {
      0: createSavedWorkstation(0, 'occupied'),
      1: {
        slot: 1,
        chassisId: 'basic-office-chassis',
        parts: {
          cpu: 'cpu-pentium-ii-300',
          ram: 'ram-128mb-sdram',
          gpu: 'gpu-geforce-256',
          storage: 'storage-20gb-ide',
        },
        occupied: true,
        state: 'occupied',
      },
    };

    const loaded = ctx.Company.load(save);

    expect(loaded.workstations[1].parts.cpu[0]).toBe('cpu-pentium-ii-300');
    expect(ctx.WorkstationService.getAvailableParts(loaded, 'cpu').map((part) => part.id)).not.toContain('cpu-pentium-ii-300');
    expect(ctx.WorkstationService.getInstalledPartStatus(loaded, 1, 'cpu')).toMatchObject({
      status: 'discontinued',
      label: 'Discontinued · Legacy installed',
    });
    expect(ctx.WorkstationService.hasLegacyInstalledParts(loaded, 1)).toBe(true);
    expect(loaded.save().workstations[1].parts.cpu[0]).toBe('cpu-pentium-ii-300');
  });

  it('UI detail phân biệt active, discontinued và legacy installed rõ ràng', () => {
    const dom = createWorkstationModalDomHarness();
    const calls = [];
    const ctx = loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/presentation/ui/company/staff.js'], {
      ...createStaffUiGlobals(dom, calls),
    });
    ctx.GameManager.company = createCompanyAtDate(15, 1, 1);
    ctx.GameManager.company.cash = 1000000;
    ctx.GameManager.company.workstations = {
      0: createSavedWorkstation(0, 'occupied'),
      1: {
        slot: 1,
        chassisId: 'internet-era-chassis',
        parts: {
          cpu: 'cpu-pentium-ii-300',
          ram: 'ram-128mb-sdram',
          gpu: ['gpu-geforce-256', null],
          storage: 'storage-20gb-ide',
        },
        occupied: true,
        state: 'occupied',
      },
    };

    ctx.UI.showWorkstationWindow(1);

    expect(dom.findAll('.workstationPartStatus').map((entry) => entry.textValue)).toEqual([
      'Discontinued · Legacy installed',
      'Discontinued · Legacy installed',
      'Empty slot',
      'Discontinued · Legacy installed',
      'Empty slot',
      'Discontinued · Legacy installed',
    ]);
    expect(dom.findAll('.workstationStatusDiscontinued')).toHaveLength(4);
    expect(dom.findAll('.workstationUpgradeItem').map((entry) => entry.data.partId)).toEqual([
      'cpu-pentium-iii-600',
      'cpu-athlon-1ghz',
      ]);

    dom.findAll('.workstationCategoryTab')[1].handlers.click();
    expect(dom.findAll('.workstationUpgradeItem').map((entry) => entry.data.partId)).toEqual([
      'ram-256mb-pc100',
      'ram-512mb-kingston-pc133',
      ]);

    dom.findAll('.workstationSlotTab')[1].handlers.click();
    expect(dom.findAll('.workstationUpgradeItem').map((entry) => entry.data.partId)).toEqual([
      'ram-256mb-pc100',
      'ram-512mb-kingston-pc133',
      ]);

    dom.findAll('.workstationCategoryTab')[2].handlers.click();
    expect(dom.findAll('.workstationUpgradeItem').map((entry) => entry.data.partId)).toEqual([
      'gpu-radeon-7500',
      'gpu-radeon-9700-pro',
      ]);

    dom.findAll('.workstationSlotTab')[1].handlers.click();
    expect(dom.findAll('.workstationUpgradeItem').map((entry) => entry.data.partId)).toEqual([
      'gpu-radeon-7500',
      'gpu-radeon-9700-pro',
      ]);

    dom.findAll('.workstationCategoryTab')[3].handlers.click();
    expect(dom.findAll('.workstationUpgradeItem').map((entry) => entry.data.partId)).toEqual([
      'storage-wd-caviar-120gb',
      'storage-80gb-ide',
      ]);
  });

  it('Media phát news khi thế hệ mới mở bán và cảnh báo hai tháng trước khi đồ quan trọng ngừng bán', () => {
    const ctx = loadMediaRuntime();
    const releaseCompany = createCompanyAtDate(2, 1, 1);
    const releaseNews = ctx.Media.getWorkstationTimelineNotifications(releaseCompany);

    expect(releaseNews).toHaveLength(2);
    expect(releaseNews[0]).toMatchObject({
      header: 'Hardware News',
      type: 'IndustryNews',
    });
    expect(releaseNews.some((news) => news.text.includes('Balanced Office Chassis'))).toBe(true);
    const partNews = releaseNews.find((news) => news.text.includes('Intel 80286 12 MHz'));
    expect(partNews.text).toContain('2 MB SIMM RAM');
    expect(partNews.text).toContain('VGA 256 KB');
    expect(partNews.text).toContain('80 MB HDD');

    const noDuplicate = ctx.Media.getWorkstationTimelineNotifications(releaseCompany);
    expect(noDuplicate).toEqual([]);

    const warningCompany = createCompanyAtWeek(weekFromDate(8, 1, 1) - ctx.WorkstationService.TIMELINE_WARNING_WEEKS);
    const warningNews = ctx.Media.getWorkstationTimelineNotifications(warningCompany);
    expect(warningNews).toHaveLength(2);
    expect(warningNews.some((news) => news.text.includes('two months'))).toBe(true);
    expect(warningNews.some((news) => news.text.includes('Balanced Office Chassis'))).toBe(true);
    const partWarning = warningNews.find((news) => news.text.includes('Intel 486DX-66'));
    expect(partWarning.text).toContain('8 MB Fast Page RAM');
    expect(partWarning.text).toContain('SVGA 1 MB');
  });
});

function loadWorkstationServiceRuntime() {
  return loadRefactorRuntime(['src/domain/workstation/workstation-service.js'], {
    GameManager: { uiSettings: {} },
  });
}

function loadMediaRuntime() {
  return loadRefactorRuntime(
    ['src/domain/workstation/workstation-service.js', 'src/domain/models/notification.js', 'src/domain/simulation/media.js'],
    {
      GameManager: {
        company: null,
        uiSettings: {},
        getGUID() {
          this._guid = (this._guid || 0) + 1;
          return `test-guid-${this._guid}`;
        },
      },
      General: {
        getWeekFromDateString(dateString) {
          const parts = dateString.split('/').map(Number);
          return weekFromDate(parts[0], parts[1], parts[2]);
        },
      },
      Media: {},
      NotificationType: undefined,
    }
  );
}

function loadCompanyRuntime() {
  return loadRefactorRuntime(
    [
      'src/domain/models/booth.js',
      'src/domain/workstation/workstation-service.js',
      'src/domain/models/notification.js',
      'src/domain/models/character.js',
      'src/domain/models/company.js',
    ],
    createRuntimeGlobals()
  );
}

function createCompanyAtDate(year, month, week) {
  return createCompanyAtWeek(weekFromDate(year, month, week));
}

function createCompanyAtWeek(currentWeek) {
  return {
    currentLevel: 2,
    maxStaff: 5,
    cash: 1000000,
    cashLog: [],
    flags: {},
    staff: [{ id: 0, slot: 0 }, { id: 7, slot: 1 }],
    workstations: {
      0: createSavedWorkstation(0, 'occupied'),
      1: createSavedWorkstation(1, 'occupied'),
    },
    currentWeek,
    scheduledStoriesShown: createRuntimeList(),
    triggerNotificationsShown: createRuntimeList(),
    adjustCash(amount, label) {
      this.cash += amount;
      if (label) this.cashLog.push({ amount, label });
    },
    getCurrentDate() {
      return dateFromWeek(this.currentWeek);
    },
    getDate(week) {
      return dateFromWeek(week);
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

function createRuntimeList() {
  const list = [];
  list.addRange = function addRange(items) {
    for (let i = 0; items && i < items.length; i++) this.push(items[i]);
  };
  return list;
}

function createRuntimeGlobals() {
  return {
    PlatformShim: {
      getUserName() {
        return 'Player';
      },
    },
    GameManager: {
      uiSettings: {},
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
    SpawnedPointsSerializer: serializerById(),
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

function createSavedWorkstation(slot, state) {
  return {
    slot,
    chassisId: 'basic-office-chassis',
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
  const costLabel = createElement('div', ['windowCostLabel']);
  const list = createElement('div', ['workstationPartList']);
  const okWrapper = createElement('div', ['okButtonWrapper']);
  const okButton = createElement('div', ['okButton']);
  okWrapper.effectLog = [];
  dialog.children.push(slotLabel, costLabel, list, okWrapper);
  slotLabel.parent = dialog;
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

  function findAllInDialog(selector) {
    return findAll([dialog], selector);
  }

  return { $, findAll: findAllInDialog };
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
