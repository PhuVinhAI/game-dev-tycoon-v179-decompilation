import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { loadMonolithRuntime, loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Layer 2 P3 parity: Sound wrapper behavior', () => {
  it('keeps manifest setup, playback routing, settings, and mute behavior in sync', () => {
    const snapshots = getRuntimePair({
      refactorPaths: ['src/core/sound.js'],
      monolithModules: ['Sound'],
      createGlobals: createSoundGlobals,
    }).map(({ ctx }) => snapshotSound(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      manifestCount: 40,
      manifest: {
        first: { id: 'doing-my-best', src: './audio/ogg/doing-my-best.ogg' },
        designSpawnData: 4,
        reviewTackData: 15,
      },
      values: {
        masterVolume: 70,
        muted: false,
        allowBackgroundMusic: true,
        fxAllowed: true,
      },
      fxAllowed: true,
      musicAllowed: true,
      volumeCalls: [0.5, 0.5, 0.7, 0.3],
      analytics: [
        ['change soundfx settings', { setting: 'off' }],
        ['change soundfx settings', { setting: 'on' }],
        ['change music settings', { setting: 'off' }],
        ['change music settings', { setting: 'on' }],
      ],
    });
    expect(snapshots[0].plays.map((play) => play.id)).toEqual([
      'notificationTyping',
      'cash',
      'ping',
      'techSpawn',
      'designSpawnEnd',
      'researchSpawn',
      'techSpawnEnd',
      'bugSpawn',
      'clickSound',
      'doing-my-best',
    ]);
    expect(snapshots[0].instances.notificationTyping).toMatchObject({
      stopped: 1,
      paused: 1,
      resumed: 1,
      muted: [true, false],
    });
    expect(snapshots[0].instances['doing-my-best']).toMatchObject({
      muted: [true, false],
    });
  });

  it('keeps ARM/Win8 mp3 manifest variant in sync', () => {
    const snapshots = getRuntimePair({
      refactorPaths: ['src/core/sound.js'],
      monolithModules: ['Sound'],
      createGlobals: () => createSoundGlobals({ arm: true, win8: true, limitSoundInstance: true }),
    }).map(({ ctx }) => snapshotSoundManifestOnly(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toEqual({
      firstSrc: './audio/arm/doing-my-best.mp3',
      designSpawnData: 2,
      bugDecreaseData: 1,
      reviewTackData: 3,
      flipflapData: 4,
    });
  });
});

describe('Layer 2 P3 parity: CustomAlert DOM-light behavior', () => {
  it('keeps alert classing, diagnostic append, stacking, close, and URL behavior in sync', () => {
    const snapshots = getRuntimePair({
      refactorPaths: ['src/presentation/ui/widgets/custom-alert.js'],
      monolithModules: ['CustomAlert'],
      createGlobals: createCustomAlertGlobals,
    }).map(({ ctx }) => snapshotCustomAlert(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      before: [
        {
          classes: ['errorMessage', 'window', 'ul-vt-textbox', 'msg-info'],
          left: 235,
          top: 25,
          header: true,
          brConverted: true,
        },
        {
          classes: ['errorMessage', 'window', 'ul-vt-textbox', 'msg-error'],
          left: 230,
          top: 30,
          diagnostics: true,
          urlTitle: 'Open report',
        },
      ],
      afterClose: {
        stackLength: 1,
        firstRemoved: true,
      },
      afterUrl: {
        stackLength: 1,
        secondRemoved: true,
        opened: ['https://example.test/report'],
      },
    });
  });
});

describe('Layer 2 P3 parity: UpdateNotifications DOM-light behavior', () => {
  it('keeps full-game CTA and update dialog gating in sync', () => {
    const snapshots = getRuntimePair({
      refactorPaths: ['src/presentation/ui/shell/update-notifications.js'],
      monolithModules: ['UpdateNotifications'],
      createGlobals: createUpdateNotificationGlobals,
    }).map(({ ctx }) => snapshotUpdateNotifications(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      fullGame: {
        opened: ['https://store.example/full-game'],
        dialog: { zIndex: 7500, popout: true, close: true },
      },
      noSteamObjectNoop: {
        shownFlag: null,
        dialogCount: 0,
      },
      noSaves: {
        shownFlag: true,
        dialogCount: 0,
      },
      saveGamesDialog: {
        shownFlag: true,
        dialogCount: 1,
        closed: ['close'],
      },
      analytics: [['showing full game available message']],
    });
  });
});

describe('Layer 2 P3 parity: FlippingCounter behavior', () => {
  it('keeps image setup, number validation, box fill, and flip routing in sync', () => {
    const snapshots = getRuntimePair({
      refactorPaths: ['src/presentation/ui/widgets/flipping-counter.js'],
      monolithModules: ['FlippingCounter'],
      createGlobals: createFlippingCounterGlobals,
    }).map(({ ctx }) => snapshotFlippingCounter(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      images: {
        count: 11,
        first: './images/superb/counter/0.png',
        last: './images/superb/counter/panel.png',
      },
      intChecks: [true, false, false, true],
      loaderImageAmount: 0,
      numberBitmaps: 10,
      panelCreated: true,
      boxDigits: ['0', '4', '2'],
      standaloneDigit: '9',
    });
    expect(snapshots[0].sounds.length).toBeGreaterThan(0);
  });
});

describe('Layer 2 P3 parity: lightweight visual CreateJS behavior', () => {
  it('keeps ProgressBarVisual, HypePointsVisual, PointsDisplayVisual, and CircularProgressVisual in sync', () => {
    const snapshots = getRuntimePair({
      refactorPaths: [
        'src/presentation/visuals/points-display-visual.js',
        'src/presentation/visuals/progress-bar-visual.js',
        'src/presentation/visuals/hype-points-visual.js',
        'src/presentation/visuals/circular-progress-visual.js',
      ],
      monolithModules: [
        'PointsDisplayVisual',
        'ProgressBarVisual',
        'HypePointsVisual',
        'CircularProgressVisual',
      ],
      createGlobals: createVisualGlobals,
    }).map(({ ctx }) => snapshotLightweightVisuals(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      progress: {
        horizontalFillWidth: 98,
        verticalFillHeight: 19.5,
        skippedWhenTransparent: true,
      },
      hype: {
        text: 'Hype 12',
        width: 150,
        height: 30,
      },
      points: {
        points: 12.7,
        text: 12,
        textCached: true,
        pulseCompleted: true,
      },
      circular: {
        invalidAfterTick: false,
      },
    });
  });

  it('keeps GameStatusBar state transitions and point routing in sync', () => {
    const snapshots = getRuntimePair({
      refactorPaths: [
        'src/presentation/visuals/game-status-bar.js',
        'src/presentation/visuals/points-display-visual.js',
        'src/presentation/visuals/progress-bar-visual.js',
        'src/presentation/visuals/hype-points-visual.js',
      ],
      monolithModules: ['GameStatusBar', 'PointsDisplayVisual', 'ProgressBarVisual', 'HypePointsVisual'],
      createGlobals: createGameStatusBarGlobals,
    }).map(({ ctx }) => snapshotGameStatusBar(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      startDevelopment: {
        designAlpha: 1,
        technologyAlpha: 1,
        bugsAlpha: 1,
      },
      progress: {
        shown: 1,
        value: 0.5,
        stateColor: 'white',
        hiddenColor: 'DimGray',
      },
      game: {
        title: 'Long Strategy Game',
        detail: 'Space / Action-RPG',
      },
      points: {
        design: 11,
        technology: 22,
        bugs: 3,
        engine: 44,
        contractDesign: 7,
        contractTechnology: 8,
      },
      hype: {
        alpha: 1,
        text: 'Hype 33',
      },
      end: {
        spawnedPoints: 0,
        detail: 'No Project',
      },
    });
  });
});

describe('Layer 2 P3 parity: animation wrapper behavior', () => {
  it('keeps SpriteSheetX, BitmapAnimationX, and CharacterNameVisual helper behavior in sync', () => {
    const snapshots = getRuntimePair({
      refactorPaths: [
        'src/presentation/visuals/sprite-sheets/sprite-sheet-x.js',
        'src/presentation/visuals/bitmap-animation-factory.js',
      ],
      monolithModules: ['SpriteSheetX', 'BitmapAnimationFactory'],
      createGlobals: createAnimationGlobals,
    }).map(({ ctx }) => snapshotBitmapAnimationWrappers(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      sheet: {
        targetFPS: { loop: 10, end: 5 },
        baseImage: 'base.png',
      },
      anim: {
        speedFactor: 2,
        baseImage: 'base.png',
        currentAnimation: 'end',
        currentFrame: 4,
        paused: true,
        alpha: 0.4,
        advanced: 8,
        ended: ['end'],
      },
      nameVisual: {
        text: 'Dev\n(Engine)',
        baseline: 'alphabetical',
        skewX: -60,
        skewY: -30,
      },
    });
  });

  it('keeps CompositeBitmapAnimation delegation and save/load behavior in sync', () => {
    const snapshots = getRuntimePair({
      refactorPaths: ['src/presentation/visuals/composite-bitmap-animation.js'],
      monolithModules: ['CompositeBitmapAnimation'],
      createGlobals: createCompositeAnimationGlobals,
    }).map(({ ctx }) => snapshotCompositeAnimation(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      visibleBefore: true,
      mismatch: 'invalid speedFactor for CompositeBitmapAnimation',
      saved: {
        currentFrame: 2,
        currentAnimation: 'start',
        storyBoard: ['start', 'missing'],
            paused: false,
            alpha: 1,
      },
      loadedAnimations: ['loop', 'loop'],
      alphas: [0.2, 0.2],
      paused: [true, true],
      stops: [1, 1],
      plays: ['loop', 'loop'],
      ended: ['done'],
    });
  });
});

function getRuntimePair({ refactorPaths, monolithModules, createGlobals }) {
  return [
    { name: 'refactor', ctx: loadRefactorRuntime(refactorPaths, createGlobals()) },
    { name: 'monolith', ctx: loadMonolithRuntime(monolithModules, createGlobals()) },
  ];
}

function snapshotSound(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        Sound.init();
        Sound.playSoundLoop('notificationTyping', 0.3);
        Sound.pauseAllLoopingFx();
        Sound.resumeAllLoopingFx();
        Sound.stopSound('notificationTyping');
        Sound.playSoundOnce('cash');
        Sound.playSoundOnce('ping', 0.2, 25);
        Sound.playSpawnSound('t', false);
        Sound.playSpawnSound('d', true);
        Sound.playSpawnSound('r', false);
        Sound.playSpawnSound('e', true);
        Sound.playSpawnSound('b', false);
        Sound.click();
        Sound.playJingle();
        Sound.setMasterVolume(70);
        Sound.setMasterVolume(30, true);
        Sound.allowFx(false);
        Sound.allowFx(true);
        Sound.allowMusic(false);
        Sound.allowMusic(true);
        return JSON.stringify({
          manifestCount: __state.manifests[0].length,
          manifest: {
            first: {
              id: __state.manifests[0][0].id,
              src: __state.manifests[0][0].src,
            },
            designSpawnData: __state.manifests[0].first(function (item) { return item.id === 'designSpawn'; }).data,
            reviewTackData: __state.manifests[0].first(function (item) { return item.id === 'reviewTack'; }).data,
          },
          registeredPlugins: __state.registeredPlugins,
          installedPlugins: __state.installedPlugins,
          values: DataStore.values,
          fxAllowed: Sound.getFxAllowed(),
          musicAllowed: Sound.getMusicAllowed(),
          plays: __state.plays.map(function (play) {
            return {
              id: play.id,
              interrupt: play.args[0],
              delay: play.args[1],
              offset: play.args[2],
              loop: play.args[3],
              volume: play.args[4],
              pan: play.args[5],
            };
          }),
          instances: __snapshotInstances(),
          volumeCalls: __state.volumeCalls,
          analytics: __state.analytics,
        });
      }})()`,
      ctx
    )
  );
}

function snapshotSoundManifestOnly(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        Sound.init();
        var manifest = __state.manifests[0];
        function data(id) {
          return manifest.first(function (item) { return item.id === id; }).data;
        }
        return JSON.stringify({
          firstSrc: manifest[0].src,
          designSpawnData: data('designSpawn'),
          bugDecreaseData: data('bugDecrease'),
          reviewTackData: data('reviewTack'),
          flipflapData: data('flipflap'),
        });
      }})()`,
      ctx
    )
  );
}

