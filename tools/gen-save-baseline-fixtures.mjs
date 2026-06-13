import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from '../tests/helpers/game-runtime.js';

const BASELINE_VERSION = 8;

const v8Minimal = {
  version: BASELINE_VERSION,
  slot: 'baseline',
  gameTime: 0,
  playerPause: false,
  systemPause: false,
  timeModifier: 1,
  oldTimeModifier: 1,
  state: 0,
  currentMission: null,
  currentResearches: [],
  currentEngineDev: null,
  currentHwProject: null,
  currentRnDProject: null,
  currentContract: null,
  uiSettings: { speed: 1 },
  flags: { gameLengthModifier: 1 },
  spawnedPoints: 0,
  company: {
    name: 'Baseline Studio',
    cash: 50000,
    fans: 0,
    currentWeek: 1,
    staff: [{ id: 0, name: 'Player' }],
    gameLog: [],
    trashedGames: [],
    notifications: [],
    activeNotifications: [],
    licencedPlatforms: [],
    availablePlatforms: [],
    topics: [],
    researchCompleted: [],
    researchPoints: 0,
    flags: {},
    mods: false,
  },
  missionXP: [],
  featureXP: [],
};

const dir = join(repoRoot, 'tests/fixtures/save-baseline');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'v8-minimal.json'), `${JSON.stringify(v8Minimal, null, 2)}\n`);
console.log(`[save baseline] wrote v8-minimal.json to ${dir}`);
