import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { createGameSandbox, loadMonolithRuntime, loadRefactorRuntime, repoRoot } from '../helpers/game-runtime.js';

describe('Layer 2 P3 parity: boot/core helper behavior', () => {
  it('keeps polyfill helper semantics in sync', () => {
    const snapshots = getPolyfillRuntimes().map(({ ctx }) => snapshotPolyfills(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      format: 'Hello dev {1}',
      replaceAll: 'a/b/a',
      startsWith: true,
      weakIndex: 0,
      previous: 'b',
      firstMissing: null,
      countEven: 2,
      average: 3,
      maxEmpty: true,
      min: 1,
      sum: 6,
      except: [1, 3],
      skipTooMany: [],
      addRangeAt: ['x', 'a', 'b', 'y'],
      groupBy: ['b1', 'a1', 'a2'],
      removeMissingReturnsSelf: true,
      round: 1.24,
      replaceAt: 'abXXef',
      randomSignCompany: -1,
      randomSignTwister: -1,
    });
  });

  it('keeps Logger load/save and message behavior in sync', () => {
    const snapshots = getLoggerRuntimes().map(({ ctx }) => snapshotLogger(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0].saved.length).toBeGreaterThan(1);
    expect(JSON.parse(snapshots[0].saved.at(-1).data)).toHaveLength(100);
    expect(snapshots[0].alerts.map((alert) => alert.title)).toEqual(['Error', 'Error']);
    expect(snapshots[0].overlay).toMatchObject({
      top: 660,
      text: 'Visible warning',
      hidden: true,
    });
  });

  it('keeps ResourceManager cache and remove semantics in sync', () => {
    const snapshots = getResourceManagerRuntimes().map(({ ctx }) => snapshotResourceManager(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toEqual({
      callbacks: ['empty', 'loaded', 'cached'],
      added: ['a.png', 'b.png', 'a.png'],
      resources: {
        a: { file: 'a.png' },
        bIsUndefined: true,
        bKeyExists: true,
        cKeyExists: false,
      },
      errors: [],
    });
  });

  it('keeps PlatformShim browser branch behavior in sync', () => {
    const snapshots = getPlatformShimRuntimes().map(({ ctx }) => snapshotPlatformShim(ctx));

    expect(snapshots[0]).toEqual(snapshots[1]);
    expect(snapshots[0]).toMatchObject({
      userName: 'Player',
      html: '<b>x</b>',
      xhrCalls: ['ok'],
      alerts: ['hello'],
      opened: ['https://example.test'],
      fullscreen: true,
      versionFallback: '{VERSION}',
      versionLoaded: '1.7.9',
      scriptFile: 'C:/game/scripts/app.js',
      scriptFileResolved: 'resolved:C:/game/scripts/app.js',
      scriptPath: 'resolved:C:/game/scripts',
      fullVersion: '1.7.9-arm-steam-debug',
      prevented: { drag: true, drop: true },
      reloads: [3],
      closed: 1,
    });
  });
});

function getPolyfillRuntimes() {
  return [
    { name: 'refactor', ctx: loadRefactorRuntime(['src/boot/polyfills.js'], createPolyfillGlobals()) },
    { name: 'monolith', ctx: loadMonolithPolyfillsRuntime(createPolyfillGlobals()) },
  ];
}

function loadMonolithPolyfillsRuntime(extraGlobals) {
  const sandbox = createGameSandbox(extraGlobals);
  const source = readFileSync(join(repoRoot, 'src/_monolith/beautified.js'), 'utf8');
  const startMarker = 'GameFlags = Object.freeze(GameFlags);';
  const start = source.indexOf(startMarker);
  const end = source.indexOf('\nvar Logger =', start);
  if (start < 0 || end < 0) throw new Error('Cannot find polyfills slice');
  vm.runInContext(source.slice(start + startMarker.length, end), sandbox, {
    filename: 'src/_monolith/beautified.js#polyfills',
  });
  return sandbox;
}

function createPolyfillGlobals() {
  return {
    GameFlags: { ghg6: false },
    GameManager: {
      company: {
        rolls: [0.3, 0.1],
        getRandom() {
          return this.rolls.shift();
        },
      },
    },
    MersenneTwister: function MersenneTwister() {},
    jQuery: createPolyfillJquery(),
    $: createPolyfillJquery(),
  };
}

function snapshotPolyfills(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        var addRangeTarget = ['x', 'y'];
        addRangeTarget.addRangeAt(1, ['a', 'b']);
        var removeMissingTarget = [1, 2];
        var removeMissingReturnsSelf = removeMissingTarget.remove(3) === removeMissingTarget;
        var grouped = ['b1', 'a1', 'a2'].groupBy(function (item) { return item[0]; });
        var maxEmpty = isNaN([].max());
        var twister = { random: function () { return 0.2; } };
        return JSON.stringify({
          format: 'Hello {0} {1}'.format('dev'),
          replaceAll: 'a-b-a'.replaceAll('-', '/'),
          startsWith: 'Game'.startsWith('Ga'),
          clamp: (8).clamp(1, 5),
          weakIndex: [1].weakIndexOf('1'),
          pickRandom: ['a', 'b', 'c'].pickRandom(),
          shuffle: ['a', 'b', 'c'].shuffle({ random: function () { return 0; } }),
          previous: ['a', 'b', 'c'].getPrevious(2),
          firstMissing: [].first(),
          last: ['a', 'b'].last(),
          countEven: [1, 2, 4].count(function (value) { return value % 2 === 0; }),
          average: [2, 4].average(),
          maxEmpty: maxEmpty,
          min: [3, 1, 2].min(),
          sum: [1, 2, 3].sum(),
          except: [1, 2, 3].except([2]),
          skipTooMany: [1].skip(3),
          addRangeAt: addRangeTarget,
          groupBy: grouped,
          removeMissingReturnsSelf: removeMissingReturnsSelf,
          randomSignCompany: Math.randomSign(),
          randomSignTwister: MersenneTwister.prototype.randomSign.call(twister),
          round: Math.roundToDecimals(1.235, 2),
          replaceAt: 'abcdef'.replaceAt(2, 'XX'),
        });
      }})()`,
      ctx
    )
  );
}

function getLoggerRuntimes() {
  return [
    { name: 'refactor', ctx: loadRefactorRuntime(['src/core/logger.js'], createLoggerGlobals()) },
    { name: 'monolith', ctx: loadMonolithRuntime(['Logger'], createLoggerGlobals()) },
  ];
}

function createLoggerGlobals() {
  const saved = [];
  const overlay = createLoggerOverlay();
  return {
    __saved: saved,
    __alerts: [],
    __overlay: overlay,
    Date: class FakeDate {
      toISOString() {
        return '2026-06-12T00:00:00Z';
      }
    },
    DataStore: {
      loadSlotAsync(slot, onSuccess) {
        onSuccess(JSON.stringify([{ level: 'OLD', msg: 'old' }]));
      },
      saveToSlotAsync(slot, data, onSuccess) {
        saved.push({ slot, data });
        onSuccess && onSuccess();
      },
    },
    GameManager: {
      modsEnabled: false,
      areModsEnabled() {
        return this.modsEnabled;
      },
    },
    PlatformShim: {
      alert(message, title) {
        this.alerts.push({ message, title });
      },
      alerts: [],
    },
    CanvasManager: { backgroundCanvas: { height: 720 } },
    $: createLoggerJquery(overlay),
  };
}

function snapshotLogger(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        Logger.load();
        Logger.LogInfo('info', { stack: 'info-stack', number: 1 });
        for (var i = 0; i < 105; i++) Logger.LogInfo('msg-' + i, { stack: 'stack-' + i, number: i });
        Logger.LogModError('mod-msg', { toString: function () { return 'mod-error'; }, stack: 'mod-stack', number: 7 });
        Logger.LogError('err-msg', { toString: function () { return 'err'; }, stack: 'err-stack', number: 8 }, 'display-msg');
        Logger.LogWarning('warn-msg', null, 'Visible warning');
        return JSON.stringify({
          saved: __saved,
          alerts: PlatformShim.alerts,
          overlay: {
            top: __overlay.styles.top,
            text: __overlay[0].innerText,
            hidden: __overlay.hidden,
            opacity: __overlay.styles.opacity,
          },
        });
      }})()`,
      ctx
    )
  );
}

