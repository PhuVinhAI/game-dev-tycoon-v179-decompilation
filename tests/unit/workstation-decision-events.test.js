import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('DecisionNotifications sự kiện máy trạm', () => {
  function loadDecisionRuntime() {
    return loadRefactorRuntime(
      [
        'src/domain/workstation/workstation-service.js',
        'src/domain/models/notification.js',
        'src/domain/models/game-state.js',
        'src/domain/simulation/general.js',
        'src/domain/content/decisions/core.js',
        'src/domain/content/decisions/workstation-events.js',
      ],
      createDecisionGlobals()
    );
  }

  it('đăng ký 4 sự kiện workstation vào DecisionNotifications', () => {
    const ctx = loadDecisionRuntime();
    const all = ctx.DecisionNotifications.getAllNotificationsObjects();
    const wsEvents = all.filter((e) => e.id.startsWith('workstation'));
    const ids = wsEvents.map((e) => e.id);
    expect(ids).toContain('workstationVendorOffer');
    expect(ids).toContain('workstationLegacyCrisis');
    expect(ids).toContain('workstationRepairEmergency');
    expect(ids).toContain('workstationBulkDeal');
  });

  it('workstationVendorOffer: trigger cần >=2 workstation và tuần >=24', () => {
    const ctx = loadDecisionRuntime();
    const earlyCompany = createCompanyAtWeek(10, 2);
    expect(ctx.DecisionNotifications.workstationVendorOffer.trigger(earlyCompany)).toBe(false);

    const lateButFew = createCompanyAtWeek(1200, 1);
    expect(ctx.DecisionNotifications.workstationVendorOffer.trigger(lateButFew)).toBe(false);
  });

  it('workstationVendorOffer: tạo notification với options 2 lựa chọn', () => {
    const ctx = loadDecisionRuntime();
    const company = createCompanyAtWeek(1200, 3);
    company.currentLevel = 4;
    const notification = ctx.DecisionNotifications.workstationVendorOffer.getNotification(company);
    expect(notification).toBeTruthy();
    expect(notification.sourceId).toBe('workstationVendorOffer');
    expect(notification.options).toHaveLength(2);
  });

  it('workstationVendorOffer: chấp nhận → trừ tiền', () => {
    const ctx = loadDecisionRuntime();
    const company = createCompanyAtWeek(1200, 3);
    company.currentLevel = 4;
    company.cash = 1E8;
    const notification = ctx.DecisionNotifications.workstationVendorOffer.getNotification(company);
    expect(notification).toBeTruthy();
    const data = company.flags.workstationVendorOfferData;
    expect(data).toBeTruthy();
    expect(data.vendor).toBeTruthy();
    expect(data.discountedCost).toBeGreaterThan(0);

    const cashBefore = company.cash;
    ctx.GameManager.company = company;
    ctx.DecisionNotifications.workstationVendorOffer.complete(0);
    expect(company.cash).toBeLessThan(cashBefore);
  });

  it('workstationVendorOffer: từ chối → không trừ tiền', () => {
    const ctx = loadDecisionRuntime();
    const company = createCompanyAtWeek(1200, 3);
    company.currentLevel = 4;
    company.cash = 1E8;
    ctx.DecisionNotifications.workstationVendorOffer.getNotification(company);
    const cashBefore = company.cash;
    ctx.GameManager.company = company;
    ctx.DecisionNotifications.workstationVendorOffer.complete(1);
    expect(company.cash).toBe(cashBefore);
  });

  it('workstationLegacyCrisis: chỉ báo khi hơn nửa số máy có người dùng thực sự bị phạt', () => {
    const ctx = loadDecisionRuntime();
    const healthyCompany = createCompanyWithActiveParts(ctx, 3);
    expect(ctx.DecisionNotifications.workstationLegacyCrisis.trigger(healthyCompany)).toBe(false);

    const legacyCompany = createLegacyCompany(ctx, 3);
    const event = ctx.DecisionNotifications.workstationLegacyCrisis;
    expect(event.trigger(legacyCompany)).toBe(true);
    legacyCompany.currentGame.gameSize = 'small';
    expect(event.trigger(legacyCompany)).toBe(false);
    legacyCompany.currentGame = null;
    expect(event.trigger(legacyCompany)).toBe(false);
  });

  it('workstationLegacyCrisis: tạo notification với 2 lựa chọn', () => {
    const ctx = loadDecisionRuntime();
    const company = createLegacyCompany(ctx, 3);
    const notification = ctx.DecisionNotifications.workstationLegacyCrisis.getNotification(company);
    expect(notification).toBeTruthy();
    expect(notification.sourceId).toBe('workstationLegacyCrisis');
    expect(notification.options).toHaveLength(2);
    expect(notification.options[0]).toContain('Upgrade');
    expect(notification.options[1]).toContain('Not now');
  });

  it('workstationLegacyCrisis: maxTriggers = 1', () => {
    const ctx = loadDecisionRuntime();
    expect(ctx.DecisionNotifications.workstationLegacyCrisis.maxTriggers).toBe(1);
  });

  it('workstationRepairEmergency: trigger cần workstation có part tier >= 10', () => {
    const ctx = loadDecisionRuntime();
    const lowTierCompany = createCompanyAtWeek(50, 2);
    expect(ctx.DecisionNotifications.workstationRepairEmergency.trigger(lowTierCompany)).toBe(false);

    const highTierCompany = createHighTierCompany(ctx);
    const result = ctx.DecisionNotifications.workstationRepairEmergency.trigger(highTierCompany);
    expect(result).toBe(true);
  });

  it('workstationRepairEmergency: tạo notification với 2 lựa chọn', () => {
    const ctx = loadDecisionRuntime();
    const company = createHighTierCompany(ctx);
    ctx.GameManager.company = company;
    ctx.WorkstationService.normalizeCompanyWorkstations(company);
    const notification = ctx.DecisionNotifications.workstationRepairEmergency.getNotification(company);
    expect(notification).toBeTruthy();
    expect(notification.sourceId).toBe('workstationRepairEmergency');
    expect(notification.options).toHaveLength(2);
    expect(notification.options[0]).toContain('Repair');
    expect(notification.options[1]).toContain('Take a break');
  });

  it('workstationRepairEmergency: sửa → trừ tiền repairCost', () => {
    const ctx = loadDecisionRuntime();
    const company = createHighTierCompany(ctx);
    company.cash = 1E8;
    ctx.GameManager.company = company;
    ctx.WorkstationService.normalizeCompanyWorkstations(company);
    ctx.DecisionNotifications.workstationRepairEmergency.getNotification(company);
    const data = company.flags.workstationRepairEmergencyData;
    expect(data).toBeTruthy();
    expect(data.repairCost).toBeGreaterThan(0);
    const cashBefore = company.cash;
    ctx.GameManager.company = company;
    ctx.DecisionNotifications.workstationRepairEmergency.complete(0);
    expect(company.cash).toBeLessThan(cashBefore);
  });

  it('workstationRepairEmergency: isRandomEvent = true, maxTriggers = 2', () => {
    const ctx = loadDecisionRuntime();
    expect(ctx.DecisionNotifications.workstationRepairEmergency.isRandomEvent).toBe(true);
    expect(ctx.DecisionNotifications.workstationRepairEmergency.maxTriggers).toBe(2);
  });

  it('workstationBulkDeal: trigger cần >=4 nhân viên và có slot trống chưa có workstation', () => {
    const ctx = loadDecisionRuntime();
    const smallCompany = createCompanyAtWeek(1200, 2, 2);
    smallCompany.currentLevel = 4;
    expect(ctx.DecisionNotifications.workstationBulkDeal.trigger(smallCompany)).toBe(false);

    const bigCompany = createCompanyAtWeek(1200, 4, 6);
    bigCompany.currentLevel = 4;
    const result = ctx.DecisionNotifications.workstationBulkDeal.trigger(bigCompany);
    expect(result).toBe(true);
  });

  it('workstationBulkDeal: tạo notification với 2 lựa chọn', () => {
    const ctx = loadDecisionRuntime();
    const company = createCompanyAtWeek(1200, 4, 6);
    company.currentLevel = 4;
    const notification = ctx.DecisionNotifications.workstationBulkDeal.getNotification(company);
    expect(notification).toBeTruthy();
    expect(notification.sourceId).toBe('workstationBulkDeal');
    expect(notification.options).toHaveLength(2);
    expect(notification.options[0]).toContain('Accept deal');
    expect(notification.options[1]).toContain('Buy individually');
  });

  it('workstationBulkDeal: chấp nhận → trừ tiền và tạo workstation mới', () => {
    const ctx = loadDecisionRuntime();
    const company = createCompanyAtWeek(1200, 4, 6);
    company.currentLevel = 4;
    company.cash = 1E8;
    ctx.DecisionNotifications.workstationBulkDeal.getNotification(company);
    const data = company.flags.workstationBulkDealData;
    expect(data).toBeTruthy();
    expect(data.slots.length).toBeGreaterThanOrEqual(2);
    expect(data.totalCost).toBeGreaterThan(0);

    const cashBefore = company.cash;
    const wsCountBefore = Object.keys(company.workstations).length;
    ctx.GameManager.company = company;
    ctx.DecisionNotifications.workstationBulkDeal.complete(0);
    expect(company.cash).toBeLessThan(cashBefore);
    expect(Object.keys(company.workstations).length).toBeGreaterThan(wsCountBefore);
  });

  it('workstationBulkDeal: maxTriggers = 3', () => {
    const ctx = loadDecisionRuntime();
    expect(ctx.DecisionNotifications.workstationBulkDeal.maxTriggers).toBe(3);
  });
});

