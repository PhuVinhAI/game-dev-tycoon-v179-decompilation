import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from './helpers/game-runtime.js';

describe('Platform id và icon theo tên thật', () => {
  it('dùng id gọn không dấu cách cho platform gốc', () => {
    const ctx = loadPlatformRuntime();

    expect(ctx.Platforms.allPlatforms.map((platform) => platform.id)).toEqual([
      'PC',
      'C64',
      'NES',
      'MasterSystem',
      'GameBoy',
      'GameGear',
      'Genesis',
      'SNES',
      'PS1',
      'N64',
      'Dreamcast',
      'PS2',
      'Xbox',
      'GameCube',
      'NDS',
      'PSP',
      'Xbox360',
      'Wii',
      'PS3',
      'iPhone',
      'iPad',
      'Surface',
      'WiiU',
      'Ouya',
      'XboxOne',
      'PS4',
      'Switch',
      'XboxSeriesX',
      'PS5',
    ]);
    expect(ctx.Platforms.allPlatforms.every((platform) => !/\s/.test(platform.id))).toBe(true);
  });

  it('giữ tên hiển thị là tên thương mại thật', () => {
    const ctx = loadPlatformRuntime();

    expect(getPlatform(ctx, 'C64').name).toBe('Commodore 64');
    expect(getPlatform(ctx, 'MasterSystem').name).toBe('Master System');
    expect(getPlatform(ctx, 'PS2').name).toBe('PlayStation 2');
    expect(getPlatform(ctx, 'Switch').name).toBe('Nintendo Switch');
    expect(getPlatform(ctx, 'XboxSeriesX').name).toBe('Xbox Series X');
  });

  it('ảnh platform dùng tên file gọn mới', () => {
    const ctx = loadPlatformRuntime();

    expect(ctx.Platforms.getPlatformImage(getPlatform(ctx, 'C64'))).toBe('./images/platforms/C64.png');
    expect(ctx.Platforms.getPlatformImage(getPlatform(ctx, 'MasterSystem'))).toBe('./images/platforms/MasterSystem.png');
    expect(ctx.Platforms.getPlatformImage(getPlatform(ctx, 'GameCube'))).toBe('./images/platforms/superb/GameCube.png');
    expect(ctx.Platforms.getPlatformImage(getPlatform(ctx, 'Switch'))).toBe('./images/platforms/superb/Switch.png');
    expect(ctx.Platforms.getPlatformImage(getPlatform(ctx, 'XboxSeriesX'))).toBe('./images/platforms/superb/XboxSeriesX.png');
  });

  it('máy cầm tay và di động không hỗ trợ game large/AAA', () => {
    const ctx = loadPlatformRuntime();

    for (const id of ['GameBoy', 'GameGear', 'iPhone', 'PSP', 'NDS']) {
      expect(ctx.Platforms.doesPlatformSupportGameSize(getPlatform(ctx, id), 'large')).toBe(false);
      expect(ctx.Platforms.doesPlatformSupportGameSize(getPlatform(ctx, id), 'aaa')).toBe(false);
    }
  });
});

function loadPlatformRuntime() {
  return loadRefactorRuntime(['src/domain/content/platforms.js'], {
    GameGenre: {
      Action: 'Action',
      Adventure: 'Adventure',
      RPG: 'RPG',
      Simulation: 'Simulation',
      Strategy: 'Strategy',
      Casual: 'Casual',
    },
    GameFlags: {
      MULTIPLATFORM_WEIGHTING: 0.8,
      CONSOLE_SALES_LENGTH: 144,
    },
    GameManager: {
      company: { currentWeek: 0, flags: {}, availablePlatforms: [], licencedPlatforms: [] },
    },
    General: {
      getWeekFromDateString(dateString) {
        const parts = dateString.split('/').map(Number);
        return 48 * (parts[0] - 1) + 4 * (parts[1] - 1) + (parts[2] - 1);
      },
    },
  });
}

function getPlatform(ctx, id) {
  const platform = ctx.Platforms.allPlatforms.first((item) => item.id === id);
  if (!platform) throw new Error(`Không tìm thấy platform ${id}`);
  return platform;
}
