import { describe, expect, it } from 'vitest';
import { getRuntimePair } from '../helpers/game-runtime.js';

const researchItems = [
  { id: 'PartA', name: 'Part A', experience: 10 },
  { id: 'PartB', name: 'Part B', engineCost: 123, experience: 20 },
  { id: 'FeatureA', name: 'Feature A', experience: 30 },
];

const topics = [
  { id: 'TopicA', name: 'Topic A' },
  { id: 'TopicB', name: 'Topic B' },
];

const platforms = [
  { id: 'PC', name: 'PC' },
  { id: 'C64', name: 'C64' },
  { id: 'iOS', name: 'iOS' },
  { id: 'Android', name: 'Android' },
];

describe('Layer 2 behavioral parity: serializers', () => {
  const runtimes = getRuntimePair({
    refactorPaths: [
      'src/persistence/serializers/topics-serializer.js',
      'src/persistence/serializers/engine-parts-serializer.js',
      'src/persistence/serializers/engine-serializer.js',
      'src/persistence/serializers/feature-serializer.js',
      'src/persistence/serializers/platforms-serializer.js',
      'src/persistence/serializers/company-feature-serializer.js',
      'src/persistence/serializers/spawned-points-serializer.js',
    ],
    monolithModules: [
      'TopicsSerializer',
      'EnginePartsSerializer',
      'EngineSerializer',
      'FeatureSerializer',
      'PlatformsSerializer',
      'CompanyFeatureSerializer',
      'SpawnedPointsSerializer',
    ],
    extraGlobals: {
      Research: {
        getAllItems() {
          return withFirst(researchItems.map((item) => ({ ...item })));
        },
      },
      Topics: { topics: withFirst(topics.map((topic) => ({ ...topic }))) },
      Platforms: createPlatformsGlobal(),
      Logger: { LogError() {}, LogInfo() {}, LogWarning() {} },
      $: Object.assign(function () {}, {
        extend(target, ...sources) {
          return Object.assign(target, ...sources);
        },
      }),
    },
  });

  it.each(runtimes)('$name serializes topic ids and loads catalog objects', ({ ctx }) => {
    expect(ctx.TopicsSerializer.save(topics[1])).toEqual({ id: 'TopicB' });
    expect(ctx.TopicsSerializer.load({ id: 'TopicA' })).toEqual({ id: 'TopicA', name: 'Topic A' });
    expect(ctx.TopicsSerializer.load({ id: 'Missing' })).toBeNull();
  });

  it.each(runtimes)('$name serializes engine parts by id', ({ ctx }) => {
    expect(ctx.EnginePartsSerializer.save(researchItems[0])).toEqual({ id: 'PartA' });
    expect(ctx.EnginePartsSerializer.load({ id: 'PartB' })).toMatchObject({
      id: 'PartB',
      name: 'Part B',
      engineCost: 123,
    });
    expect(ctx.EnginePartsSerializer.load({ id: 'Missing' })).toBeNull();
  });

  it.each(runtimes)('$name serializes engines and filters missing parts on load', ({ ctx }) => {
    const engine = {
      id: 7,
      name: 'Engine',
      cost: 500,
      parts: [researchItems[0], researchItems[1]],
    };

    expect(ctx.EngineSerializer.save(engine)).toEqual({
      id: 7,
      name: 'Engine',
      cost: 500,
      parts: [{ id: 'PartA' }, { id: 'PartB' }],
    });
    expect(
      ctx.EngineSerializer.load({
        id: 7,
        name: 'Engine',
        cost: 500,
        parts: [{ id: 'PartA' }, { id: 'Missing' }, { id: 'PartB' }],
      }).parts.map((part) => part.id)
    ).toEqual(['PartA', 'PartB']);
  });

  it.each(runtimes)('$name serializes feature id and optional XP', ({ ctx }) => {
    expect(ctx.FeatureSerializer.save({ id: 'FeatureA', experience: 50 })).toEqual({
      id: 'FeatureA',
      experience: 50,
    });
    expect(ctx.FeatureSerializer.save({ id: 'FeatureA' })).toEqual({ id: 'FeatureA' });

    const loaded = ctx.FeatureSerializer.load({ id: 'FeatureA', experience: 99 });
    expect(loaded).toMatchObject({ id: 'FeatureA', experience: 99 });
    expect(ctx.FeatureSerializer.load({ id: 'Missing' })).toBeUndefined();
  });

  it.each(runtimes)('$name serializes official and custom platforms', ({ ctx }) => {
    expect(ctx.PlatformsSerializer.save(platforms[0])).toEqual({ id: 'PC' });
    expect(ctx.PlatformsSerializer.load({ id: 'C64' })).toEqual({ id: 'C64', name: 'C64' });

    const customPlatform = { id: 'custom-1', name: 'Custom', isCustom: true, published: '1/1/1' };
    expect(ctx.PlatformsSerializer.save(customPlatform)).toBe(customPlatform);
    expect(ctx.PlatformsSerializer.load(customPlatform)).toBe(customPlatform);
  });

  it('refactor maps removed platform ids to replacement ecosystems', () => {
    const refactor = runtimes.find((runtime) => runtime.name === 'refactor').ctx;

    expect(refactor.PlatformsSerializer.load({ id: 'iPhone' }).id).toBe('iOS');
    expect(refactor.PlatformsSerializer.load({ id: 'iPad' }).id).toBe('iOS');
    expect(refactor.PlatformsSerializer.load({ id: 'Surface' }).id).toBe('PC');
    expect(refactor.PlatformsSerializer.load({ id: 'Ouya' }).id).toBe('Android');
  });

  it.each(runtimes)('$name copies current company feature fields', ({ ctx }) => {
    const feature = {
      id: 'Feature',
      lastUpdate: 12,
      progress: 0.5,
      type: 'focus',
      missionType: 'mission',
      duration: 1000,
      ignored: true,
    };
    expect(ctx.CompanyFeatureSerializer.save(feature)).toEqual({
      id: 'Feature',
      lastUpdate: 12,
      progress: 0.5,
      type: 'focus',
      missionType: 'mission',
      duration: 1000,
    });
    expect(ctx.CompanyFeatureSerializer.load(feature)).toEqual({
      id: 'Feature',
      lastUpdate: 12,
      progress: 0.5,
      type: 'focus',
      missionType: 'mission',
      duration: 1000,
    });
  });

  it.each(runtimes)('$name copies spawned point fields', ({ ctx }) => {
    const point = {
      duration: 100,
      id: 5,
      type: 'design',
      gameTime: 250,
      delay: 10,
      ignored: true,
    };
    expect(ctx.SpawnedPointsSerializer.save(point)).toEqual({
      duration: 100,
      id: 5,
      type: 'design',
      gameTime: 250,
      delay: 10,
    });
    expect(ctx.SpawnedPointsSerializer.load(point)).toEqual({
      duration: 100,
      id: 5,
      type: 'design',
      gameTime: 250,
      delay: 10,
    });
  });
});

function createPlatformsGlobal() {
  const allPlatforms = withFirst(platforms.map((platform) => ({ ...platform })));
  const aliases = { iPhone: 'iOS', iPad: 'iOS', Surface: 'PC', Ouya: 'Android' };
  return {
    allPlatforms,
    getPlatformById(id) {
      id = aliases[id] || id;
      return allPlatforms.first((platform) => platform.id === id) || null;
    },
  };
}

function withFirst(items) {
  items.first = function (predicate) {
    if (!predicate) return this.length ? this[0] : null;
    for (let i = 0; i < this.length; i++) {
      if (predicate(this[i])) return this[i];
    }
    return null;
  };
  return items;
}