function createDecisionGlobals() {
  return {
    GameManager: {
      company: null,
      uiSettings: {},
      getGUID() {
        this._guid = (this._guid || 0) + 1;
        return `test-guid-${this._guid}`;
      },
      SECONDS_PER_WEEK: 604800,
      gameTime: 0,
    },
    General: {
      getWeekFromDateString(dateString) {
        const parts = dateString.split('/').map(Number);
        return weekFromDate(parts[0], parts[1], parts[2]);
      },
      registerAsNotificationSource() {},
      getAvailableTopics() { return []; },
    },
    Media: {},
    NotificationType: {
      Default: 'Default',
      PlatformNews: 'PlatformNews',
      IndustryNews: 'IndustryNews',
      NewResearchAvailable: 'NewResearchAvailable',
      CompanyMilestones: 'CompanyMilestones',
      SalesReports: 'SalesReports',
      GameReports: 'GameReports',
      Events: 'Events',
      AutoPopup: 'AutoPopup',
      Others: 'Others',
    },
    UI: {
      getShortNumberString(value) {
        return value >= 1000000 ? Math.round(value / 1000000) + 'M' : value >= 1000 ? Math.round(value / 1000) + 'K' : String(value);
      },
    },
    Achievements: { getWidthId() { return null; } },
    GameFlags: { ghg6: false },
    Research: { getAllItems() { return []; } },
    VisualsManager: { installAirCon() {} },
    Tutorial: { getClickVerb() { return 'click'; } },
  };
}

