import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Cân bằng doanh số theo điểm và nền tảng', () => {
  it('tăng doanh số đều từ 7 đến 10 và giữ PC cuối ván gần console cùng thời', () => {
    const ctx = loadRefactorRuntime([
      'src/domain/simulation/general.js',
      'src/domain/content/release-planning.js',
      'src/domain/simulation/sales.js',
    ], {
      Platforms: {
        getMarketSizeForWeek: (platform) => platform.id === 'PC' ? 187.2e6 * 5 : 18.6e6 * 5,
        getAudienceWeighting: () => 1,
      },
      TechTycoon: { eventKeys: { gameplay: {} }, fire() {} },
    });
    ctx.Sales.getInitialSalesRank = () => 1;
    const company = {
      currentWeek: ctx.General.getWeekFromDateString('33/12/4'),
      currentLevel: 4,
      fans: 0,
      flags: {},
      getRandom: () => 0.5,
      getCurrentDate: () => ({ year: 33 }),
    };
    const revenue = (score, id = 'PC') => {
      const game = { score, platforms: [{ id, techLevel: 7 }], gameSize: 'aaa', flags: {} };
      ctx.Sales.calculateSales(company, game);
      return game.totalSalesCash;
    };
    const sales = [7, 8, 8.5, 9, 9.1, 10].map((score) => revenue(score));
    expect(sales).toEqual([...sales].sort((a, b) => a - b));
    expect(sales.at(-1) / sales[3]).toBeLessThan(1.6);
    expect(sales[4] / sales[3]).toBeLessThan(1.1);
    expect(revenue(8, 'PS5') / revenue(8)).toBeGreaterThan(0.65);
  });
});

describe('Tác động của lựa chọn trong sự kiện', () => {
  function loadDecisions() {
    return loadRefactorRuntime([
      'src/domain/models/notification.js',
      'src/domain/content/decisions/interviews-finance.js',
    ], {
      DecisionNotifications: {},
      GameManager: { getGUID: () => 'notification' },
      UI: { getShortNumberString: String },
    });
  }

  it('từ chối chia sẻ engine cũ có thể làm mất đúng số fan đã báo', () => {
    const ctx = loadDecisions();
    ctx.GameManager.company = {
      fans: 200,
      flags: { engineEventId: 'old' },
      engines: { first: (predicate) => [{ id: 'old', name: 'Engine cũ' }].find(predicate) },
      getRandom: () => 0.2,
      notifications: [],
    };
    ctx.DecisionNotifications.OldEngine.complete(2);
    const [notice] = ctx.GameManager.company.notifications;
    expect(notice.text).toContain('200 fans');
    expect(notice.actions[0]).toMatchObject({ type: 'adjustFans', data: { amount: -200 } });
  });

  it('phỏng vấn thưởng nhiều hype hơn khi chọn đúng lĩnh vực ưu tiên', () => {
    const ctx = loadDecisions();
    const hype = (choice) => {
      const company = {
        name: 'QA',
        staff: [{ name: 'Tester' }],
        flags: { interviewSource: { name: 'Tạp chí' } },
        currentGame: { flags: { gameInterviewQ2: {
          option1: 'Đồ họa', option2: 'Âm thanh', correctOption: 0, gameDescr: 'Mô phỏng',
        } } },
        getRandom: () => 0.5,
        notifications: [],
      };
      ctx.GameManager.company = company;
      ctx.DecisionNotifications.gameInterviewQ2.complete(choice);
      return company.notifications.at(-1).actions?.find((action) => action.type === 'adjustHype')?.data.amount;
    };
    expect(hype(0)).toBe(15);
    expect(hype(1)).toBe(2);
    expect(hype(2)).toBeUndefined();
  });
});

describe('Độ hài lòng khi bảo trì console', () => {
  it('tồn đọng từ 123 điểm làm độ hài lòng giảm nhanh gấp đôi và không đặt lại mốc 0', () => {
    const { Sales } = loadRefactorRuntime(['src/domain/simulation/sales.js']);
    const consolePlatform = { satisFaction: 0, maintenancePoints: 122 };
    expect(Sales.updateConsoleSatisfaction(consolePlatform, 350)).toBeCloseTo(-0.02);
    consolePlatform.maintenancePoints = 123;
    expect(Sales.updateConsoleSatisfaction(consolePlatform, 350)).toBeCloseTo(-0.06);
    expect(Sales.updateConsoleSatisfaction(consolePlatform, 3500)).toBe(-0.3);
    consolePlatform.maintenancePoints = 0;
    expect(Sales.updateConsoleSatisfaction(consolePlatform, 500)).toBeCloseTo(-0.26);
  });
});
