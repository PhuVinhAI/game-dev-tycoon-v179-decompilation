import { describe, expect, it } from 'vitest';
import { loadRefactorRuntime } from './helpers/game-runtime.js';

describe('Giai đoạn 2: runtime-env', () => {
  it('phân loại web khi không có NW/Capacitor', () => {
    const ctx = loadRefactorRuntime(['src/platform/runtime-env.js'], {
      window: {},
      navigator: { userAgent: 'Mozilla/5.0' },
    });

    expect(ctx.RuntimeEnv.getKind()).toBe('web');
    expect(ctx.RuntimeEnv.isWeb()).toBe(true);
    expect(ctx.RuntimeEnv.isDesktopNw()).toBe(false);
    expect(ctx.RuntimeEnv.isAndroid()).toBe(false);
  });

  it('phân loại desktop-nw khi process.versions.nw tồn tại', () => {
    const ctx = loadRefactorRuntime(['src/platform/runtime-env.js'], {
      window: {},
      navigator: { userAgent: 'Mozilla/5.0' },
      process: { versions: { node: '22.0.0', nw: '0.112.0' } },
      require() {
        return {};
      },
    });

    expect(ctx.RuntimeEnv.getKind()).toBe('desktop-nw');
    expect(ctx.RuntimeEnv.isDesktopNw()).toBe(true);
  });

  it('phân loại android qua Capacitor native', () => {
    const ctx = loadRefactorRuntime(['src/platform/runtime-env.js'], {
      window: {
        Capacitor: {
          isNativePlatform() {
            return true;
          },
        },
      },
      navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14)' },
    });

    expect(ctx.RuntimeEnv.getKind()).toBe('android');
    expect(ctx.RuntimeEnv.isAndroid()).toBe(true);
  });
});

describe('Giai đoạn 2: nw-adapter', () => {
  it('no-op an toàn khi không có nw.gui', () => {
    const ctx = loadRefactorRuntime(['src/platform/nw-adapter.js']);

    expect(ctx.NwAdapter.isAvailable()).toBe(false);
    expect(ctx.NwAdapter.getWindow()).toBeNull();
    expect(ctx.NwAdapter.toggleFullscreen()).toBe(false);
    expect(() => ctx.NwAdapter.openExternal('https://example.com')).not.toThrow();
    expect(() => ctx.NwAdapter.closeAllWindows()).not.toThrow();
  });

  it('ủy quyền API qua nw.gui khi có sẵn', () => {
    const calls = [];
    const fakeWindow = {
      isFullscreen: false,
      toggleFullscreen() {
        this.isFullscreen = !this.isFullscreen;
        calls.push('toggle');
      },
      focus() {
        calls.push('focus');
      },
      reload(mode) {
        calls.push(['reload', mode]);
      },
      close(force) {
        calls.push(['close', force]);
      },
      on(event, handler) {
        calls.push(['on', event, handler]);
      },
    };
    const ctx = loadRefactorRuntime(['src/platform/nw-adapter.js'], {
      require(moduleId) {
        if (moduleId !== 'nw.gui') throw new Error('unexpected require');
        return {
          Window: {
            get() {
              return fakeWindow;
            },
          },
          Shell: {
            openExternal(url) {
              calls.push(['openExternal', url]);
            },
          },
          App: {
            closeAllWindows() {
              calls.push('closeAllWindows');
            },
            clearCache() {
              calls.push('clearCache');
            },
          },
        };
      },
    });

    expect(ctx.NwAdapter.isAvailable()).toBe(true);
    expect(ctx.NwAdapter.toggleFullscreen()).toBe(true);
    ctx.NwAdapter.openExternal('https://greenheartgames.com');
    ctx.NwAdapter.reloadApp(3);
    ctx.NwAdapter.focusWindow();
    ctx.NwAdapter.clearCache();
    ctx.NwAdapter.closeAllWindows();

    expect(calls).toEqual([
      'toggle',
      ['openExternal', 'https://greenheartgames.com'],
      ['reload', 3],
      'focus',
      'clearCache',
      'closeAllWindows',
    ]);
  });
});