function createLoggerOverlay() {
  return {
    0: { innerText: '' },
    styles: {},
    hidden: true,
    css(key, value) {
      if (typeof key === 'object') Object.assign(this.styles, key);
      else this.styles[key] = value;
      return this;
    },
    show() {
      this.hidden = false;
      return this;
    },
    hide() {
      this.hidden = true;
      return this;
    },
    transit(styles, duration, callback) {
      Object.assign(this.styles, styles);
      callback && callback.call(this);
      return this;
    },
  };
}

function createLoggerJquery(overlay) {
  return function jquery(selector) {
    if (selector === '#gameErrorOverlay') return overlay;
    return overlay;
  };
}

function getResourceManagerRuntimes() {
  return [
    { name: 'refactor', ctx: loadRefactorRuntime(['src/core/resource-manager.js'], createResourceManagerGlobals()) },
    { name: 'monolith', ctx: loadMonolithRuntime(['GameDev'], createResourceManagerGlobals()) },
  ];
}

function createResourceManagerGlobals() {
  const added = [];
  const errors = [];
  const preloaders = [];
  function FakePreloader() {
    this.files = [];
    preloaders.push(this);
  }
  FakePreloader.prototype.addFiles = function (url) {
    added.push(url);
    this.files.push(url);
  };
  FakePreloader.prototype.getFile = function (url) {
    return { file: url };
  };
  return {
    __added: added,
    __errors: errors,
    __preloaders: preloaders,
    html5Preloader: FakePreloader,
    alert(error) {
      errors.push(error);
    },
  };
}

