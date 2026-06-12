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
});

function createStartupSandbox() {
  const handlers = {};
  const bodySizeWrites = [];
  const windowObject = { innerWidth: 915, innerHeight: 412 };
  const documentObject = {
    body: { __kind: 'body' },
    addEventListener() {},
  };

  function jquery(target) {
    return new JQueryWrapper(target, handlers, bodySizeWrites);
  }

  jquery.prototype = JQueryWrapper.prototype;
  jquery.prototype.slider = function () {
    return this;
  };

  return vm.createContext({
    __handlers: handlers,
    __bodySizeWrites: bodySizeWrites,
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
    GameManager: {},
    DataStore: {},
    UI: {},
    Greenworks: null,
    ghg4: { init() {} },
    require() {
      throw new Error('require must not be called in WebView startup test');
    },
    setTimeout,
    clearTimeout,
    console,
    jQuery: jquery,
    $: jquery,
  });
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
}
