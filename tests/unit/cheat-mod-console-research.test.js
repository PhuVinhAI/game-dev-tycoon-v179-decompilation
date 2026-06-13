import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { createGameSandbox, repoRoot } from '../helpers/game-runtime.js';

const cheatModSource = readFileSync(join(repoRoot, 'game/mods/CheatMod/source/source.js'), 'utf8');

describe('CheatMod mở phát triển console', () => {
  it('mở Hardware Lab qua cheat cũng mở Custom Game Engine để có tính năng console', () => {
    const customEngine = { id: 'Custom Engine', name: 'Custom Game Engine' };
    const sandbox = loadCheatModSandbox({ customEngine });

    sandbox.UI.pickCheatClick({ id: 'moveToLvl4' });

    expect(sandbox.GameManager.company.flags.hwLabUnlocked).toBe(true);
    expect(sandbox.GameManager.company.researchCompleted).toContain(customEngine);
    expect(sandbox.GameManager.company.availableResearch).not.toContain(customEngine);
  });

  it('tự vá save cũ đã mở lab nhưng thiếu Custom Game Engine khi mở menu console', () => {
    const customEngine = { id: 'Custom Engine', name: 'Custom Game Engine' };
    const sandbox = loadCheatModSandbox({ customEngine });

    sandbox.UI.showDevelopConsoleMenu({ id: 'develop-console' });

    expect(sandbox.GameManager.company.researchCompleted).toContain(customEngine);
    expect(sandbox.GameManager.company.availableResearch).not.toContain(customEngine);
    expect(sandbox.__showDevelopConsoleCalls).toBe(1);
  });
});

function loadCheatModSandbox({ customEngine }) {
  const company = {
    currentLevel: 4,
    flags: {},
    gameLog: [{}],
    researchCompleted: [],
    availableResearch: [customEngine],
    notifications: [],
    staff: [{}, {}],
    slot: 'slot-1',
  };

  const sandbox = createGameSandbox({
    $: createJQueryStub(),
    GameManager: {
      SECONDS_PER_WEEK: 1,
      company,
      currentResearches: [],
      gameTime: 0,
      uiSettings: {},
      _setupNewGame() {},
      updateCharacters() {},
      increaseResearchProgress() {},
      save() {},
      resume() {},
      pause() {},
      enableMediumContracts() {},
      getGUID() {
        return 'cheat-guid';
      },
      setBodyAndHead() {},
    },
    Research: {
      Sequels: { id: 'Sequels' },
      CasualGames: { id: 'Casual Games' },
      CustomEngine: customEngine,
    },
    Character: function Character(data) {
      Object.assign(this, data);
      this.flags = {};
      this.startAnimations = function() {};
    },
    UI: {
      showDevelopConsoleMenu() {
        sandbox.__showDevelopConsoleCalls += 1;
      },
      _showContextMenu() {},
      _resetBoostUI() {},
      reset() {},
      fadeInTransitionOverlay(callback) {
        callback();
      },
      fadeOutTransitionOverlay(callback) {
        callback();
      },
    },
    VisualsManager: {
      nextLevel() {},
      reloadAllCharacters() {},
      addComputer() {},
      refreshHiringButtons() {},
      refreshTrainingOverlays() {},
      loadStage() {},
      refreshLabCrew() {},
      updateProjectStatusCards() {},
      researchPoints: { updatePoints() {} },
    },
    Media: { createLevel4Notifications() {} },
    Tutorial: {
      hwLabReady() {},
      rndLabReady() {},
    },
    Notification: function Notification(header, text) {
      this.header = header;
      this.text = text;
    },
    Sound: { click() {} },
    TechTycoon: {
      eventKeys: { gameplay: { weekProceeded: 'weekProceeded' } },
      on() {},
      off() {},
    },
    Knowledge: {
      hasComboKnowledge() {
        return false;
      },
      hasTrainingKnowledge() {
        return false;
      },
      hasMissionWeightingKnowledge() {
        return false;
      },
      getPlatformGenreWeightingKnowledge() {
        return null;
      },
      getPlatformAudienceWeightingKnowledge() {
        return null;
      },
      getTopicAudienceWeightingKnowledge() {
        return null;
      },
    },
    GameTrends: { updateTrends() {} },
    General: {
      proceedOneWeek() {},
      getMission() {
        return null;
      },
    },
    Topics: { topics: [] },
    Platforms: {
      getAudienceWeighting() {
        return 0;
      },
    },
    LevelCalculator: {
      getXpForLevel() {
        return 0;
      },
      getLevel() {
        return 0;
      },
      getProgressToNextLevel() {
        return 0;
      },
      getXpToNextLevel() {
        return 0;
      },
    },
  });

  sandbox.__showDevelopConsoleCalls = 0;
  vm.runInContext(cheatModSource, sandbox, { filename: 'game/mods/CheatMod/source/source.js' });
  return sandbox;
}

function createJQueryStub() {
  const element = {
    append() {
      return this;
    },
    find() {
      return this;
    },
    empty() {
      return this;
    },
    html(value) {
      return value === undefined ? '' : this;
    },
    text(value) {
      return value === undefined ? '' : this;
    },
    val(value) {
      return value === undefined ? '' : this;
    },
    slider() {
      return this;
    },
    gdDialog() {
      return this;
    },
    scrollTop() {
      return this;
    },
    css() {
      return this;
    },
    animate() {
      return this;
    },
    offset() {
      return { top: 0 };
    },
  };

  return function jquery() {
    return element;
  };
}
