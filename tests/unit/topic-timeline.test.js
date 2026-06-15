import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Topic timeline availability', () => {
  const ctx = loadRefactorRuntime(
    [
      'src/boot/game-flags.js',
      'src/domain/models/game-genre.js',
      'src/domain/simulation/general.js',
      'src/domain/content/topics.js',
    ],
    {
      GameManager: { flags: {}, currentResearches: [] },
      Research: { TOPICS_VISIBLE: 3 },
    }
  );

  it('hides future topics from starting order and research choices', () => {
    const company = createCompany(ctx, 0);
    const orderIds = ctx.General.getTopicOrder(company).map((topic) => topic.id);
    const researchIds = ctx.General.getTopicsAvailableForResearch(company).map((topic) => topic.id);

    expect(orderIds).toContain('Sports');
    expect(orderIds).not.toContain('Gacha');
    expect(orderIds).not.toContain('Live Service');
    expect(orderIds).not.toContain('Virtual Reality');
    expect(researchIds).not.toContain('Gacha');
  });

  it('opens modern topics when their market week is reached', () => {
    const gachaWeek = ctx.General.getWeekFromDateString('19/1/1');
    const liveServiceWeek = ctx.General.getWeekFromDateString('20/12/4');
    const vrWeek = ctx.General.getWeekFromDateString('25/9/2');

    expect(topicIds(ctx, gachaWeek - 1)).not.toContain('Gacha');
    expect(topicIds(ctx, gachaWeek)).toContain('Gacha');
    expect(topicIds(ctx, liveServiceWeek)).toContain('Live Service');
    expect(topicIds(ctx, vrWeek)).toContain('Virtual Reality');
  });

  it('không lỗi khi flags chưa khởi tạo trong luồng tạo game mới', () => {
    const noFlagsCtx = loadRefactorRuntime(
      [
        'src/boot/game-flags.js',
        'src/domain/models/game-genre.js',
        'src/domain/simulation/general.js',
        'src/domain/content/topics.js',
      ],
      {
        GameManager: { currentResearches: [] },
        Research: { TOPICS_VISIBLE: 3 },
      }
    );

    const company = createCompany(noFlagsCtx, 0);

    expect(() => noFlagsCtx.General.getTopicOrder(company)).not.toThrow();
    expect(noFlagsCtx.General.getWeekFromDateString('19/1/1')).toBe(864);
  });

  it('keeps the research list capped after filtering by timeline', () => {
    const company = createCompany(ctx, 0);
    company.topics = ctx.General.getTopicOrder(company).slice(0, 4);

    const researchTopics = ctx.General.getTopicsAvailableForResearch(company);

    expect(researchTopics).toHaveLength(ctx.Research.TOPICS_VISIBLE);
    expect(researchTopics.map((topic) => topic.id)).not.toContain('Gacha');
  });
});

function topicIds(ctx, week) {
  return ctx.General.getTopicOrder(createCompany(ctx, week)).map((topic) => topic.id);
}

function createCompany(ctx, currentWeek) {
  return {
    currentWeek,
    seed: 12345,
    topics: [],
    researchCompleted: [],
  };
}
