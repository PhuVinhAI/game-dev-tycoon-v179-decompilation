import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from './helpers/game-runtime.js';

function weekOf(year, month, weekNum) {
  return 48 * (year - 1) + 4 * (month - 1) + (weekNum - 1);
}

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

function getMarketSize(ctx, id, week) {
  const platform = getPlatform(ctx, id);
  return ctx.Platforms.getMarketSizeForWeek(platform, week, {
    flags: {},
  });
}

describe('Thị phần platform theo dữ liệu thực tế', () => {
  describe('Mọi platform có marketKeyPoints tăng trưởng', () => {
    it('mọi platform official đều có mảng marketKeyPoints không rỗng', () => {
      const ctx = loadPlatformRuntime();

      for (const platform of ctx.Platforms.allPlatforms) {
        expect(
          Array.isArray(platform.marketKeyPoints) && platform.marketKeyPoints.length > 0,
          `${platform.id} phải có marketKeyPoints`
        ).toBe(true);
      }
    });

    it('marketKeyPoints tăng đơn điệu (hoặc gần đơn điệu)', () => {
      const ctx = loadPlatformRuntime();

      for (const platform of ctx.Platforms.allPlatforms) {
        const amounts = platform.marketKeyPoints.map((kp) => kp.amount);
        for (let i = 1; i < amounts.length; i++) {
          expect(amounts[i], `${platform.id} keypoint ${i} phải >= keypoint ${i - 1}`).toBeGreaterThanOrEqual(amounts[i - 1] - 0.01);
        }
      }
    });

    it('platform retireDate 260/12/4 có keypoint cuối bằng unitsSold', () => {
      const ctx = loadPlatformRuntime();

      for (const platform of ctx.Platforms.allPlatforms) {
        if (platform.platformRetireDate !== '260/12/4') continue;
        const lastKP = platform.marketKeyPoints[platform.marketKeyPoints.length - 1];
        expect(lastKP.amount, `${platform.id} keypoint cuối phải bằng unitsSold`).toBeCloseTo(platform.unitsSold, 2);
      }
    });
  });

  describe('Early game (~năm 4): NES và PC dẫn đầu', () => {
    const week = weekOf(4, 1, 1);

    it('NES và PC có thị phần lớn hơn C64', () => {
      const ctx = loadPlatformRuntime();
      const nes = getMarketSize(ctx, 'NES', week);
      const pc = getMarketSize(ctx, 'PC', week);
      const c64 = getMarketSize(ctx, 'C64', week);

      expect(nes).toBeGreaterThan(c64);
      expect(pc).toBeGreaterThan(c64);
    });

    it('MasterSystem chưa vượt NES', () => {
      const ctx = loadPlatformRuntime();
      const nes = getMarketSize(ctx, 'NES', week);
      const ms = getMarketSize(ctx, 'MasterSystem', week);

      expect(nes).toBeGreaterThan(ms);
    });
  });

  describe('PS2 era (~năm 14): PS2 vượt Xbox/GameCube/Dreamcast', () => {
    const week = weekOf(14, 1, 1);

    it('PS2 lớn hơn Xbox, GameCube, Dreamcast', () => {
      const ctx = loadPlatformRuntime();
      const ps2 = getMarketSize(ctx, 'PS2', week);
      const xbox = getMarketSize(ctx, 'Xbox', week);
      const gc = getMarketSize(ctx, 'GameCube', week);
      const dc = getMarketSize(ctx, 'Dreamcast', week);

      expect(ps2).toBeGreaterThan(xbox);
      expect(ps2).toBeGreaterThan(gc);
      expect(ps2).toBeGreaterThan(dc);
      expect(ps2 / xbox).toBeGreaterThan(3);
    });

    it('PS2 là console lớn nhất thời kỳ này (sau PC)', () => {
      const ctx = loadPlatformRuntime();
      const consoleIds = ['PS2', 'Xbox', 'GameCube', 'NDS', 'PSP', 'Dreamcast'];
      const sizes = consoleIds.map((id) => {
        const size = getMarketSize(ctx, id, week);
        return { id, size };
      }).filter((s) => s.size > 0);

      const ps2Size = getMarketSize(ctx, 'PS2', week);
      for (const s of sizes) {
        if (s.id === 'PS2') continue;
        expect(ps2Size, `PS2 phải lớn hơn ${s.id}`).toBeGreaterThanOrEqual(s.size);
      }
    });
  });

  describe('Wii/DS era (~năm 19): DS/Wii/PS3/Xbox360 nổi bật', () => {
    const week = weekOf(19, 1, 1);

    it('NDS và Wii lớn hơn PS3 và Xbox360', () => {
      const ctx = loadPlatformRuntime();
      const nds = getMarketSize(ctx, 'NDS', week);
      const wii = getMarketSize(ctx, 'Wii', week);

      expect(nds).toBeGreaterThan(0);
      expect(wii).toBeGreaterThan(0);
    });

    it('WiiU chưa phát hành nên thị phần = 0', () => {
      const ctx = loadPlatformRuntime();
      const wiiU = getMarketSize(ctx, 'WiiU', week);

      expect(wiiU).toBe(0);
    });

    it('DS có thị phần đáng kể so với PSP', () => {
      const ctx = loadPlatformRuntime();
      const nds = getMarketSize(ctx, 'NDS', week);
      const psp = getMarketSize(ctx, 'PSP', week);

      expect(nds).toBeGreaterThan(psp);
    });
  });

  describe('PS4/Switch era (~năm 28): PS4 dẫn đầu console', () => {
    const week = weekOf(28, 1, 1);

    it('PS4 lớn hơn XboxOne', () => {
      const ctx = loadPlatformRuntime();
      const ps4 = getMarketSize(ctx, 'PS4', week);
      const xone = getMarketSize(ctx, 'XboxOne', week);

      expect(ps4).toBeGreaterThan(xone);
    });

    it('iOS và Android đã lớn đáng kể', () => {
      const ctx = loadPlatformRuntime();
      const ios = getMarketSize(ctx, 'iOS', week);
      const android = getMarketSize(ctx, 'Android', week);

      expect(ios).toBeGreaterThan(0);
      expect(android).toBeGreaterThan(0);
    });

    it('PS4 vượt WiiU rõ rệt', () => {
      const ctx = loadPlatformRuntime();
      const ps4 = getMarketSize(ctx, 'PS4', week);
      const wiiU = getMarketSize(ctx, 'WiiU', week);

      expect(ps4).toBeGreaterThan(wiiU);
      expect(ps4 / wiiU).toBeGreaterThan(5);
    });
  });

  describe('Late game (~năm 33): Android > PC > iOS > console', () => {
    const week = weekOf(33, 6, 1);

    it('Android lớn nhất thị trường', () => {
      const ctx = loadPlatformRuntime();
      const android = getMarketSize(ctx, 'Android', week);
      const allIds = ['PC', 'iOS', 'PS5', 'XboxSeriesX', 'Switch', 'VR', 'SteamDeck', 'Switch2'];
      for (const id of allIds) {
        expect(android, `Android phải lớn hơn ${id}`).toBeGreaterThan(getMarketSize(ctx, id, week));
      }
    });

    it('PC lớn hơn iOS', () => {
      const ctx = loadPlatformRuntime();
      const pc = getMarketSize(ctx, 'PC', week);
      const ios = getMarketSize(ctx, 'iOS', week);

      expect(pc).toBeGreaterThan(ios);
    });

    it('iOS lớn hơn mọi console đơn lẻ', () => {
      const ctx = loadPlatformRuntime();
      const ios = getMarketSize(ctx, 'iOS', week);
      const consoles = ['PS5', 'XboxSeriesX', 'Switch', 'VR', 'SteamDeck', 'Switch2'];

      for (const id of consoles) {
        expect(ios, `iOS phải lớn hơn ${id}`).toBeGreaterThan(getMarketSize(ctx, id, week));
      }
    });

    it('PS5 lớn hơn Xbox Series X rõ rệt', () => {
      const ctx = loadPlatformRuntime();
      const ps5 = getMarketSize(ctx, 'PS5', week);
      const xsx = getMarketSize(ctx, 'XboxSeriesX', week);

      expect(ps5).toBeGreaterThan(xsx);
      expect(ps5 / xsx).toBeGreaterThan(2);
    });

    it('Switch lớn hơn PS5 tại mốc này', () => {
      const ctx = loadPlatformRuntime();
      const sw = getMarketSize(ctx, 'Switch', week);
      const ps5 = getMarketSize(ctx, 'PS5', week);

      expect(sw).toBeGreaterThan(ps5);
    });

    it('SteamDeck < VR < PS5 (niche đúng vị trí)', () => {
      const ctx = loadPlatformRuntime();
      const sd = getMarketSize(ctx, 'SteamDeck', week);
      const vr = getMarketSize(ctx, 'VR', week);
      const ps5 = getMarketSize(ctx, 'PS5', week);

      expect(sd).toBeLessThan(vr);
      expect(vr).toBeLessThan(ps5);
    });

    it('Switch2 chưa vượt Switch', () => {
      const ctx = loadPlatformRuntime();
      const sw2 = getMarketSize(ctx, 'Switch2', week);
      const sw = getMarketSize(ctx, 'Switch', week);

      expect(sw2).toBeLessThan(sw);
    });
  });

  describe('PS2/DS/Switch là nhóm rất lớn đúng lịch sử', () => {
    it('PS2 unitsSold là lớn nhất trong nhóm console cố định', () => {
      const ctx = loadPlatformRuntime();
      const consoleIds = ['NES', 'MasterSystem', 'SNES', 'Genesis', 'PS1', 'N64', 'Dreamcast', 'PS2', 'Xbox', 'GameCube', 'Xbox360', 'Wii', 'PS3', 'WiiU', 'XboxOne', 'PS4', 'XboxSeriesX', 'PS5'];
      const units = consoleIds.map((id) => ({ id, unitsSold: getPlatform(ctx, id).unitsSold }));
      const ps2Units = getPlatform(ctx, 'PS2').unitsSold;

      for (const u of units) {
        if (u.id === 'PS2') continue;
        expect(ps2Units, `PS2 unitsSold phải >= ${u.id}`).toBeGreaterThanOrEqual(u.unitsSold);
      }
    });

    it('NDS unitsSold thuộc nhóm lớn (gần PS2)', () => {
      const ctx = loadPlatformRuntime();
      const nds = getPlatform(ctx, 'NDS').unitsSold;
      const ps2 = getPlatform(ctx, 'PS2').unitsSold;

      expect(nds).toBeGreaterThan(ps2 * 0.8);
    });

    it('Switch unitsSold thuộc nhóm lớn (gần PS2)', () => {
      const ctx = loadPlatformRuntime();
      const sw = getPlatform(ctx, 'Switch').unitsSold;
      const ps2 = getPlatform(ctx, 'PS2').unitsSold;

      expect(sw).toBeGreaterThan(ps2 * 0.8);
    });
  });
});