function createSoundGlobals(options = {}) {
  const state = {
    manifests: [],
    registeredPlugins: [],
    installedPlugins: [],
    plays: [],
    instances: {},
    volumeCalls: [],
    analytics: [],
  };
  function FakeLoadQueue() {}
  FakeLoadQueue.prototype.installPlugin = function (plugin) {
    state.installedPlugins.push(plugin && plugin.__name ? plugin.__name : 'Sound');
  };
  FakeLoadQueue.prototype.loadManifest = function (manifest) {
    state.manifests.push(manifest);
  };
  function makeInstance(id) {
    const instance = {
      id,
      stopped: 0,
      paused: 0,
      resumed: 0,
      muted: [],
      stop() {
        this.stopped++;
      },
      pause() {
        this.paused++;
      },
      resume() {
        this.resumed++;
      },
      setMute(value) {
        this.muted.push(value);
      },
    };
    state.instances[id] = instance;
    return instance;
  }
  const soundApi = {
    __name: 'Sound',
    INTERRUPT_LATE: 'late',
    registerPlugins(plugins) {
      state.registeredPlugins.push(plugins.length);
    },
    play(id, ...args) {
      const instance = makeInstance(id);
      state.plays.push({ id, args, instance });
      return instance;
    },
    setVolume(value) {
      state.volumeCalls.push(value);
    },
  };
  return {
    __state: state,
    __snapshotInstances() {
      const result = {};
      for (const key of Object.keys(state.instances).sort()) {
        const instance = state.instances[key];
        result[key] = {
          stopped: instance.stopped,
          paused: instance.paused,
          resumed: instance.resumed,
          muted: instance.muted,
        };
      }
      return result;
    },
    GameFlags: {
      ARM_VERSION: Boolean(options.arm),
      LIMIT_SOUND_INSTANCE: Boolean(options.limitSoundInstance),
      LIMIT_SPAWN_SOUNDS: false,
      BUBBLE_SOUND_AT_SPAWN_TIME: true,
      BUBBLE_SOUND_AT_END_OF_ANIMATION: true,
    },
    PlatformShim: {
      ISWIN8: Boolean(options.win8),
    },
    GameManager: {
      company: {
        currentLevel: 1,
        getRandom() {
          return 0;
        },
      },
    },
    DataStore: {
      values: {},
      getValue(key) {
        return this.values[key];
      },
      setValue(key, value) {
        this.values[key] = value;
      },
    },
    createjs: {
      Sound: soundApi,
      HTMLAudioPlugin: function HTMLAudioPlugin() {},
      LoadQueue: FakeLoadQueue,
    },
    ghg4: {
      ghg5(eventName, data) {
        state.analytics.push(data ? [eventName, data] : [eventName]);
      },
    },
    $() {
      return {
        is() {
          return Boolean(options.splashVisible);
        },
      };
    },
  };
}

