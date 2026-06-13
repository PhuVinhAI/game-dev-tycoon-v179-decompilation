import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from './helpers/game-runtime.js';

describe('Tin tức timeline theo tên thật', () => {
  it('dùng trực tiếp tên thật trong tin nền tảng', () => {
    const ctx = loadMediaRuntime();
    const company = createCompany(ctx, '1/8/2');

    const notifications = ctx.Media.getScheduledNotifications(company);

    expect(notifications).toHaveLength(1);
    expect(notifications[0].text).toContain('Nintendo');
    expect(notifications[0].text).toContain('Donkey Kong');
    expect(notifications[0].text).not.toContain('Ninvento');
    expect(notifications[0].text).not.toContain('Dinkey King');
  });

  it('có mốc tin Steam/phân phối số trên timeline PC', () => {
    const ctx = loadMediaRuntime();
    const company = createCompany(ctx, '15/2/1');

    const notifications = ctx.Media.getScheduledNotifications(company);

    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({
      header: 'Industry News',
      type: 'IndustryNews',
      image: './images/platforms/superb/PC-3.png',
    });
    expect(notifications[0].text).toContain('Steam');
    expect(notifications[0].text).toContain('digital distribution');
  });

  it('không còn helper vá tên thật ở runtime', () => {
    const ctx = loadMediaRuntime();

    expect(ctx.Media.applyRealWorldNames).toBeUndefined();
  });
});

function loadMediaRuntime() {
  return loadRefactorRuntime(['src/domain/models/notification.js', 'src/domain/simulation/media.js'], {
    GameManager: {
      company: null,
      getGUID() {
        this._guid = (this._guid || 0) + 1;
        return `test-guid-${this._guid}`;
      },
    },
    General: {
      getWeekFromDateString,
    },
    Media: {},
    NotificationType: undefined,
  });
}

function createCompany(ctx, dateString) {
  const company = {
    currentWeek: getWeekFromDateString(dateString),
    scheduledStoriesShown: createRuntimeList(),
    triggerNotificationsShown: createRuntimeList(),
    getDate(week) {
      const year = Math.floor(week / 48) + 1;
      const yearWeek = week % 48;
      return {
        year: year,
        month: Math.floor(yearWeek / 4) + 1,
        week: yearWeek % 4 + 1,
      };
    },
  };
  ctx.GameManager.company = company;
  return company;
}

function createRuntimeList() {
  const list = [];
  list.addRange = function(items) {
    for (let i = 0; items && i < items.length; i++) this.push(items[i]);
  };
  return list;
}

function getWeekFromDateString(dateString) {
  const parts = dateString.split('/').map(Number);
  return 48 * (parts[0] - 1) + 4 * (parts[1] - 1) + (parts[2] - 1);
}
