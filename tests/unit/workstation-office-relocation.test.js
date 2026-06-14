import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Workstation baseline theo chuyển văn phòng', () => {
  it('level 1 tạo player Workstation baseline khởi điểm', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany(ctx, { currentLevel: 1 });

    company.workstations = ctx.WorkstationService.normalizeCompanyWorkstations(company);

    expect(company.workstations[0]).toMatchObject({
      slot: 0,
      chassisId: 'basic-office-chassis',
      occupied: true,
      state: 'occupied',
      parts: basicOfficeParts(),
    });
  });

  it('chuyển lên level 2 nâng khung player nhưng không tự nâng part và lưu mốc L2 đã cập nhật', () => {
    const saves = [];
    const ctx = loadMilestoneRuntime(saves);
    const company = createCompany(ctx, { currentLevel: 1, cash: 1000000, slot: 'slot-a', currentWeek: weekFromDate(5, 1, 1) });
    ctx.GameManager.company = company;

    ctx.DecisionNotifications.moveToLevel2.complete(0);

    expect(company.currentLevel).toBe(2);
    expect(company.workstations[0]).toMatchObject({
      chassisId: 'balanced-office-chassis',
      parts: basicOfficeParts(),
    });
    expect(saves).toEqual([
      {
        key: 'slot-aL2',
        currentLevel: 2,
        workstations: {
          0: expect.objectContaining({
            chassisId: 'balanced-office-chassis',
            parts: basicOfficeParts(),
          }),
        },
      },
    ]);
  });

  it('chuyển lên level 3 nâng khung player nhưng không tự nâng part và lưu mốc L3 đã cập nhật', () => {
    const saves = [];
    const ctx = loadMilestoneRuntime(saves);
    const company = createCompany(ctx, { currentLevel: 2, cash: 1000000, slot: 'slot-b', currentWeek: weekFromDate(8, 1, 1) });
    ctx.GameManager.company = company;

    ctx.DecisionNotifications.moveToLevel3.complete(0);

    expect(company.currentLevel).toBe(3);
    expect(company.workstations[0]).toMatchObject({
      chassisId: 'pro-office-chassis',
      parts: basicPartsInDualRamFrame(),
    });
    expect(saves).toEqual([
      {
        key: 'slot-bL3',
        currentLevel: 3,
        workstations: {
          0: expect.objectContaining({
            chassisId: 'pro-office-chassis',
            parts: basicPartsInDualRamFrame(),
          }),
        },
      },
    ]);
  });

  it('chuyển lên level 4 nâng khung mọi Workstation hiện có, không tự mở slot 5..6 và lưu mốc L4', () => {
    const saves = [];
    const ctx = loadMilestoneRuntime(saves);
    const company = createCompany(ctx, { currentLevel: 3, cash: 20000000, maxStaff: 5, slot: 'slot-c', currentWeek: weekFromDate(11, 1, 1) });
    company.staff.push({ id: 2, slot: 2 }, { id: 3, slot: 3 }, { id: 4, slot: 4 });
    company.workstations[1] = ctx.WorkstationService.createWorkstation(1, 'basic-office-chassis', null, true);
    company.workstations[2] = ctx.WorkstationService.createWorkstation(2, 'basic-office-chassis', null, true);
    company.workstations[3] = ctx.WorkstationService.createWorkstation(3, 'basic-office-chassis', null, true);
    company.workstations[4] = ctx.WorkstationService.createWorkstation(4, 'basic-office-chassis', null, true);
    ctx.GameManager.company = company;

    ctx.DecisionNotifications.moveToLevel4.complete(0);

    expect(company.currentLevel).toBe(4);
    expect(company.maxStaff).toBe(7);
    expect(company.workstations[0]).toMatchObject({
      chassisId: 'accelerated-3d-chassis',
      parts: basicPartsInDualRamFrame(),
    });
    expect(company.workstations[1]).toMatchObject({
      chassisId: 'accelerated-3d-chassis',
      parts: basicPartsInDualRamFrame(),
    });
    expect(company.workstations[4]).toMatchObject({
      chassisId: 'accelerated-3d-chassis',
      parts: basicPartsInDualRamFrame(),
    });
    expect(company.workstations[5]).toBeUndefined();
    expect(company.workstations[6]).toBeUndefined();
    expect(saves).toEqual([
      {
        key: 'slot-cL4',
        currentLevel: 4,
        workstations: {
          0: expect.objectContaining({
            chassisId: 'accelerated-3d-chassis',
            parts: basicPartsInDualRamFrame(),
          }),
          1: expect.objectContaining({
            chassisId: 'accelerated-3d-chassis',
            parts: basicPartsInDualRamFrame(),
          }),
          2: expect.objectContaining({
            chassisId: 'accelerated-3d-chassis',
            parts: basicPartsInDualRamFrame(),
          }),
          3: expect.objectContaining({
            chassisId: 'accelerated-3d-chassis',
            parts: basicPartsInDualRamFrame(),
          }),
          4: expect.objectContaining({
            chassisId: 'accelerated-3d-chassis',
            parts: basicPartsInDualRamFrame(),
          }),
        },
      },
    ]);
    expect(saves[0].workstations[5]).toBeUndefined();
    expect(saves[0].workstations[6]).toBeUndefined();
  });

  it('baseline relocation nâng khung mọi Workstation hiện có nhưng không tự nâng part', () => {
    const ctx = loadWorkstationServiceRuntime();
    const company = createCompany(ctx, { currentLevel: 4, cash: 20000000, maxStaff: 7, currentWeek: weekFromDate(13, 9, 2) });
    company.staff.push({ id: 2, slot: 2 });
    company.workstations[0] = ctx.WorkstationService.createWorkstation(0, 'basic-office-chassis', null, true);
    company.workstations[0].parts.cpu[0] = 'cpu-athlon-1ghz';
    company.workstations[0].parts.gpu[0] = 'gpu-radeon-9700-pro';
    company.workstations[1] = ctx.WorkstationService.createWorkstation(1, 'basic-office-chassis', null, true);
    company.workstations[2] = ctx.WorkstationService.createWorkstation(2, 'pro-office-chassis', null, true);
    company.workstations[3] = ctx.WorkstationService.createWorkstation(3, 'basic-office-chassis', null, false);

    const result = ctx.WorkstationService.applyPlayerBaselineForLevel(company, 4);

    expect(result).toMatchObject({ ok: true, level: 4 });
    expect(result.upgradedSlots).toEqual([]);
    expect(result.upgradedChassisSlots.sort()).toEqual([0, 1, 2, 3]);
    expect(company.workstations[0].chassisId).toBe('accelerated-3d-chassis');
    expect(company.workstations[0].parts).toEqual({
      cpu: ['cpu-athlon-1ghz'],
      ram: ['ram-basic-1', null],
      gpu: ['gpu-radeon-9700-pro'],
      storage: ['storage-basic-1'],
    });
    expect(company.workstations[1]).toMatchObject({
      chassisId: 'accelerated-3d-chassis',
      occupied: true,
      state: 'occupied',
      parts: basicPartsInDualRamFrame(),
    });
    expect(company.workstations[2]).toMatchObject({
      chassisId: 'accelerated-3d-chassis',
      occupied: true,
      state: 'occupied',
      parts: {
        cpu: ['cpu-pentium-100'],
        ram: ['ram-32mb-edo', null],
        gpu: ['gpu-voodoo-1'],
        storage: ['storage-2gb-hdd'],
      },
    });
    expect(company.workstations[3]).toMatchObject({
      chassisId: 'accelerated-3d-chassis',
      occupied: false,
      state: 'vacant',
      parts: basicPartsInDualRamFrame(),
    });
  });
});