function snapshotCustomAlert(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        CustomAlert.show('Line 1' + String.fromCharCode(10) + 'Line 2', 'info');
        CustomAlert.show('Boom', 'ERR', 'Open report', 'https://example.test/report');
        var first = CustomAlert.stack[0];
        var second = CustomAlert.stack[1];
        var before = CustomAlert.stack.map(__snapAlertBox);
        __findChildWithClass(first, 'close').__el.handlers.click();
        var afterClose = {
          stackLength: CustomAlert.stack.length,
          firstRemoved: first.__el.removed,
        };
        __findChildWithClass(second, 'url').__el.handlers.click();
        return JSON.stringify({
          before: before,
          afterClose: afterClose,
          afterUrl: {
            stackLength: CustomAlert.stack.length,
            secondRemoved: second.__el.removed,
            opened: PlatformShim.opened,
          },
          bodyChildren: __dom.body.children.length,
        });
      }})()`,
      ctx
    )
  );
}

function createCustomAlertGlobals() {
  const dom = createDomHarness();
  return {
    __dom: dom,
    __snapAlertBox: snapAlertBox,
    __findChildWithClass: findChildWithClass,
    window: dom.window,
    document: dom.document,
    process: { platform: 'win32' },
    GameFlags: { IS_STEAM: false },
    PlatformShim: {
      ISWIN8: false,
      opened: [],
      getVersion() {
        return '1.7.9';
      },
      openUrlExternal(url) {
        this.opened.push(url);
      },
    },
    ModSupport: {
      currentMods: ['mod-a'],
      availableMods: [{ id: 'mod-a', name: 'Mod A', author: 'Author A' }],
    },
    $: dom.$,
    jQuery: dom.$,
  };
}

function snapAlertBox(box) {
  const el = box.__el;
  const urlButton = findChildWithClass(box, 'url');
  return {
    classes: el.classes,
    left: el.styles.left,
    top: el.styles.top,
    header: String(el.html).includes('errorMessage-header'),
    brConverted: String(el.html).includes('Line 1<br/>Line 2'),
    diagnostics: el.children.some((child) => typeof child === 'string' && child.includes('Enabled Mods')),
    urlTitle: urlButton && urlButton.__el.attrs.title,
    removed: el.removed,
  };
}

function findChildWithClass(box, className) {
  const el = box.__el || box;
  const child = el.children.find((candidate) => candidate && candidate.classes && candidate.classes.includes(className));
  return child && child.__wrapper;
}

function snapshotUpdateNotifications(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        UpdateNotifications.showFullGameIsAvailable();
        __dom.bySelector['#fullGameAvailable'].childrenBySelector['.okButton'].__el.handlers.click();
        var fullDialog = __dom.bySelector['#fullGameAvailable'].dialogs[0];
        $('#appUpdateNotificationV1');

        Steam = {};
        DataStore.values['shown-udate-notification-v1'] = undefined;
        GameManager.saveGames = [{ slot: 1 }];
        UpdateNotifications.checkAndShowNotifications();
        var noSteamObjectNoop = {
          shownFlag: DataStore.values['shown-udate-notification-v1'] === undefined ? null : DataStore.values['shown-udate-notification-v1'],
          dialogCount: __dom.bySelector['#appUpdateNotificationV1'].dialogs.length,
        };

        Steam = null;
        GameManager.saveGames = [];
        UpdateNotifications.checkAndShowNotifications();
        var noSaves = {
          shownFlag: DataStore.values['shown-udate-notification-v1'],
          dialogCount: __dom.bySelector['#appUpdateNotificationV1'].dialogs.length,
        };

        DataStore.values['shown-udate-notification-v1'] = undefined;
        GameManager.saveGames = [{ slot: 1 }];
        UpdateNotifications.checkAndShowNotifications();
        __dom.bySelector['#appUpdateNotificationV1'].childrenBySelector['.okButton'].__el.handlers.click();
        var updateDialog = __dom.bySelector['#appUpdateNotificationV1'];

        return JSON.stringify({
          fullGame: {
            opened: PlatformShim.opened,
            dialog: fullDialog,
          },
          noSteamObjectNoop: noSteamObjectNoop,
          noSaves: noSaves,
          saveGamesDialog: {
            shownFlag: DataStore.values['shown-udate-notification-v1'],
            dialogCount: updateDialog.dialogs.length,
            closed: updateDialog.dialogCalls,
          },
          analytics: ghg4.analytics,
        });
      }})()`,
      ctx
    )
  );
}

