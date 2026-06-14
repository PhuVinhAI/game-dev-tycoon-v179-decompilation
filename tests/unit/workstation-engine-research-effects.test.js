import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime, repoRoot } from '../helpers/game-runtime.js';

describe('Workstation effect cho engine/research và phạm vi activity', () => {
  it('engine creation dùng Workstation từng staff để điều chỉnh speed và output part efficiency', () => {
    const ctx = loadCharacterRuntime();
    const company = createCompany(ctx, {
      weakSlots: [1],
      strongSlots: [2],
      currentWeek: weekFromDate(25, 1, 1),
    });
    const weak = createCharacter(ctx, { id: 1, slot: 1, name: 'Dev yếu' });
    const strong = createCharacter(ctx, { id: 2, slot: 2, name: 'Dev mạnh' });
    company.staff = runtimeArray([weak, strong]);
    ctx.GameManager.company = company;
    ctx.GameManager.currentEngineDev = createEngineDev();

    weak._resetEngineWork();
    strong._resetEngineWork();
    weak._doEngineWork(1000);
    strong._doEngineWork(1000);

    expect(weak.engineProgress.points).toBeLessThan(strong.engineProgress.points);
    expect(weak.engineProgress.research).toBeLessThan(strong.engineProgress.research);

    const enginePart = ctx.GameManager.currentEngineDev.parts[0];
    ctx.GameManager.currentEngineDev.remainingPointsDisplay = 100;
    ctx.GameManager.increaseDisplayEnginePoints(weak, 1);
    ctx.GameManager.increaseDisplayEnginePoints(strong, 1);

    expect(enginePart.efficiencyPoints).toHaveLength(2);
    expect(enginePart.efficiencyPoints[0]).toBeLessThan(enginePart.efficiencyPoints[1]);
  });

  it('research dùng Workstation từng staff để điều chỉnh progress và output XP khi hoàn tất', () => {
    const ctx = loadCharacterRuntime();
    const weakResearch = createResearchDefinition('weakResearch');
    const strongResearch = createResearchDefinition('strongResearch');
    ctx.Research.items = runtimeArray([weakResearch, strongResearch]);

    const weakCompany = createCompany(ctx, {
      weakSlots: [1],
      currentWeek: weekFromDate(25, 1, 1),
      availableResearch: runtimeArray([weakResearch]),
    });
    const strongCompany = createCompany(ctx, {
      strongSlots: [2],
      currentWeek: weekFromDate(25, 1, 1),
      availableResearch: runtimeArray([strongResearch]),
    });
    const weak = createCharacter(ctx, { id: 1, slot: 1, name: 'Dev yếu' });
    const strong = createCharacter(ctx, { id: 2, slot: 2, name: 'Dev mạnh' });

    ctx.GameManager.company = weakCompany;
    ctx.GameManager.currentResearches = runtimeArray([{ id: weakResearch.id, type: 'research', progress: 0, duration: 1000, staffId: weak.id }]);
    weakCompany.staff = runtimeArray([weak]);
    weak.currentResearch = ctx.GameManager.currentResearches[0];
    weak._doResearch(500);
    const weakProgress = weak.currentResearch.progress;
    ctx.GameManager.finishResearch(weak);

    ctx.GameManager.company = strongCompany;
    ctx.GameManager.currentResearches = runtimeArray([{ id: strongResearch.id, type: 'research', progress: 0, duration: 1000, staffId: strong.id }]);
    strongCompany.staff = runtimeArray([strong]);
    strong.currentResearch = ctx.GameManager.currentResearches[0];
    strong._doResearch(500);
    const strongProgress = strong.currentResearch.progress;
    ctx.GameManager.finishResearch(strong);

    expect(weakProgress).toBeLessThan(strongProgress);
    expect(weakResearch.experience).toBeLessThan(strongResearch.experience);
    expect(weakResearch.workstationOutputPoints).toBeLessThan(strongResearch.workstationOutputPoints);
    expect(ctx.GameManager.currentResearches.length).toBe(0);
  });

  it('training, vacation và idle không nhận modifier Workstation', () => {
    const ctx = loadCharacterRuntime();
    const company = createCompany(ctx, {
      weakSlots: [1],
      currentWeek: weekFromDate(25, 1, 1),
    });
    const training = { id: 'training-speed', basePoints: 10, tF: 0, dF: 0, rF: 0, sF: 1, maxP: 1000, isTraining: true };
    ctx.Training.items = runtimeArray([training]);
    const staff = createCharacter(ctx, { id: 1, slot: 1, name: 'Dev yếu' });
    company.staff = runtimeArray([staff]);
    ctx.GameManager.company = company;
    ctx.GameManager.currentResearches = runtimeArray([{ id: training.id, type: 'training', progress: 0, duration: 1000, isTraining: true, staffId: staff.id, lastSpawnTick: -2000 }]);
    staff.currentResearch = ctx.GameManager.currentResearches[0];
    staff._doResearch(500);

    expect(staff.currentResearch.progress).toBe(0.5);
    expect(staff.currentResearch.workstationOutputFactor).toBeUndefined();

    staff.goOnVacation();
    expect(staff.state).toBe(ctx.CharacterState.Vacation);
    expect(staff.currentResearch).toBeNull();

    const beforeEfficiency = staff.efficiency;
    staff.currentAnimation = 'sitBack';
    staff.flags.relaxGained = 0;
    staff.relaxDelta = 0;
    staff._doRelax(100);
    expect(staff.efficiency).toBeGreaterThanOrEqual(beforeEfficiency);

    staff.state = ctx.CharacterState.Idle;
    staff.working = false;
    staff.currentAnimation = null;
    const beforeBoost = staff.boostRechargeProgress || 0;
    staff.tick();
    expect(staff.state).toBe(ctx.CharacterState.Idle);
    expect(staff.currentResearch).toBeNull();
    expect(staff.boostRechargeProgress || 0).toBeGreaterThanOrEqual(beforeBoost);
  });

  it('core Workstation UI có đủ icon tĩnh, không phụ thuộc TAG_Mod/Lucide runtime/node_modules và có CSS chống override shared container', () => {
    const serviceSource = readFileSync(join(repoRoot, 'src/domain/workstation/workstation-service.js'), 'utf8');
    const html = readFileSync(join(repoRoot, 'game/defaultBrowser.html'), 'utf8');
    const css = readFileSync(join(repoRoot, 'game/css/layout.css'), 'utf8');

    [
      'icon_workstation.svg',
      'icon_cpu.svg',
      'icon_ram.svg',
      'icon_gpu.svg',
      'icon_storage.svg',
      'icon_upgrade.svg',
      'icon_sell.svg',
      'icon_warning.svg',
      'icon_confirm.svg',
      'icon_cancel.svg',
    ].forEach((iconName) => {
      expect(readFileSync(join(repoRoot, 'game/images/workstation', iconName), 'utf8')).toContain('<svg');
    });

    expect(serviceSource).not.toMatch(/tagMod|TAG_Mod|lucide-static|node_modules/);
    expect(html).not.toMatch(/lucide-static|node_modules|type="module"|tagMod/);
    expect(css).toContain('#workstationDialog.windowBorder');
    expect(css).toContain('#buyWorkstationDialog .workstationActionButton');
    expect(css).toMatch(/#workstationDialog \.okButtonWrapper\s*\{[^}]*display: flex;[^}]*justify-content: center;/s);
    expect(css).toMatch(/#buyWorkstationDialog \.workstationActionButton,\s*#workstationDialog \.workstationActionButton\s*\{[^}]*display: inline-flex;[^}]*align-items: center;[^}]*justify-content: center;[^}]*gap: 12px;[^}]*text-align: center;/s);
    expect(css).toMatch(/#buyWorkstationDialog \.workstationActionButton:before,\s*#workstationDialog \.workstationActionButton:before\s*\{[^}]*content: '';[^}]*width: 22px;[^}]*height: 22px;[^}]*flex: 0 0 22px;/s);
    expect(css).toMatch(/#workstationDialog \.workstationActionButton\s*\{[^}]*position: relative;[^}]*margin: 0 6px;[^}]*padding: 0 18px;/s);
    expect(css).toMatch(/\.buyWorkstationButton \.hireButtonLabel\s*\{[^}]*padding-left: 24px;[^}]*background-position: 6px center;/s);
    expect(css).toMatch(/\.workstationPresetName\s*\{[^}]*margin-right: 330px;[^}]*font-size: 13pt;/s);
    expect(css).toMatch(/\.workstationPresetStatus\s*\{[^}]*margin-right: 330px;[^}]*font-size: 8pt;/s);
    expect(css).toMatch(/\.workstationPresetCost\s*\{[^}]*font-size: 10pt;[^}]*line-height: 13px;[^}]*max-width: 320px;[^}]*text-align: right;[^}]*white-space: nowrap;/s);
    expect(css).toMatch(/#gameDefinition \.dialogScreen2 \.featureSelectionContainer\s*\{[^}]*height: 350px;/s);
    expect(css).toMatch(/#gameDefinition \.dialogScreen2 \.workstationProjectWarning\.showState \+ \.featureSelectionContainer\s*\{[^}]*height: 320px;/s);
    expect(css).toMatch(/#gameDefinition \.dialogScreen2 \.centeredButtonWrapper\s*\{[^}]*position: absolute;[^}]*bottom: 32px;/s);
    expect(css).toMatch(/\.workstationDetailBody\s*\{[^}]*bottom: 108px;/s);
    expect(css).toContain('icon_confirm.svg');
    expect(css).toContain('icon_upgrade.svg');
    expect(css).toContain('icon_sell.svg');
  });
});

