import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

function loadAchievementsRuntime() {
  return loadRefactorRuntime(
    ['src/domain/simulation/achievements.js'],
    {
      GameManager: { flags: {} },
      DataStore: {
        _achievements: { achieved: [] },
        getAchievements: function() { return this._achievements; },
        saveSettings: function() {}
      },
      GameGenre: {
        Action: { id: 'Action' },
        Adventure: { id: 'Adventure' },
        RPG: { id: 'RPG' },
        Simulation: { id: 'Simulation' },
        Strategy: { id: 'Strategy' },
        Shooter: { id: 'Shooter' },
        getGenreWeighting: function() { return 0; }
      }
    }
  );
}

function createJumpedCompany(level) {
  return {
    currentLevel: level,
    flags: { rndLabUnlocked: true },
    gameLog: runtimeArray([]),
    engines: [],
    staff: [],
    topScoreAchievements: 0
  };
}

function runtimeArray(items) {
  items.last = function(predicate) {
    if (!predicate) return this.length ? this[this.length - 1] : null;
    for (var i = this.length - 1; 0 <= i; i--) if (predicate(this[i])) return this[i];
    return null;
  };
  items.some = Array.prototype.some;
  return items;
}

describe('Achievements dev-mod unlock all regression', function() {
  it('không lỗi null title khi dev-mod nhảy thẳng tới level 3 với gameLog rỗng', function() {
    var ctx = loadAchievementsRuntime();

    expect(function() {
      ctx.Achievements.checkForNew(createJumpedCompany(3));
    }).not.toThrow();
  });

  it('không lỗi null title khi dev-mod nhảy thẳng tới level 4 với gameLog rỗng', function() {
    var ctx = loadAchievementsRuntime();

    expect(function() {
      ctx.Achievements.checkForNew(createJumpedCompany(4));
    }).not.toThrow();
  });
});