function createUpdateNotificationGlobals() {
  const dom = createDomHarness();
  return {
    __dom: dom,
    window: dom.window,
    document: dom.document,
    $: dom.$,
    jQuery: dom.$,
    Steam: null,
    DataStore: {
      values: { 'full-game-uri': 'https://store.example/full-game' },
      getValue(key) {
        return this.values[key];
      },
      setValue(key, value) {
        this.values[key] = value;
      },
    },
    GameManager: {
      saveGames: [],
      getSaveGames() {
        return this.saveGames;
      },
    },
    PlatformShim: {
      ISWIN8: false,
      opened: [],
      openUrlExternal(url) {
        this.opened.push(url);
      },
    },
    ghg4: {
      analytics: [],
      ghg5(eventName, data) {
        this.analytics.push(data ? [eventName, data] : [eventName]);
      },
    },
  };
}

function createDomHarness() {
  const dom = {
    bySelector: {},
    window: { __domTag: 'window' },
    body: null,
    document: {
      createElement(tag) {
        return makeElement(tag);
      },
    },
  };
  dom.body = makeElement('body', 'body');

  function getBySelector(selector) {
    if (!dom.bySelector[selector]) dom.bySelector[selector] = makeElement('div', selector);
    return dom.bySelector[selector];
  }

  function jquery(input) {
    if (input && input.__isWrapper) return input;
    if (input === dom.window || input === globalThis.window) return wrap(makeElement('window', 'window', 1200, 800));
    if (input === 'body') return wrap(dom.body);
    if (typeof input === 'string') {
      if (input.startsWith('<')) return wrap(makeElement(input.replace(/[<>/]/g, '') || 'span'));
      return wrap(getBySelector(input));
    }
    return wrap(input && input.__isElement ? input : makeElement('div'));
  }

  jquery.grep = function (items, callback) {
    return items.filter(callback);
  };
  jquery.extend = function (target, ...sources) {
    return Object.assign(target, ...sources);
  };
  jquery.makeArray = function (items) {
    return Array.prototype.slice.call(items);
  };

  function wrap(el) {
    if (el.__wrapper) return el.__wrapper;
    const api = {
      __isWrapper: true,
      __el: el,
      0: el,
      length: 1,
      width() {
        return el.widthValue;
      },
      height() {
        return el.heightValue;
      },
      addClass(value) {
        for (const className of String(value).split(/\s+/).filter(Boolean)) el.classes.push(className);
        return this;
      },
      removeClass(value) {
        el.classes = el.classes.filter((className) => className !== value);
        return this;
      },
      attr(key, value) {
        if (value === undefined) return el.attrs[key];
        el.attrs[key] = value;
        return this;
      },
      removeAttr(key) {
        delete el.attrs[key];
        return this;
      },
      css(styles) {
        for (const [key, value] of Object.entries(styles)) {
          if (typeof value === 'string' && value.startsWith('+=')) el.styles[key] = (el.styles[key] || 0) + Number(value.slice(2));
          else el.styles[key] = value;
        }
        return this;
      },
      html(value) {
        if (value === undefined) return el.html;
        el.html = value;
        return this;
      },
      text(value) {
        if (value === undefined) return el.text;
        el.text = value;
        return this;
      },
      append(value) {
        el.children.push(value && value.__isWrapper ? value.__el : value);
        return this;
      },
      prependTo(parent) {
        const parentEl = parent.__el || parent;
        parentEl.children.unshift(el);
        return this;
      },
      find(selector) {
        if (!el.childrenBySelector[selector]) el.childrenBySelector[selector] = wrap(makeElement('div', selector));
        return el.childrenBySelector[selector];
      },
      clickExcl(handler) {
        el.handlers.click = handler;
        return this;
      },
      clickExclOnce(handler) {
        el.handlers.click = handler;
        return this;
      },
      gdDialog(options) {
        el.dialogs.push(options);
        return this;
      },
      dialog(action) {
        el.dialogCalls.push(action);
        return this;
      },
      remove() {
        el.removed = true;
        return this;
      },
      hide() {
        el.hidden = true;
        return this;
      },
      show() {
        el.hidden = false;
        return this;
      },
      children() {
        return el.children.map((child) => child.__wrapper || wrap(child));
      },
      delay() {
        return this;
      },
      queue(callback) {
        callback.call(this);
        return this;
      },
      dequeue() {
        return this;
      },
    };
    el.__wrapper = api;
    return api;
  }

  dom.$ = jquery;
  return dom;
}