function weekFromDate(year, month, week) {
  return 48 * (year - 1) + 4 * (month - 1) + (week - 1);
}

function createCompanyAtWeek(currentWeek, workstationCount, maxStaff) {
  maxStaff = maxStaff || workstationCount + 2;
  const staff = [{ id: 0, name: 'Player', slot: 0, adjustEfficiency() {}, fire() {} }];
  const workstations = { 0: createSavedWorkstation(0, 'occupied') };
  for (let i = 1; i < workstationCount; i++) {
    staff.push({ id: i + 10, name: `Staff ${i}`, slot: i, adjustEfficiency() {}, fire() {} });
    workstations[i] = createSavedWorkstation(i, 'occupied');
  }
  return {
    currentLevel: workstationCount >= 4 ? 4 : 3,
    maxStaff: maxStaff,
    cash: 1000000,
    cashLog: [],
    flags: { eventTriggerCounts: {} },
    staff: staff,
    workstations: workstations,
    currentWeek,
    scheduledStoriesShown: createRuntimeList(),
    triggerNotificationsShown: createRuntimeList(),
    eventTriggerCounts: {},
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
    getRandom() {
      return Math.random();
    },
    isLaterOrEqualThan(year) {
      return this.currentWeek >= weekFromDate(year, 1, 1);
    },
    isEarlierOrEqualThan(year, month) {
      return this.currentWeek <= weekFromDate(year, month || 12, 4);
    },
    isGameProgressBetween() { return false; },
    activeNotifications: createRuntimeList(),
    notifications: createRuntimeList(),
  };
  company.staff.first = function(fn) {
    if (!fn) return this.length ? this[0] : null;
    for (let i = 0; i < this.length; i++) if (fn(this[i])) return this[i];
    return null;
  };
  company.staff.skip = function(n) { return this.slice(n); };
  company.staff.forEach = Array.prototype.forEach;
  company.staff.some = Array.prototype.some;
  company.staff.filter = Array.prototype.filter;
  company.staff.pickRandom = function() { return this.length ? this[Math.floor(Math.random() * this.length)] : undefined; };
  return company;
}

