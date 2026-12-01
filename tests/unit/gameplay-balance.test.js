import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

it('so khớp tổ hợp theo mã chủ đề và thể loại, kể cả khi thể loại phụ để trống', () => {
  const { General } = loadRefactorRuntime(['src/domain/simulation/general.js']);
  const game = { topic: { id: 'Space' }, genre: { id: 'Action' } };
  const previousGame = { topic: { id: 'Space' }, genre: { id: 'Action' }, secondGenre: null };
  expect(General.hasSameTopicAndGenre(game, previousGame)).toBe(true);
  previousGame.secondGenre = { id: 'RPG' };
  expect(General.hasSameTopicAndGenre(game, previousGame)).toBe(false);
});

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

  it('sự kiện đòi phí bằng sáng chế dừng sau lần thứ ba', () => {
    const ctx = loadDecisions();
    const engine = { name: 'Mô phỏng', releaseWeek: 500 };
    const company = {
      cash: 8e6,
      fans: 0,
      currentWeek: 510,
      engines: { length: 3, last: () => engine },
      isLaterOrEqualThan: () => true,
      flags: {},
      getRandom: () => 0.5,
      adjustCash(amount) { this.cash += amount; },
    };
    const event = ctx.DecisionNotifications.patentTroll;
    ctx.GameManager.company = company;
    for (let encounter = 1; encounter <= 3; encounter++) {
      expect(event.trigger(company)).toBe(true);
      event.getNotification(company);
      event.complete(0);
      expect(company.flags.lastPatentTroll.count).toBe(encounter);
      company.currentWeek += 200;
      engine.releaseWeek += 200;
    }
    expect(event.trigger(company)).toBe(false);
  });

  it('mở nguồn truyền hình và blog đúng năm mà không đổi danh sách nguồn ở các năm trước', () => {
    const { SalesEvents } = loadRefactorRuntime([
      'src/domain/simulation/general.js',
      'src/domain/simulation/sales-events.js',
    ]);
    const typesAt = (year) => new Set(SalesEvents.getPossibleSources({ getCurrentDate: () => ({ year }) })
      .map((source) => source.type));
    expect(typesAt(9)).toEqual(new Set(['magazine']));
    expect(typesAt(10)).toEqual(new Set(['magazine', 'TV show']));
    expect(typesAt(16)).toEqual(new Set(['magazine', 'TV show', 'blog']));
    expect(typesAt(9)).toEqual(new Set(['magazine']));
  });

  it('gói cứu trợ tính chi phí theo số tuần còn lại và báo đúng khoản trả nợ', () => {
    const ctx = loadRefactorRuntime([
      'src/domain/models/notification.js',
      'src/domain/simulation/general.js',
      'src/domain/content/decisions/milestones.js',
    ], {
      DecisionNotifications: {},
      GameManager: {
        getGUID: () => 'notification', getCurrentGameProgress: () => 0.75, SECONDS_PER_WEEK: 1,
      },
      Missions: { BASE_DURATION: 4000 },
      GameFlags: { SMALL_GAME_DURATION_FACTOR: 1, MULTIPLATFORM_DURATION_FACTOR: 1.45 },
      UI: { getLongNumberString: String, getShortNumberString: String },
    });
    const game = { title: 'Trò chơi', gameSize: 'small', platforms: [{}], flags: {} };
    const company = { cash: -10000, currentLevel: 1, flags: {}, currentGame: game, staff: [], notifications: [] };
    ctx.GameManager.company = company;
    expect(ctx.General.getApproxWeeksToCompletion(game)).toBe(9);
    const event = ctx.DecisionNotifications.inDevBailout;
    event.getNotification(company);
    expect(game.flags.miniBailoutAmount).toBe(40000);
    event.triggerPayBack(game, 3);
    const [notice] = company.notifications;
    expect(notice.weeksUntilFired).toBe(8);
    expect(notice.actions[0].data.amount).toBe(-42000);
    expect(notice.text).toContain('-42000');
    ctx.GameManager.getCurrentGameProgress = () => 1.1;
    expect(ctx.General.getApproxWeeksToCompletion(game)).toBe(0);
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
