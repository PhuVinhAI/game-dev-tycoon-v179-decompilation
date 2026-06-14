import { describe, expect, it } from 'vitest';
import { getRuntimePair, loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Layer 2 behavioral parity: model basics', () => {
  const runtimes = getRuntimePair({
    refactorPaths: [
      'src/domain/models/game-state.js',
      'src/domain/models/game-genre.js',
      'src/domain/models/genre.js',
      'src/persistence/save-game-data.js',
    ],
    monolithModules: ['GameState', 'GameGenre', 'Genre', 'SaveGameData'],
  });

  it.each(runtimes)('$name keeps GameState enum values', ({ ctx }) => {
    expect(ctx.GameState).toEqual({
      notStarted: 0,
      concept: 1,
      development: 2,
      publishing: 3,
      released: 4,
    });
  });

  it('refactor keeps expanded GameGenre weighting behavior', () => {
    const ctx = loadRefactorRuntime(['src/domain/models/game-genre.js']);
    const weights = ctx.GameGenre.getAll().map((genre, index) => index / 10);

    expect(ctx.GameGenre.getAll().map((genre) => genre.id)).toEqual([
      'Action',
      'Adventure',
      'RPG',
      'Simulation',
      'Strategy',
      'Shooter',
      'Platformer',
      'Sports',
      'Racing',
      'Puzzle',
      'Fighting',
      'Horror',
      'Stealth',
      'Rhythm',
      'VisualNovel',
      'Casual',
      'Sandbox',
      'Survival',
      'MOBA',
      'BattleRoyale',
    ]);
    expect(ctx.GameGenre.getGoldenRatio(ctx.GameGenre.Action)).toBe(1.8);
    expect(ctx.GameGenre.getGoldenRatio(ctx.GameGenre.Casual)).toBe(0.5);
    expect(ctx.GameGenre.getGoldenRatio(ctx.GameGenre.Action, ctx.GameGenre.Casual)).toBeCloseTo(
      (2 * 1.8 + 0.5) / 3
    );
    expect(ctx.GameGenre.getGenreWeighting(weights, ctx.GameGenre.RPG)).toBe(0.2);
    expect(ctx.GameGenre.getGenreWeighting(weights, ctx.GameGenre.BattleRoyale)).toBe(1.9);
    expect(ctx.GameGenre.getGenreWeighting(weights, ctx.GameGenre.Action, ctx.GameGenre.Casual)).toBeCloseTo(
      (1.5 + 2 * 0) / 3
    );
    expect(ctx.GameGenre.getGenreWeighting(undefined, ctx.GameGenre.Action)).toBe(1);
  });

  it.each(runtimes)('$name keeps Genre save/load behavior', ({ ctx }) => {
    const genre = new ctx.Genre('Custom');
    expect(genre.save()).toEqual({ name: 'Custom' });
    expect(ctx.Genre.load({ name: 'Loaded' }).save()).toEqual({ name: 'Loaded' });
  });

  it.each(runtimes)('$name keeps SaveGameData header parsing behavior', ({ ctx }) => {
    expect(ctx.SaveGameData.parseFromHeaderData(1, null)).toBeNull();

    const parsedObject = ctx.SaveGameData.parseFromHeaderData(2, {
      name: 'Studio',
      cash: 123,
      fans: 456,
      currentWeek: 78,
      date: 999,
      pirateMode: true,
    });
    expect(snapshotSaveHeader(parsedObject)).toEqual({
      slot: 2,
      companyName: 'Studio',
      cash: 123,
      fans: 456,
      currentWeek: 78,
      saveTime: 999,
      mods: false,
      pirateMode: true,
    });

    const parsedString = ctx.SaveGameData.parseFromHeaderData(
      3,
      JSON.stringify({ name: 'JSON Studio', cash: 1, fans: 2, currentWeek: 3, date: 4, mods: true })
    );
    expect(snapshotSaveHeader(parsedString)).toEqual({
      slot: 3,
      companyName: 'JSON Studio',
      cash: 1,
      fans: 2,
      currentWeek: 3,
      saveTime: 4,
      mods: true,
      pirateMode: undefined,
    });
  });
});