function createCompanyWithActiveParts(ctx, workstationCount) {
  const currentWeek = weekFromDate(8, 6, 1);
  const company = createCompanyAtWeek(currentWeek, workstationCount);
  const activeCpu = ctx.WorkstationService.getAvailableParts(company, 'cpu');
  const activeRam = ctx.WorkstationService.getAvailableParts(company, 'ram');
  const activeGpu = ctx.WorkstationService.getAvailableParts(company, 'gpu');
  const activeStorage = ctx.WorkstationService.getAvailableParts(company, 'storage');
  const cpuId = activeCpu.length ? activeCpu[0].id : 'cpu-am386dx-40';
  const ramId = activeRam.length ? activeRam[0].id : 'ram-4mb-fpm';
  const gpuId = activeGpu.length ? activeGpu[0].id : 'gpu-svga-1mb';
  const storageId = activeStorage.length ? activeStorage[0].id : 'storage-120mb-ide';
  for (let i = 0; i < workstationCount; i++) {
    company.workstations[i] = {
      slot: i,
      chassisId: 'balanced-office-chassis',
      parts: { cpu: [cpuId], ram: [ramId], gpu: [gpuId], storage: [storageId] },
      partCostBasis: { cpu: [0], ram: [0], gpu: [0], storage: [0] },
      occupied: true,
      state: 'occupied',
    };
  }
  return company;
}

function createLegacyCompany(ctx, workstationCount) {
  const currentWeek = weekFromDate(12, 1, 1);
  const company = createCompanyAtWeek(currentWeek, workstationCount);
  company.currentLevel = 3;
  company.currentGame = { state: ctx.GameState.development, gameSize: 'large' };
  for (let i = 0; i < workstationCount; i++) {
    company.workstations[i] = {
      slot: i,
      chassisId: 'basic-office-chassis',
      parts: { cpu: ['cpu-basic-1'], ram: ['ram-basic-1'], gpu: ['gpu-basic-1'], storage: ['storage-basic-1'] },
      partCostBasis: { cpu: [0], ram: [0], gpu: [0], storage: [0] },
      occupied: true,
      state: 'occupied',
    };
  }
  return company;
}

function createHighTierCompany(ctx) {
  const currentWeek = weekFromDate(27, 6, 1);
  const company = createCompanyAtWeek(currentWeek, 2);
  company.currentLevel = 4;
  company.workstations[1] = {
    slot: 1,
    chassisId: 'indie-pro-chassis',
    parts: {
      cpu: ['cpu-ryzen-5-1600'],
      ram: ['ram-16gb-ddr4-3200'],
      gpu: ['gpu-radeon-rx-580'],
      storage: ['storage-samsung-860-evo-1tb'],
    },
    partCostBasis: { cpu: [0], ram: [0], gpu: [0], storage: [0] },
    occupied: true,
    state: 'occupied',
  };
  return company;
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
    partCostBasis: { cpu: [0], ram: [0], gpu: [0], storage: [0] },
    occupied: state === 'occupied',
    state,
  };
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
  list.addRangeAt = function addRangeAt(index, ...items) {
    this.splice(index, 0, ...items);
  };
  list.insertAt = function insertAt(index, item) {
    this.splice(index, 0, item);
  };
  list.pickRandom = function pickRandom() {
    return this.length ? this[Math.floor(Math.random() * this.length)] : undefined;
  };
  return list;
}
