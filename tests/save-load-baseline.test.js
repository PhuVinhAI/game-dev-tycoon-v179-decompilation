import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime, repoRoot } from './helpers/game-runtime.js';

/**
 * Baseline regression Giai đoạn 1 — chỉ chốt save **version 8**.
 * Save v1–v7 ngoài phạm vi bắt buộc lộ trình NW/ESM.
 *
 * Contract bất biến:
 * - GameManager.VERSION = 8
 * - Body save: key "slot_<tênSlot>" (DataStore.saveToSlotAsync)
 * - Header save: key trùng tên slot (không tiền tố slot_)
 * - SaveGameData header: name, cash, fans, currentWeek, date, mods, pirateMode
 */

const BASELINE_VERSION = 8;
const BASELINE_BODY_KEYS = [
  'version',
  'slot',
  'gameTime',
  'playerPause',
  'systemPause',
  'timeModifier',
  'oldTimeModifier',
  'state',
  'currentMission',
  'currentResearches',
  'currentEngineDev',
  'currentHwProject',
  'currentRnDProject',
  'currentContract',
  'uiSettings',
  'flags',
  'spawnedPoints',
  'company',
  'missionXP',
  'featureXP',
];

const BASELINE_HEADER_KEYS = ['name', 'cash', 'fans', 'currentWeek', 'mods', 'date', 'pirateMode'];

describe('Giai đoạn 1: baseline save v8 contract', () => {
  it('giữ GameManager.VERSION = 8 và key top-level body save', () => {
    const source = readFileSync(join(repoRoot, 'src/core/game-manager.js'), 'utf8');

    expect(source).toMatch(/GameManager\s*=\s*\{\s*VERSION:\s*8\s*\}/);
    expect(BASELINE_BODY_KEYS).toEqual(expect.arrayContaining(['company', 'missionXP', 'featureXP']));
  });

  it('giữ format header SaveGameData', () => {
    const ctx = loadRefactorRuntime(['src/persistence/save-game-data.js']);
    const header = ctx.SaveGameData.parseFromHeaderData('slot1', {
      name: 'Studio',
      cash: 1000,
      fans: 5,
      currentWeek: 12,
      date: '2026-06-13T00:00:00.000Z',
      pirateMode: false,
    });

    expect(header).toMatchObject({
      slot: 'slot1',
      companyName: 'Studio',
      cash: 1000,
      fans: 5,
      currentWeek: 12,
      saveTime: '2026-06-13T00:00:00.000Z',
      mods: false,
      pirateMode: false,
    });
    expect(BASELINE_HEADER_KEYS.sort()).toEqual(
      ['cash', 'currentWeek', 'date', 'fans', 'mods', 'name', 'pirateMode'].sort()
    );
  });

  it('ghi body save vào key slot_<slot> và header vào key slot', () => {
    const storage = createLocalStorageMock();
    const ctx = loadRefactorRuntime(['src/persistence/data-store.js'], {
      window: { localStorage: storage },
      Logger: { LogInfo() {}, LogWarning() {}, LogError() {} },
    });

    ctx.DataStore.saveToSlotAsync('auto', '{"version":8}', () => {});
    ctx.DataStore.setValue('auto', '{"name":"Studio"}');

    expect(storage.getItem('slot_auto')).toBe('{"version":8}');
    expect(storage.getItem('auto')).toBe('{"name":"Studio"}');
  });

  it('không đổi save đã ở v8 khi gọi migrator', () => {
    const save = readV8MinimalFixture();
    const ctx = loadRefactorRuntime(['src/persistence/savegame-migrator.js'], {
      GameManager: { VERSION: BASELINE_VERSION },
    });
    const migrated = ctx.SavegameMigrator.migrate(save);

    expect(migrated).toBe(save);
    expect(migrated.version).toBe(BASELINE_VERSION);
  });

  it('đọc được fixture v8-minimal đã commit', () => {
    const fixture = readV8MinimalFixture();

    expect(fixture.version).toBe(BASELINE_VERSION);
    expect(fixture.company.name).toBe('Baseline Studio');
    expect(Object.keys(fixture).sort()).toEqual(expect.arrayContaining(BASELINE_BODY_KEYS.sort()));
  });
});

function readV8MinimalFixture() {
  return JSON.parse(
    readFileSync(join(repoRoot, 'tests/fixtures/save-baseline/v8-minimal.json'), 'utf8')
  );
}

function createLocalStorageMock() {
  const values = new Map();
  return {
    setItem(key, value) {
      values.set(key, String(value));
    },
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    removeItem(key) {
      values.delete(key);
    },
    clear() {
      values.clear();
    },
  };
}
