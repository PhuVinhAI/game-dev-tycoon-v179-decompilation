import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { repoRoot } from '../helpers/game-runtime.js';

describe('splash startup resize guard', () => {
  it('ignores Android/WebView resize events before CanvasManager is initialized', () => {
    const sandbox = createStartupSandbox();
    const source = readFileSync(join(repoRoot, 'src/boot/splash-startup.js'), 'utf8');

    vm.runInContext(source, sandbox, { filename: 'src/boot/splash-startup.js' });

    expect(() => sandbox.__handlers.resize()).not.toThrow();
    expect(sandbox.__bodySizeWrites).toEqual([]);
    expect(sandbox.CanvasManager.updateCalls).toBe(0);
  });

  it('ignores touch resize events while a text input owns focus', () => {
    const sandbox = createStartupSandbox();
    const source = readFileSync(join(repoRoot, 'src/boot/splash-startup.js'), 'utf8');

    vm.runInContext(source, sandbox, { filename: 'src/boot/splash-startup.js' });
    sandbox.__handlers.ready();
    sandbox.__bodySizeWrites.length = 0;
    sandbox.CanvasManager.updateSizeCalls = 0;
    sandbox.CanvasManager.updateCalls = 0;
    sandbox.GameManager.autoSaveCalls = 0;
    sandbox.document.activeElement = { tagName: 'INPUT' };

    sandbox.__handlers.resize();

    expect(sandbox.__bodySizeWrites).toEqual([]);
    expect(sandbox.CanvasManager.updateSizeCalls).toBe(0);
    expect(sandbox.CanvasManager.updateCalls).toBe(0);
    expect(sandbox.GameManager.autoSaveCalls).toBe(0);
    expect(sandbox.__scheduledTimeouts).toEqual([]);
  });

  it('ignores touch resize events while Android native input is active', () => {
    const sandbox = createStartupSandbox();
    const source = readFileSync(join(repoRoot, 'src/boot/splash-startup.js'), 'utf8');

    vm.runInContext(source, sandbox, { filename: 'src/boot/splash-startup.js' });
    sandbox.__handlers.ready();
    sandbox.__bodySizeWrites.length = 0;
    sandbox.CanvasManager.updateSizeCalls = 0;
    sandbox.CanvasManager.updateCalls = 0;
    sandbox.GameManager.autoSaveCalls = 0;
    sandbox.window.AndroidNativeInput = {
      isActive() {
        return true;
      },
    };

    sandbox.__handlers.resize();

    expect(sandbox.__bodySizeWrites).toEqual([]);
    expect(sandbox.CanvasManager.updateSizeCalls).toBe(0);
    expect(sandbox.CanvasManager.updateCalls).toBe(0);
    expect(sandbox.GameManager.autoSaveCalls).toBe(0);
    expect(sandbox.__scheduledTimeouts).toEqual([]);
  });
});

function createStartupSandbox() {
  const handlers = {};
  const bodySizeWrites = [];
  const scheduledTimeouts = [];
  const windowObject = { innerWidth: 915, innerHeight: 412 };
  const documentObject = {
    body: { __kind: 'body' },
    activeElement: null,
    addEventListener() {},
    getElementById(id) {
      return { id };
    },
  };

  function jquery(target) {
    return new JQueryWrapper(target, handlers, bodySizeWrites);
  }

  jquery.prototype = JQueryWrapper.prototype;
  jquery.prototype.slider = function () {
    return this;
  };

  const sandbox = vm.createContext({
    __handlers: handlers,
    __bodySizeWrites: bodySizeWrites,
    __scheduledTimeouts: scheduledTimeouts,
    window: windowObject,
    document: documentObject,
    PlatformShim: {
      ISWIN8: false,
      hasNode() {
        return false;
      },
      isTouchCapable() {
        return true;
      },
    },
    CanvasManager: {
      updateCalls: 0,
      updateSizeCalls: 0,
      init() {},
      initLeftScreen() {},
      initRightScreen() {},
      updateCanvasSizes() {
        this.updateSizeCalls++;
      },
      update() {
        this.updateCalls++;
      },
    },
    CustomAlert: { init() {} },
    ModSupport: { init() {} },
    Logger: { load() {}, LogInfo() {}, LogError() {} },
    Localization: { processHtml() {} },
    Knowledge: { loadPlayerKnowledge() {} },
    Sound: { init() {}, playBackgroundMusic() {} },
    GameManager: {
      autoSaveCalls: 0,
      ghg0() {
        return false;
      },
      init() {},
      getSaveGames() {
        return [];
      },
      startDrawLoop() {},
      autoSave() {
        this.autoSaveCalls++;
      },
    },
    DataStore: {
      init(callback) {
        callback();
      },
    },
    UI: {
      showNewsletterWidget() {},
      showMainMenuBanner() {},
      isPanelOpen() {
        return false;
      },
      hideAboutBadge() {},
    },
    Greenworks: null,
    ghg4: { init() {} },
    require() {
      throw new Error('require must not be called in WebView startup test');
    },
    setTimeout(callback, delay) {
      scheduledTimeouts.push({ callback, delay });
      return scheduledTimeouts.length;
    },
    clearTimeout() {},
    console,
    jQuery: jquery,
    $: jquery,
  });

  vm.runInContext(
    [
      'String.prototype.localize = function() { return String(this); };',
      'String.prototype.format = function() {',
      '  var args = arguments;',
      '  return this.replace(/{(\\d+)}/g, function(match, index) {',
      '    return typeof args[index] != "undefined" ? args[index] : match;',
      '  });',
      '};',
    ].join('\n'),
    sandbox
  );

  return sandbox;
}

class JQueryWrapper {
  constructor(target, handlers, bodySizeWrites) {
    this.target = target;
    this.handlers = handlers;
    this.bodySizeWrites = bodySizeWrites;
    this.selector = typeof target === 'string' ? target : '';
    this[0] = { disabled: false };
  }

  resize(handler) {
    this.handlers.resize = handler;
    return this;
  }

  ready(handler) {
    this.handlers.ready = handler;
    return this;
  }

  width(value) {
    if (typeof value === 'number') {
      this.bodySizeWrites.push({ width: value });
      return this;
    }
    return 915;
  }

  height(value) {
    if (typeof value === 'number') {
      this.bodySizeWrites.push({ height: value });
      return this;
    }
    return 412;
  }

  find() {
    return this;
  }

  unbind() {
    return this;
  }

  hide() {
    return this;
  }

  fadeIn() {
    return this;
  }

  fadeOut() {
    return this;
  }

  html() {
    return this;
  }

  css() {
    return this;
  }

  attr() {
    return this;
  }

  load(callback) {
    callback();
    return this;
  }

  transition(_options, _duration, callback) {
    if (callback) callback();
    return this;
  }

  text() {
    return this;
  }

  delay() {
    return this;
  }

  effect() {
    return this;
  }

  clickExcl() {
    return this;
  }

  off() {
    return this;
  }

  remove() {
    return this;
  }
}
