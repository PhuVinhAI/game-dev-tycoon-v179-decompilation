import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';
import '../setup/globals-shim.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

function runInGameContext(paths) {
  const sandbox = vm.createContext({ console, GameFlags: { ghg6: false } });
  vm.runInContext('String.prototype.localize = function() { return String(this); };', sandbox);
  for (const rel of paths) {
    vm.runInContext(readFileSync(join(root, rel), 'utf8'), sandbox);
  }
  return sandbox;
}

describe('GameGenre', () => {
  let GameGenre;

  beforeAll(() => {
    ({ GameGenre } = runInGameContext(['src/domain/models/game-genre.js']));
  });

  it('getAll returns the real-world timeline genre catalog', () => {
    expect(GameGenre.getAll().map((genre) => genre.id)).toEqual([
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
  });

  it('getGoldenRatio returns known weights', () => {
    expect(GameGenre.getGoldenRatio(GameGenre.Action)).toBe(1.8);
    expect(GameGenre.getGoldenRatio(GameGenre.Casual)).toBe(0.5);
    expect(GameGenre.getGoldenRatio(GameGenre.BattleRoyale)).toBe(1.8);
  });

  it('getGenreWeighting reads weight vector by genre', () => {
    const weights = GameGenre.getAll().map((genre, index) => index / 10);
    expect(GameGenre.getGenreWeighting(weights, GameGenre.RPG)).toBe(0.2);
    expect(GameGenre.getGenreWeighting(weights, GameGenre.Strategy)).toBe(0.4);
    expect(GameGenre.getGenreWeighting(weights, GameGenre.BattleRoyale)).toBe(1.9);
  });

  it('getGenreWeighting blends second genre', () => {
    const weights = [1, 1, 1, 1, 1, 1];
    const blended = GameGenre.getGenreWeighting(weights, GameGenre.Action, GameGenre.Casual);
    expect(blended).toBeCloseTo((1 + 2 * 1) / 3);
  });

  it('checks timeline availability from published dates', () => {
    expect(GameGenre.isAvailable(GameGenre.Action, { currentWeek: 0 })).toBe(true);
    expect(GameGenre.isAvailable(GameGenre.Casual, { currentWeek: 600 })).toBe(false);
    expect(GameGenre.isAvailable(GameGenre.Casual, { currentWeek: 620 })).toBe(true);
    expect(GameGenre.isAvailable(GameGenre.BattleRoyale, { currentWeek: 1150 })).toBe(false);
    expect(GameGenre.isAvailable(GameGenre.BattleRoyale, { currentWeek: 1160 })).toBe(true);
  });

  it('expands legacy six-value weight vectors to the full catalog order', () => {
    const expanded = GameGenre.expandLegacyWeightings([1, 0.9, 0.8, 0.7, 0.6, 0.5], { Shooter: 0.9 });

    expect(expanded).toHaveLength(GameGenre.getAll().length);
    expect(expanded[GameGenre.getIndexOf(GameGenre.Action)]).toBe(1);
    expect(expanded[GameGenre.getIndexOf(GameGenre.Shooter)]).toBe(0.9);
    expect(expanded[GameGenre.getIndexOf(GameGenre.Casual)]).toBe(0.5);
  });
});
