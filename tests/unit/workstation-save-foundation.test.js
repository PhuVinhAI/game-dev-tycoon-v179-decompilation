import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Nền save Workstation', () => {
  it('tạo Workstation slot 0 cho ván mới và lưu theo Company', () => {
    const ctx = loadWorkstationRuntime();
    const company = new ctx.Company('Studio');
    const savedCompany = company.save();
    const savedCharacter = company.staff[0].save();

    expect(company.workstations[0]).toMatchObject({
      slot: 0,
      chassisId: 'basic-office-chassis',
      occupied: true,
      state: 'occupied',
      parts: createDefaultParts(),
    });
    expect(savedCompany.workstations[0]).toEqual(company.workstations[0]);
    expect(savedCharacter.workstation).toBeUndefined();
    expect(savedCharacter.workstationId).toBeUndefined();
  });

  it('save/load round-trip giữ Workstation, part và trạng thái vacant/occupied theo slot', () => {
    const ctx = loadWorkstationRuntime();
    const save = createCompanySaveFixture();
    save.workstations = {
      0: createSavedWorkstation(0, 'occupied'),
      2: createSavedWorkstation(2, 'vacant'),
    };

    const loaded = ctx.Company.load(save);
    const saved = loaded.save();

    expect(saved.workstations[0]).toMatchObject({
      slot: 0,
      occupied: true,
      state: 'occupied',
      parts: createDefaultParts(),
    });
    expect(saved.workstations[2]).toMatchObject({
      slot: 2,
      occupied: false,
      state: 'vacant',
      parts: createDefaultParts(),
    });
    expect(saved.staff.map((staff) => staff.slot)).toEqual([0, 1]);
  });

  it('tua lại đúng chuỗi ngẫu nhiên sau lần lưu đầu và khôi phục được bản lưu có bộ đếm null', () => {
    const ctx = loadWorkstationRuntime();
    const company = new ctx.Company('Studio');
    company.seed = 42;
    const saved = createCompanySaveFixture();
    saved.seed = company.seed;
    company._mersenneTwister = ctx.Company.load(saved)._mersenneTwister;
    company.getRandom();
    company.getRandom();

    const snapshot = JSON.parse(JSON.stringify(company.save()));
    expect(snapshot.randomCalled).toBe(2);
    expect(ctx.Company.load(snapshot).getRandom()).toBe(company.getRandom());
    snapshot.randomCalled = null;
    const legacy = ctx.Company.load(snapshot);
    expect(legacy.randomCalled).toBe(0);
    legacy.getRandom();
    expect(legacy.save().randomCalled).toBe(1);
  });

  it('lưu hàng đợi phát hành riêng với dự án đang phát triển', () => {
    const ctx = loadWorkstationRuntime();
    const save = createCompanySaveFixture();
    save.currentGame = { title: 'Dự án mới' };
    save.scheduledReleases = [{
      title: 'Game chờ phát hành',
      releasePlan: { scheduledWeek: 17 },
      flags: { scheduledContract: { type: 'gameContract', refNumber: 2 } },
    }];
    const loaded = ctx.Company.load(save).save();
    expect(loaded.currentGame).toEqual(save.currentGame);
    expect(loaded.scheduledReleases).toEqual(save.scheduledReleases);
  });

  it('migrate save v8 thiếu Workstation lên v10 và không đổi tiền hoặc dữ liệu staff', () => {
    const ctx = loadMigrationRuntime();
    const save = {
      version: 8,
      company: {
        cash: 123456,
        cashLog: [{ amount: 10, label: 'seed' }],
        staff: [
          { id: 0, slot: 0, salary: 0, dF: 0.6, tF: 0.6 },
          { id: 7, slot: 3, salary: 50000, dF: 0.4, tF: 0.8 },
        ],
      },
    };

    const migrated = ctx.SavegameMigrator.migrate(save);

    expect(migrated.version).toBe(10);
    expect(migrated.company.cash).toBe(123456);
    expect(migrated.company.cashLog).toEqual([{ amount: 10, label: 'seed' }]);
    expect(migrated.company.staff).toEqual([
      { id: 0, slot: 0, salary: 0, dF: 0.6, tF: 0.6 },
      { id: 7, slot: 3, salary: 50000, dF: 0.4, tF: 0.8 },
    ]);
    expect(migrated.company.workstations[0]).toMatchObject({ slot: 0, occupied: true, state: 'occupied' });
    expect(migrated.company.workstations[3]).toMatchObject({ slot: 3, occupied: true, state: 'occupied' });
    expect(migrated.upgradeHistory.map((entry) => [entry.from, entry.to])).toEqual([[8, 9], [9, 10]]);
  });

  it('load phòng thủ khi thiếu Workstation field hoặc thiếu part id', () => {
    const ctx = loadWorkstationRuntime();
    const missingFieldSave = createCompanySaveFixture();
    delete missingFieldSave.workstations;

    const missingFieldCompany = ctx.Company.load(missingFieldSave);
    expect(missingFieldCompany.workstations[0].parts).toEqual(createDefaultParts());
    expect(missingFieldCompany.workstations[1]).toMatchObject({ slot: 1, occupied: true });

    const missingPartSave = createCompanySaveFixture();
    missingPartSave.workstations = {
      0: {
        slot: 0,
        chassisId: 'unknown-chassis',
        parts: { cpu: 'missing-cpu' },
        state: 'occupied',
      },
    };

    const missingPartCompany = ctx.Company.load(missingPartSave);
    expect(missingPartCompany.workstations[0].parts).toEqual(createEmptyBasicParts());
    expect(missingPartCompany.workstations[0]).toMatchObject({
      chassisId: 'basic-office-chassis',
      occupied: true,
      state: 'occupied',
    });
  });
});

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

function loadMigrationRuntime() {
  return loadRefactorRuntime(['src/domain/workstation/workstation-service.js', 'src/persistence/savegame-migrator.js'], {
    GameManager: { VERSION: 10 },
    GameFlags: { ghg6: false },
    PlatformShim: {
      ISWIN8: false,
      getVersion() {
        return '1.7.9';
      },
    },
  });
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
        return [
          { id: 'FeatureA' },
          { id: 'SpecialA' },
          { id: 'CustomEngine' },
        ];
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
    cash: 1000,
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
    staff: [
      createStaffSave(0, 'Player', 0),
      createStaffSave(5, 'Dev', 1),
    ],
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
    parts: createDefaultParts(),
    occupied: state === 'occupied',
    state,
  };
}

function createDefaultParts() {
  return {
    cpu: ['cpu-basic-1'],
    ram: ['ram-basic-1'],
    gpu: ['gpu-basic-1'],
    storage: ['storage-basic-1'],
  };
}

function createEmptyBasicParts() {
  return {
    cpu: [null],
    ram: [null],
    gpu: [null],
    storage: [null],
  };
}