describe('Layer 2 behavioral parity: LevelCalculator', () => {
  const runtimes = getRuntimePair({
    refactorPaths: ['src/domain/simulation/level-calculator.js'],
    monolithModules: ['LevelCalculator'],
    extraGlobals: {
      Research: {
        getAllItems() {
          return withFirst([
            { id: 'FeatureA', experience: 0 },
            { id: 'FeatureB', experience: 350 },
            { id: 'FeatureC', experience: 1600 },
          ]);
        },
      },
      Missions: {
        getMissionWithId(id) {
          return { id, experience: id === 'Graphic' ? 900 : 0 };
        },
      },
    },
  });

  it.each(runtimes)('$name maps XP to levels and progress', ({ ctx }) => {
    const calc = ctx.LevelCalculator;
    expect(calc.getLevel(0)).toBe(1);
    expect(calc.getLevel(349)).toBe(1);
    expect(calc.getLevel(350)).toBe(2);
    expect(calc.getLevel(900)).toBe(3);
    expect(calc.getLevel(100000)).toBe(15);
    expect(calc.getLevelBonusFactor(0)).toBe(1);
    expect(calc.getLevelBonusFactor(350)).toBe(1.05);
    expect(calc.getXpForLevel(1)).toBe(0);
    expect(calc.getXpForLevel(2)).toBe(350);
    expect(Number.isNaN(calc.getXpForLevel(2.5))).toBe(true);
    expect(calc.getXpToNextLevel(350)).toBe(900);
    expect(calc.getProgressToNextLevel(350)).toBe(0);
    expect(calc.getProgressToLevel(3, 625)).toBe(50);
    expect(calc.getLevelFractional(625)).toBe(2.5);
  });

  it.each(runtimes)('$name reads feature and mission XP', ({ ctx }) => {
    const calc = ctx.LevelCalculator;
    expect(calc.getFeatureExperience({}, 'FeatureB')).toBe(350);
    expect(calc.getFeatureLevel({}, 'FeatureC')).toBe(4);
    expect(calc.getFeatureLevel({}, 'Missing')).toBe(0);
    expect(calc.getMissionLevel('Graphic')).toBe(3);
    expect(calc.getMissionLevel({ id: 'Direct', experience: 1600 })).toBe(4);
  });
});

describe('Layer 2 behavioral parity: ResourceKeys and sprite sheets', () => {
  it.each(
    getRuntimePair({
      refactorPaths: ['src/core/resource-keys.js'],
      monolithModules: ['ResourceKeys'],
      extraGlobals: {
        PlatformShim: { ISLOWRES: false },
        $: Object.assign(function () {}, {
          extend(target, ...sources) {
            return Object.assign(target, ...sources);
          },
        }),
      },
    })
  )('$name returns level resource groups', ({ ctx }) => {
    expect(ctx.ResourceKeys.getLevelResources(1)).toContain('./images/level1.png');
    expect(ctx.ResourceKeys.getLevelResources(2)).toContain('./images/superb/level2.png');
    expect(ctx.ResourceKeys.getLevelResources(3, 4)).toContain('./images/superb/level3.png');
    expect(ctx.ResourceKeys.getLevelResources(3, 4)).toContain('./images/superb/level4.png');
  });

  it.each(
    getRuntimePair({
      refactorPaths: ['src/core/resource-keys.js'],
      monolithModules: ['ResourceKeys'],
      extraGlobals: {
        PlatformShim: { ISLOWRES: true },
        $: Object.assign(function () {}, {
          extend(target, ...sources) {
            return Object.assign(target, ...sources);
          },
        }),
      },
    })
  )('$name switches level images in low-res mode', ({ ctx }) => {
    expect(ctx.ResourceKeys.getLevelResources(1)).toContain('./images1366/level1.png');
    expect(ctx.ResourceKeys.getLevelResources(2)).toContain('./images1366/superb/level2.png');
  });

  it.each([
    ['lowres', true],
    ['hires', false],
  ])('keeps AnimationSpriteSheets keys in %s mode', (_, isLowres) => {
    const pair = getRuntimePair({
      refactorPaths: [
        'src/presentation/visuals/sprite-sheets/animation-sprite-sheets.js',
        'src/presentation/visuals/sprite-sheets/animation-sprite-sheets-lowres.js',
        'src/presentation/visuals/sprite-sheets/animation-sprite-sheets-hires.js',
      ],
      monolithModules: ['AnimationSpriteSheets'],
      extraGlobals: { PlatformShim: { ISLOWRES: isLowres } },
    });
    const [refactor, monolith] = pair.map(({ ctx }) => Object.keys(ctx.AnimationSpriteSheets).sort());
    expect(refactor).toEqual(monolith);
    expect(refactor).toHaveLength(307);
  });
});

function snapshotSaveHeader(data) {
  return {
    slot: data.slot,
    companyName: data.companyName,
    cash: data.cash,
    fans: data.fans,
    currentWeek: data.currentWeek,
    saveTime: data.saveTime,
    mods: data.mods,
    pirateMode: data.pirateMode,
  };
}

function withFirst(items) {
  items.first = function (predicate) {
    if (!predicate) return this.length ? this[0] : null;
    for (let i = 0; i < this.length; i++) {
      if (predicate(this[i])) return this[i];
    }
    return null;
  };
  return items;
}
