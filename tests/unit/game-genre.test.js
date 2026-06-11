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

  it('getAll returns six genres', () => {
    expect(GameGenre.getAll()).toHaveLength(6);
  });

  it('getGoldenRatio returns known weights', () => {
    expect(GameGenre.getGoldenRatio(GameGenre.Action)).toBe(1.8);
    expect(GameGenre.getGoldenRatio(GameGenre.Casual)).toBe(0.5);
  });

  it('getGenreWeighting reads weight vector by genre', () => {
    const weights = [1, 0.9, 0.8, 1.1, 1, 0.85];
    expect(GameGenre.getGenreWeighting(weights, GameGenre.RPG)).toBe(0.8);
    expect(GameGenre.getGenreWeighting(weights, GameGenre.Strategy)).toBe(1);
  });

  it('getGenreWeighting blends second genre', () => {
    const weights = [1, 1, 1, 1, 1, 1];
    const blended = GameGenre.getGenreWeighting(weights, GameGenre.Action, GameGenre.Casual);
    expect(blended).toBeCloseTo((1 + 2 * 1) / 3);
  });
});