function makeElement(tag, selector, widthValue = 1200, heightValue = 800) {
  return {
    __isElement: true,
    tag,
    selector,
    widthValue,
    heightValue,
    classes: [],
    attrs: {},
    styles: {},
    html: '',
    text: '',
    children: [],
    childrenBySelector: {},
    handlers: {},
    dialogs: [],
    dialogCalls: [],
    removed: false,
    hidden: false,
  };
}

function snapshotFlippingCounter(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        var images = FlippingCounter.getAllImages();
        var intChecks = [
          FlippingCounter.is_int('3'),
          FlippingCounter.is_int('3.5'),
          FlippingCounter.is_int('bad'),
          FlippingCounter.is_int(0),
        ];
        FlippingCounter.init();
        FlippingCounter.init();
        for (var i = 0; i < 10; i++) FlippingCounter['img' + i].onload({ target: FlippingCounter['img' + i] });
        FlippingCounter._activeUITweens = [];
        var box = new FlippingCounter.FlippingBox(3, 2);
        box.init();
        box.fill(42);
        var standalone = new FlippingCounter.FlippingNumber(8);
        standalone.init();
        standalone.setNumber(9);
        var flushed = createjs.Tween.flush(100);
        return JSON.stringify({
          images: {
            count: images.length,
            first: images[0],
            last: images[images.length - 1],
          },
          intChecks: intChecks,
          loaderImageAmount: FlippingCounter.loaderImageAmount,
          numberBitmaps: FlippingCounter.numberBitmapsArr.length,
          panelCreated: Boolean(FlippingCounter.panel),
          boxDigits: box.container.children.map(function (digitContainer) {
            return __digitFromContainer(digitContainer);
          }),
          standaloneDigit: __digitFromContainer(standalone.container),
          tweens: FlippingCounter._activeUITweens.length,
          flushed: flushed,
          sounds: Sound.sounds,
          imageSrcs: __imageSrcs,
        });
      }})()`,
      ctx
    )
  );
}

function createFlippingCounterGlobals() {
  const createjs = createCreatejsStub();
  createjs.Tween.deferCalls = true;
  createjs.Rectangle = function Rectangle(x, y, width, height) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  };
  createjs.Bitmap = function Bitmap(image) {
    this.image = image;
    this.sourceRect = null;
    this.scaleY = 1;
    this.y = 0;
  };
  createjs.Bitmap.prototype.clone = function () {
    const clone = new createjs.Bitmap(this.image);
    clone.sourceRect = this.sourceRect;
    clone.scaleY = this.scaleY;
    clone.y = this.y;
    return clone;
  };
  return {
    __imageSrcs: [],
    __digitFromContainer: function (container) {
      var lower = container.children.filter(function (child) {
        return child && child.sourceRect && child.sourceRect.y === 91;
      }).slice(-1)[0];
      var match = lower && lower.image && String(lower.image.src || lower.image._src || '').match(/counter\/(\d)\.png$/);
      return match ? match[1] : null;
    },
    Image: createFakeImageClass(),
    createjs,
    Sound: {
      sounds: [],
      playSoundOnce(id, volume) {
        this.sounds.push([id, volume]);
      },
    },
    Logger: { LogError() {} },
  };
}

function snapshotLightweightVisuals(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        var horizontal = new ProgressBarVisual();
        horizontal.progress = 1.2;
        horizontal.onTick();
        var vertical = new ProgressBarVisual();
        vertical.isHorizontal = false;
        vertical.progress = 0.25;
        vertical.height = 80;
        vertical.onTick();
        var transparent = new ProgressBarVisual();
        transparent.alpha = 0;
        transparent.onTick();

        var hype = new HypePointsVisual();
        hype.updateText('Hype 12');

        var points = new PointsDisplayVisual('red', 'black', 'Design');
        points.updatePoints(12.7);
        points.onTick();
        var pulseCompleted = false;
        points.pulse(function () { pulseCompleted = true; });

        var circular = new CircularProgressVisual();
        circular.updateValue(180);
        circular.invalidate();
        circular.onTick();
        circular.updateValue(360);

        function lastOp(graphics, name) {
          var matches = graphics.ops.filter(function (op) { return op[0] === name; });
          return matches[matches.length - 1][1];
        }
        function firstOp(graphics, name) {
          var matches = graphics.ops.filter(function (op) { return op[0] === name; });
          return matches[0][1];
        }

        return JSON.stringify({
          progress: {
            horizontalFillWidth: lastOp(horizontal.graphics, 'drawRoundRect')[2],
            verticalFillHeight: lastOp(vertical.graphics, 'drawRoundRect')[3],
            skippedWhenTransparent: transparent.graphics.ops.length === 0,
          },
          hype: {
            text: hype.text.text,
            width: hype.width,
            height: hype.height,
            fill: firstOp(hype.border.graphics, 'beginFill')[0],
          },
          points: {
            points: points.points,
            text: points.text.text,
            textCached: points.textIsCached,
            textCacheCalls: points.text.cacheCalls,
            captionCacheCalls: points.captionText.cacheCalls,
            mainEllipse: lastOp(points.mainShape.graphics, 'drawEllipse'),
            pulseCompleted: pulseCompleted,
          },
          circular: {
            startAngle: circular.startAngle,
            endAngleAfter180: Math.round(lastOp(circular.graphics, 'arc')[4] * 1000) / 1000,
            endAngleAfter360: circular.endAngle,
            invalidAfterTick: circular.invalid,
          },
        });
      }})()`,
      ctx
    )
  );
}