function snapshotResourceManager(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        var callbacks = [];
        var rm = GameDev.ResourceManager;
        rm.ensureResources([], function () { callbacks.push('empty'); });
        rm.ensureResources(['a.png', 'b.png', 'a.png'], function () { callbacks.push('loaded'); });
        __preloaders[0].onfinish();
        rm.ensureResources(['a.png'], function () { callbacks.push('cached'); });
        rm.removeResources(['b.png', 'c.png']);
        return JSON.stringify({
          callbacks: callbacks,
          added: __added,
          resources: {
            a: rm.resources['a.png'],
            bIsUndefined: rm.resources['b.png'] === undefined,
            bKeyExists: Object.prototype.hasOwnProperty.call(rm.resources, 'b.png'),
            cKeyExists: Object.prototype.hasOwnProperty.call(rm.resources, 'c.png'),
          },
          errors: __errors,
        });
      }})()`,
      ctx
    )
  );
}

function getPlatformShimRuntimes() {
  return [
    { name: 'refactor', ctx: loadRefactorRuntime(['src/core/platform-shim.js'], createPlatformShimGlobals()) },
    { name: 'monolith', ctx: loadMonolithRuntime(['PlatformShim'], createPlatformShimGlobals()) },
  ];
}

function createPlatformShimGlobals() {
  const state = {
    alerts: [],
    opened: [],
    reloads: [],
    closed: 0,
  };
  const fakePath = {
    dirname(value) {
      return String(value).slice(0, String(value).lastIndexOf('/'));
    },
    resolve(value) {
      return 'resolved:' + String(value).replaceAll('\\', '/');
    },
  };
  return {
    __state: state,
    GameFlags: {
      IS_LOW_RES: false,
      ARM_VERSION: true,
      IS_STEAM: true,
      ghg6: true,
    },
    Logger: {
      infos: [],
      errors: [],
      LogInfo(message) {
        this.infos.push(message);
      },
      LogError(message, error, display) {
        this.errors.push({ message, error, display });
      },
    },
    ErrorReporting: { reports: [] },
    window: {},
    document: { currentScript: { src: 'file:///C:/game/../scripts/app.js' } },
    process: { execPath: 'C:/game/nw.exe' },
    alert(message) {
      state.alerts.push(message);
    },
    require(moduleName) {
      if (moduleName === 'nw.gui') {
        return {
          Shell: {
            openExternal(url) {
              state.opened.push(url);
            },
          },
          Window: {
            get() {
              return {
                isFullscreen: false,
                toggleFullscreen() {
                  this.isFullscreen = !this.isFullscreen;
                },
                reload(value) {
                  state.reloads.push(value);
                },
              };
            },
          },
          App: {
            closeAllWindows() {
              state.closed++;
            },
          },
        };
      }
      if (moduleName === 'path') return fakePath;
      throw new Error('unexpected require ' + moduleName);
    },
  };
}

function snapshotPlatformShim(ctx) {
  return JSON.parse(
    vm.runInContext(
      `(${function () {
        var xhrCalls = [];
        var unsafeRan = false;
        PlatformShim.execUnsafeLocalFunction(function () { unsafeRan = true; });
        PlatformShim.xhr({}, function () { xhrCalls.push('ok'); }, function () { xhrCalls.push('fail'); });
        PlatformShim.alert('hello', 'title');
        PlatformShim.openUrlExternal('https://example.test');
        var fullscreen = PlatformShim.toggleFullscreen();
        var versionFallback = PlatformShim.getVersion();
        UpdateChecker = { VERSION: '1.7.9' };
        var versionLoaded = PlatformShim.getVersion();
        var scriptFile = PlatformShim.getScriptFile(false);
        var scriptFileResolved = PlatformShim.getScriptFile(true);
        var scriptPath = PlatformShim.getScriptPath(true);
        var fullVersion = PlatformShim.getFullVersionString();
        var dragEvent = { prevented: false, preventDefault: function () { this.prevented = true; } };
        var dropEvent = { prevented: false, preventDefault: function () { this.prevented = true; } };
        window.ondragover(dragEvent);
        window.ondrop(dropEvent);
        PlatformShim.restartApp();
        PlatformShim.terminateApp();
        return JSON.stringify({
          unsafeRan: unsafeRan,
          userName: PlatformShim.getUserName(),
          html: PlatformShim.toStaticHtml('<b>x</b>'),
          xhrCalls: xhrCalls,
          alerts: __state.alerts,
          opened: __state.opened,
          fullscreen: fullscreen,
          versionFallback: versionFallback,
          versionLoaded: versionLoaded,
          scriptFile: scriptFile,
          scriptFileResolved: scriptFileResolved,
          scriptPath: scriptPath,
          fullVersion: fullVersion,
          prevented: { drag: dragEvent.prevented, drop: dropEvent.prevented },
          reloads: __state.reloads,
          closed: __state.closed,
        });
      }})()`,
      ctx
    )
  );
}

function createPolyfillJquery() {
  const fn = {
    extend(obj) {
      Object.assign(fn, obj);
      return fn;
    },
  };
  function jquery() {
    return {
      on() {
        return this;
      },
      unbind() {
        return this;
      },
      click() {
        return this;
      },
      one() {
        return this;
      },
      enableActiveClassOnClick() {
        return this;
      },
    };
  }
  jquery.fn = fn;
  jquery.prototype = fn;
  return jquery;
}