function loadWorkstationServiceRuntime() {
  return loadRefactorRuntime(['src/domain/workstation/workstation-service.js'], {
    GameManager: { uiSettings: {} },
  });
}

function loadMilestoneRuntime(saves) {
  return loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/domain/content/decisions/milestones.js'], {
    DecisionNotifications: {},
    GameManager: {
      company: null,
      gameTime: 0,
      SECONDS_PER_WEEK: 1,
      isIdle() {
        return true;
      },
      save(key) {
        saves.push({
          key,
          currentLevel: this.company.currentLevel,
          workstations: JSON.parse(JSON.stringify(this.company.workstations)),
        });
      },
      checkGameOver() {},
      pause() {},
      resume() {},
      reload() {},
      startNewGame() {},
    },
    General: {
      getWeekFromDateString() {
        return 0;
      },
      getMonthlyCosts() {
        return 0;
      },
    },
    VisualsManager: {
      nextLevel() {},
      loadStage() {},
      refreshLabCrew() {},
      updateProjectStatusCards() {},
    },
    Media: {
      createLevel2Notifications() {},
      createLevel4Notifications() {},
    },
    Tutorial: {
      level2() {},
      hwLabReady() {},
      rndLabReady() {},
    },
    UI: {
      getShortNumberString(value) {
        return String(value);
      },
      getLongNumberString(value) {
        return String(value);
      },
      fadeInTransitionOverlay(callback) {
        callback();
      },
      fadeOutTransitionOverlay(callback) {
        callback();
      },
    },
    NotificationType: {
      AutoPopup: 1,
    },
    Notification: function Notification(header, text, options) {
      if (header && typeof header === 'object') {
        Object.assign(this, header);
      } else {
        this.header = header;
        this.text = text;
        this.options = options;
      }
      this.flags = {};
      this.setFlag = function setFlag(key, value) {
        this.flags[key] = value;
      };
      this.adjustCash = function adjustCash() {};
    },
  });
}

function createCompany(ctx, options) {
  const currentWeek = options.currentWeek != null ? options.currentWeek : weekFromDate(1, 1, 1);
  const company = {
    currentLevel: options.currentLevel,
    maxStaff: options.maxStaff || 5,
    cash: options.cash || 1000000,
    cashLog: [],
    flags: {},
    gameLog: [{}],
    staff: [{ id: 0, slot: 0 }, { id: 1, slot: 1 }],
    notifications: [],
    activeNotifications: [],
    slot: options.slot || 'slot',
    currentWeek,
    workstations: {
      0: ctx.WorkstationService.createWorkstation(0, 'basic-office-chassis', null, true),
    },
    adjustCash(amount, label) {
      this.cash += amount;
      if (label) this.cashLog.push({ amount, label });
    },
    getCurrentDate() {
      return dateFromWeek(currentWeek);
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

function basicOfficeParts() {
  return {
    cpu: ['cpu-basic-1'],
    ram: ['ram-basic-1'],
    gpu: ['gpu-basic-1'],
    storage: ['storage-basic-1'],
  };
}

function basicPartsInDualRamFrame() {
  return {
    cpu: ['cpu-basic-1'],
    ram: ['ram-basic-1', null],
    gpu: ['gpu-basic-1'],
    storage: ['storage-basic-1'],
  };
}