function createVisualGlobals() {
  return {
    createjs: createCreatejsStub(),
    UI: { IS_SEGOE_UI_INSTALLED: false },
    SettingsGameplay: {
      isTextCacheEnabled() {
        return true;
      },
    },
  };
}

function snapshotGameStatusBar(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        var bar = new GameStatusBar();
        bar.startDevelopment();
        var startDevelopment = {
          designAlpha: bar.designPoints.alpha,
          technologyAlpha: bar.technologyPoints.alpha,
          bugsAlpha: bar.bugs.alpha,
        };
        bar.updateProgress(0.5, false);
        var progressShown = {
          shown: bar.progressBar.alpha,
          value: bar.progressBar.progress,
          stateColor: bar.stateText.color,
        };
        bar.updateProgress(false, false);
        progressShown.hiddenColor = bar.stateText.color;
        bar.updateStatusMessage('Working');
        bar.updateGameName();
        var game = {
          title: bar.gameName.text,
          detail: bar.gameDetailText.text,
        };
        bar.updatePoints();
        var gamePoints = {
          design: bar.designPoints.points,
          technology: bar.technologyPoints.points,
          bugs: bar.bugs.points,
        };
        GameManager.company.currentGame = null;
        GameManager.currentEngineDev = { name: 'Engine X', remainingPointsDisplay: 44 };
        bar.startEngine();
        bar.updatePoints();
        gamePoints.engine = bar.enginePoints.points;
        GameManager.currentEngineDev = null;
        GameManager.currentContract = { name: 'Contract X', visualDRemaining: 7, visualTRemaining: 8 };
        bar.startContract();
        bar.updatePoints();
        gamePoints.contractDesign = bar.designPoints.points;
        gamePoints.contractTechnology = bar.technologyPoints.points;
        bar.updateHypePoints(33);
        var hype = {
          alpha: bar.hypePoints.alpha,
          text: bar.hypePoints.text.text,
        };
        var location = bar.getGlobalLocationOfPointsDisplay('t');
        var pulseCompleted = false;
        bar.pulsePointsDisplay('br', function () { pulseCompleted = true; });
        bar.finishEngine();
        return JSON.stringify({
          startDevelopment: startDevelopment,
          progress: progressShown,
          statusMessage: bar.stateText.text,
          game: game,
          points: gamePoints,
          hype: hype,
          location: location,
          pulseCompleted: pulseCompleted,
          end: {
            spawnedPoints: GameManager.spawnedPoints,
            detail: bar.gameDetailText.text,
          },
        });
      }})()`,
      ctx
    )
  );
}

function createGameStatusBarGlobals() {
  return {
    createjs: createCreatejsStub(),
    UI: { IS_SEGOE_UI_INSTALLED: false },
    DESIGN_POINTS_COLOR: '#d',
    TECHNOLOGY_POINTS_COLOR: '#t',
    BUGS_COLOR: '#b',
    SettingsGameplay: {
      isTextCacheEnabled() {
        return false;
      },
    },
    GameManager: {
      spawnedPoints: 5,
      currentEngineDev: null,
      currentContract: null,
      company: {
        currentGame: {
          title: 'Long Strategy Game',
          topic: { name: 'Space' },
          genre: { name: 'Action' },
          secondGenre: { name: 'RPG' },
          designPoints: 11,
          technologyPoints: 22,
          bugs: 3,
        },
      },
    },
  };
}

function snapshotBitmapAnimationWrappers(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        var sheet = new SpriteSheetX({
          targetFPS: { loop: 10, end: 5 },
          baseImage: 'base.png',
        });
        var ended = [];
        var anim = new BitmapAnimationX(sheet, 2);
        anim.onAnimationEnded = function (animation, name) { ended.push(name); };
        anim.gotoAndPlay('loop');
        GameManager.gameTime = 1000;
        anim._tick();
        GameManager.gameTime = 1200;
        anim._tick();
        anim.onFire = true;
        GameManager.gameTime = 1300;
        anim._tick();
        anim.playStoryBoard(['end', '#stop']);
        anim.onAnimationEnd(anim, 'end');
        var saved = anim.saveState();
        anim.setAlpha(0.4);
        anim.setPaused(true);
        anim.loadState({
          currentFrame: 4,
          currentAnimation: 'end',
          storyBoard: ['end'],
          paused: true,
          alpha: 0.4,
        });
        var nameVisual = new CharacterNameVisual({
          id: 2,
          name: 'Dev',
          flags: { expert: 'Engine' },
          getOrientation: function () { return CharacterOrientation.NW; },
        });
        var text = nameVisual.children[0];
        return JSON.stringify({
          sheet: {
            targetFPS: sheet.targetFPS,
            baseImage: sheet.baseImage,
          },
          anim: {
            speedFactor: anim.speedFactor,
            baseImage: anim.baseImage && anim.baseImage.src,
            saved: saved,
            currentAnimation: anim.currentAnimation,
            currentFrame: anim.currentAnimationFrame,
            paused: anim.paused,
            alpha: anim.alpha,
            advanced: anim._advanceCount,
            ended: ended,
          },
          nameVisual: {
            text: text.text,
            baseline: text.textBaseline,
            scaleX: nameVisual.scaleX,
            skewX: nameVisual.skewX,
            skewY: nameVisual.skewY,
            x: nameVisual.x,
            y: nameVisual.y,
          },
        });
      }})()`,
      ctx
    )
  );
}