function loadCharacterRuntime() {
  return loadRefactorRuntime(
    ['src/domain/workstation/workstation-service.js', 'src/domain/models/character.js', 'src/core/game-manager.js'],
    {
      GameManager: {
        uiSettings: {},
        gameTime: 500,
        SECONDS_PER_WEEK: 4,
        company: null,
        currentFeature: null,
        currentEngineDev: null,
        currentResearches: [],
        addTickListener() {},
        staffCountWorkingOnFeature() {
          return 1;
        },
        autoSave() {},
        showPendingNotifications() {},
        IsAnimationSwitchAllowed() {
          return false;
        },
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
        getAvailableEngineParts(company) {
          return company.engineParts || [];
        },
      },
      Research: {
        items: [],
        getAllItems() {
          return this.items;
        },
        getEnginePoints(part) {
          return part.enginePoints || 0;
        },
        getEngineCost(part) {
          return part.engineCost || 0;
        },
        getDuration(item) {
          return item.duration || 1000;
        },
        getPointsCost() {
          return 0;
        },
        getResearchCost() {
          return 0;
        },
        checkForNewResearch() {},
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
        levelOverlay: {
          startWaterCooler() {},
        },
        getCharacterOverlay() {
          return {
            continueSitBack() {},
            spawnPoint() {},
            spawnBugRemovePoint() {},
            saveState() {
              return {};
            },
            startResearching() {},
            finishResearching() {},
            saySomething() {},
            animateTrainingProgress() {},
            setOnFire() {},
            startSitBackLoop() {},
          };
        },
        updatePoints() {},
        startCreateEngine() {},
        updateEngineStatus() {},
        finishEngine() {},
        removeStaff() {},
      },
      Missions: {
        BASE_ENGINE_DURATION: 1000,
        BASE_POINTS: 10,
        BASE_RESEARCH_POINTS: 4,
      },
      Training: {
        items: [],
        getAllTrainings() {
          return this.items;
        },
      },
      Tutorial: {
        needsAHoliday() {},
        creatingEngine() {},
        researchedCustomEngine() {},
        researchedEnginePart() {},
        firstEngine() {},
      },
      GameFlags: { G782: true, ghg6: false },
      window: {
        setTimeout() {},
      },
      requestAnimFrame() {},
      document: {
        getElementById() {
          return null;
        },
      },
      setInterval() {},
      createjs: {
        Ticker: {
          setPaused() {},
        },
        Tween: {
          tick() {},
        },
      },
      SettingsGameplay: {
        isFrameSkipEnabled() {
          return false;
        },
      },
      CanvasManager: {
        update() {},
      },
      DataStore: {
        getValue() {},
        setValue() {},
      },
      UI: {},
      TechTycoon: {
        eventKeys: {
          gameplay: {
            researchStarted: 'researchStarted',
            researchCompleted: 'researchCompleted',
            trainingFinished: 'trainingFinished',
            engineStarted: 'engineStarted',
            engineFinished: 'engineFinished',
          },
        },
        fire() {},
      },
      Knowledge: {
        setTrainingKnowledge() {},
      },
      Topics: { topics: [] },
      Sound: {
        playSoundOnce() {},
      },
      Notification: function Notification(header, text, options) {
        this.header = header;
        this.text = text;
        if (options) Object.assign(this, options);
      },
      NotificationType: {
        Others: 'Others',
        AutoPopup: 'AutoPopup',
      },
    }
  );
}

function createCompany(ctx, options) {
  const staff = runtimeArray([]);
  staff.remove = function remove(item) {
    const index = this.indexOf(item);
    if (index >= 0) this.splice(index, 1);
    return this;
  };
  const company = {
    currentLevel: 4,
    maxStaff: 7,
    cash: 1000000,
    cashLog: [],
    flags: { currentZone: 1 },
    currentWeek: options.currentWeek,
    currentGame: {
      title: 'Test Game',
      gameSize: 'large',
      features: [{ id: '3D Graphics V5', category: 'Graphic', v: 10 }],
      flags: {},
      freeBugCount: 0,
      bugs: 0,
      hypePoints: 0,
    },
    staff,
    workstations: {},
    researchPoints: 100,
    availableResearch: options.availableResearch || runtimeArray([]),
    researchCompleted: runtimeArray([]),
    engineParts: runtimeArray([]),
    engines: runtimeArray([]),
    notifications: runtimeArray([]),
    topics: runtimeArray([]),
    scheduledStoriesShown: runtimeArray([]),
    gameLog: runtimeArray([{ releaseWeek: 0 }]),
    getRandom() {
      return 0.99;
    },
    getCurrentDate() {
      return dateFromWeek(this.currentWeek);
    },
    adjustCash(amount, label) {
      this.cash += amount;
      if (label) this.cashLog.push({ amount, label });
    },
    canDevelopEngine() {
      return true;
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

function createCharacter(ctx, options) {
  const character = new ctx.Character({
    id: options.id,
    name: options.name,
    slot: options.slot,
    dF: 1,
    tF: 1,
    speedF: 1,
    qualityF: 1,
    researchF: 1,
    salary: 0,
    efficiency: 1,
    state: ctx.CharacterState.Researching,
    working: true,
    flags: { nextVacation: 999999 },
    spawnedPoints: [],
    boostRechargeProgress: 0,
    boostLevel: 0,
    maxBoostLevel: 1,
  });
  character.currentAnimation = 'typing';
  character.spawnedTypes = [];
  character.spawnPoints = function(count, type) {
    for (let i = 0; i < count; i++) {
      if (type === 'e') ctx.GameManager.increaseEnginePoints();
      this.spawnedTypes.push(type);
    }
  };
  return character;
}

function createEngineDev() {
  return {
    name: 'Engine X',
    progress: 0,
    cost: 0,
    technologyPoints: 100,
    remainingPoints: 100,
    remainingPointsDisplay: 100,
    parts: [
      {
        id: '3D Graphics V5',
        name: '3D Graphics V5',
        category: 'Graphic',
        v: 10,
        techLevel: 5,
        enginePoints: 100,
      },
    ],
    currentPart: null,
  };
}

function createResearchDefinition(id) {
  return {
    id,
    name: id,
    category: 'Graphic',
    v: 10,
    duration: 1000,
    showXPGain: true,
    experience: 0,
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

function runtimeArray(items) {
  const array = items || [];
  array.first = function first(predicate) {
    if (!predicate) return this.length ? this[0] : null;
    for (let i = 0; i < this.length; i++) if (predicate(this[i])) return this[i];
    return null;
  };
  array.last = function last(predicate) {
    if (!predicate) return this.length ? this[this.length - 1] : null;
    for (let i = this.length - 1; i >= 0; i--) if (predicate(this[i])) return this[i];
    return null;
  };
  array.remove = function remove(item) {
    const index = this.indexOf(item);
    if (index >= 0) this.splice(index, 1);
    return this;
  };
  array.addRange = function addRange(source) {
    for (let i = 0; source && i < source.length; i++) this.push(source[i]);
  };
  array.except = function except(excluded) {
    const result = runtimeArray([]);
    for (let i = 0; i < this.length; i++) {
      if (excluded.indexOf(this[i]) === -1) result.push(this[i]);
    }
    return result;
  };
  array.sum = function sum(selector) {
    let total = 0;
    for (let i = 0; i < this.length; i++) total += selector ? selector(this[i]) : this[i];
    return total;
  };
  array.average = function average(selector) {
    return this.length ? this.sum(selector) / this.length : 0;
  };
  return array;
}