function createAnimationGlobals() {
  const createjs = createCreatejsStub();
  addBitmapAnimationStubs(createjs);
  return {
    createjs,
    Image: createFakeImageClass(),
    document: createCanvasDocument(),
    window: {
      setTimeout(callback, delay, arg) {
        callback(arg);
      },
    },
    GameFlags: { SLOWDOWN_BASEIMAGE: false },
    GameManager: {
      gameTime: 0,
      company: { currentLevel: 1 },
    },
    CanvasManager: {
      globalScale: 1,
      globalScaleIgnoringLowResBackground: 1,
    },
    VisualsManager: {
      toScreenCoordinates(value, scale) {
        return value * scale;
      },
    },
    UI: { IS_SEGOE_UI_INSTALLED: false },
    CharacterOrientation: { NW: 'NW', SE: 'SE' },
    Missions: {
      getMissionWithId(id) {
        return { name: id };
      },
    },
  };
}

function snapshotCompositeAnimation(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        function fakeAnimation(name, speedFactor) {
          return {
            name: name,
            speedFactor: speedFactor,
            alpha: 1,
            paused: false,
            currentFrame: 2,
            currentAnimationFrame: 2,
            currentAnimation: 'start',
            currentStoryBoard: ['start', 'missing'],
            _animation: { frames: [0, 1, 2] },
            spriteSheet: {
              _animations: ['loop'],
              getAnimation: function (animationName) { return animationName === 'loop' ? { name: 'loop', frames: [0, 1] } : null; },
            },
            stopCount: 0,
            played: [],
            stoppedAt: [],
            setAlpha: function (alpha) { this.alpha = alpha; },
            setPaused: function (paused) { this.paused = paused; },
            stop: function () { this.stopCount++; },
            gotoAndPlay: function (animationName) { this.played.push(animationName); },
            gotoAndStop: function (animationName) { this.stoppedAt.push(animationName); },
            _normalizeFrame: function () {},
            _tick: function () { this.ticked = (this.ticked || 0) + 1; },
          };
        }

        var first = fakeAnimation('a', 1);
        var second = fakeAnimation('b', 1);
        var composite = new CompositeBitmapAnimation();
        composite.addAnimation(first);
        composite.addAnimation(second);
        var visibleBefore = composite.isVisible();
        var mismatch = null;
        try {
          composite.addAnimation(fakeAnimation('bad', 2));
        } catch (error) {
          mismatch = String(error);
        }
        var saved = composite.saveState();
        composite.loadState({
          currentFrame: 3,
          currentAnimation: 'missing',
          storyBoard: ['missing'],
          paused: true,
          alpha: 0.2,
        });
        composite.setAlpha(0.2);
        composite.setPaused(true);
        composite.stop();
        composite.gotoAndPlay('loop');
        composite.gotoAndStop('loop');
        composite.playStoryBoard(['loop']);
        composite._tick();
        var ended = [];
        composite.onAnimationEnded = function (animation, name) { ended.push(name); };
        first.currentStoryBoard = [];
        composite.onAnimationEnd(first, 'done');
        return JSON.stringify({
          visibleBefore: visibleBefore,
          mismatch: mismatch,
          saved: saved,
          loadedAnimations: composite._internalAnimations.map(function (animation) { return animation.currentAnimation; }),
          alphas: composite._internalAnimations.map(function (animation) { return animation.alpha; }),
          paused: composite._internalAnimations.map(function (animation) { return animation.paused; }),
          stops: composite._internalAnimations.map(function (animation) { return animation.stopCount; }),
          plays: composite._internalAnimations.map(function (animation) { return animation.played.last(); }),
          stoppedAt: composite._internalAnimations.map(function (animation) { return animation.stoppedAt.last(); }),
          ticked: composite._internalAnimations.map(function (animation) { return animation.ticked; }),
          ended: ended,
        });
      }})()`,
      ctx
    )
  );
}

function createCompositeAnimationGlobals() {
  const createjs = createCreatejsStub();
  createjs.DisplayObject = function DisplayObject() {};
  createjs.DisplayObject.prototype = {};
  return {
    createjs,
    document: createCanvasDocument(),
  };
}

function createCreatejsStub() {
  function Graphics() {
    this.ops = [];
  }
  for (const name of [
    'clear',
    'beginFill',
    'setStrokeStyle',
    'beginStroke',
    'drawEllipse',
    'drawRoundRect',
    'closePath',
    'beginRadialGradientFill',
    'arc',
  ]) {
    Graphics.prototype[name] = function (...args) {
      this.ops.push([name, args]);
      return this;
    };
  }
  Graphics.getRGB = function (r, g, b, a) {
    return `rgba(${r},${g},${b},${a})`;
  };
  Graphics.getHSL = function (h, s, l) {
    return `hsl(${h},${s}%,${l}%)`;
  };

  function Container() {
    this.initialize();
  }
  Container.prototype.initialize = function () {
    this.children = [];
    this.alpha = this.alpha === undefined ? 1 : this.alpha;
    this.x = this.x || 0;
    this.y = this.y || 0;
  };
  Container.prototype.addChild = function (child) {
    child.parent = this;
    this.children.push(child);
    return child;
  };
  Container.prototype.addChildAt = function (child, index) {
    child.parent = this;
    this.children.splice(index, 0, child);
    return child;
  };
  Container.prototype.removeChild = function (child) {
    this.children = this.children.filter((item) => item !== child);
    child.parent = null;
    return child;
  };
  Container.prototype.removeAllChildren = function () {
    this.children = [];
  };
  Container.prototype.localToGlobal = function (x, y) {
    return { x: (this.x || 0) + x, y: (this.y || 0) + y };
  };
  Container.prototype.swapChildren = function (a, b) {
    const ai = this.children.indexOf(a);
    const bi = this.children.indexOf(b);
    if (ai >= 0 && bi >= 0) {
      this.children[ai] = b;
      this.children[bi] = a;
    }
  };

  function Shape() {
    this.initialize();
  }
  Shape.prototype.initialize = function () {
    this.graphics = new Graphics();
    this.alpha = this.alpha === undefined ? 1 : this.alpha;
    this.x = this.x || 0;
    this.y = this.y || 0;
  };

  function Text(text = '', font = '', color = '') {
    this.text = text;
    this.font = font;
    this.color = color;
    this.cacheID = 0;
    this.cacheCalls = [];
    this.updateCacheCalls = 0;
    this.uncacheCalls = 0;
  }
  Text.prototype.getMeasuredLineHeight = function () {
    const size = /(\d+)pt/.exec(this.font || '');
    return size ? Number(size[1]) + 4 : 18;
  };
  Text.prototype.getMeasuredWidth = function () {
    return String(this.text || '').length * 10;
  };
  Text.prototype.cache = function (...args) {
    this.cacheID++;
    this.cacheCalls.push(args);
  };
  Text.prototype.updateCache = function () {
    this.updateCacheCalls++;
  };
  Text.prototype.uncache = function () {
    this.uncacheCalls++;
  };

  function Shadow(color, x, y, blur) {
    this.color = color;
    this.x = x;
    this.y = y;
    this.blur = blur;
  }

  function FakeTween(target) {
    this.target = target;
    this.actions = [];
  }
  FakeTween.prototype.to = function (props, duration, ease) {
    Object.assign(this.target, props);
    this.actions.push(['to', props, duration, ease || null]);
    return this;
  };
  FakeTween.prototype.wait = function (duration) {
    this.actions.push(['wait', duration]);
    return this;
  };
  FakeTween.prototype.call = function (callback, args, scope) {
    this.actions.push(['call']);
    if (this.deferCalls) this.queue.push({ callback, args: args || [], scope: scope || this.target });
    else callback && callback.apply(scope || this.target, args || []);
    return this;
  };
  FakeTween.prototype.tick = function (delta, paused) {
    this.actions.push(['tick', delta, paused]);
    return this;
  };

  return {
    Graphics,
    Container,
    Shape,
    Text,
    Shadow,
    Tween: {
      queue: [],
      get(target) {
        const tween = new FakeTween(target);
        if (this.deferCalls) tween.deferCalls = true;
        tween.queue = this.queue;
        return tween;
      },
      deferCalls: false,
      flush(limit = 100) {
        let count = 0;
        while (this.queue.length && count < limit) {
          const item = this.queue.shift();
          item.callback && item.callback.apply(item.scope, item.args);
          count++;
        }
        return count;
      },
    },
    Ease: {
      backOut: 'backOut',
      lineer: 'lineer',
    },
  };
}

function addBitmapAnimationStubs(createjs) {
  const frames = (values) => {
    values.last = function () {
      return this[this.length - 1];
    };
    return values;
  };
  createjs.SpriteSheet = function SpriteSheet(config = {}) {
    this.config = config;
    this.complete = true;
    this._animations = Object.keys(config.targetFPS || { loop: 10, end: 5 });
  };
  createjs.SpriteSheet.prototype.getAnimation = function (name) {
    return { name, frames: frames([0, 1, 2]) };
  };
  createjs.SpriteSheet.prototype.getFrame = function () {
    return {
      image: { complete: true },
      rect: { x: 0, y: 0, width: 10, height: 10 },
      regX: 0,
      regY: 0,
    };
  };
  createjs.SpriteSheet.prototype._calculateFrames = function () {
    this.calculated = (this.calculated || 0) + 1;
  };

  createjs.BitmapAnimation = function BitmapAnimation(spriteSheet) {
    this.spriteSheet = spriteSheet;
    this.currentFrame = 0;
    this.currentAnimationFrame = 0;
    this.currentAnimation = null;
    this.currentStoryBoard = null;
    this.paused = true;
    this.alpha = 1;
    this._advanceCount = 0;
    this._animation = null;
  };
  createjs.BitmapAnimation.prototype.gotoAndPlay = function (name) {
    this.currentAnimation = name;
    this._animation = this.spriteSheet.getAnimation(name);
    this.paused = false;
  };
  createjs.BitmapAnimation.prototype.gotoAndStop = function (nameOrFrame) {
    if (typeof nameOrFrame === 'number') this.currentAnimationFrame = nameOrFrame;
    else {
      this.currentAnimation = nameOrFrame;
      this._animation = this.spriteSheet.getAnimation(nameOrFrame);
    }
    this.paused = true;
  };
  createjs.BitmapAnimation.prototype.stop = function () {
    this.paused = true;
  };
  createjs.BitmapAnimation.prototype.advance = function () {
    this.currentAnimationFrame++;
    this.currentFrame++;
  };
  createjs.BitmapAnimation.prototype._normalizeFrame = function () {};
  createjs.BitmapAnimation.prototype.DisplayObject_draw = function () {
    return false;
  };
}

function createFakeImageClass() {
  return function FakeImage() {
    this.complete = true;
    this.naturalWidth = 100;
    this.naturalHeight = 80;
    Object.defineProperty(this, 'src', {
      get() {
        return this._src;
      },
      set(value) {
        this._src = value;
        if (typeof __imageSrcs !== 'undefined') __imageSrcs.push(value);
      },
    });
  };
}

function createCanvasDocument() {
  return {
    createElement(tag) {
      if (tag !== 'canvas') return {};
      return {
        width: 0,
        height: 0,
        getContext() {
          return {
            calls: [],
            clearRect(...args) {
              this.calls.push(['clearRect', args]);
            },
            drawImage(...args) {
              this.calls.push(['drawImage', args.length]);
            },
          };
        },
      };
    },
  };
}
