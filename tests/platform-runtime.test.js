import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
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
      showDevTools() {
        calls.push('showDevTools');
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
    expect(fakeWindow.isFullscreen).toBe(true);
    expect(ctx.NwAdapter.toggleFullscreen()).toBe(false);
    expect(fakeWindow.isFullscreen).toBe(false);
    ctx.NwAdapter.openExternal('https://techindustrylabs.com');
    ctx.NwAdapter.reloadApp(3);
    ctx.NwAdapter.focusWindow();
    ctx.NwAdapter.clearCache();
    ctx.NwAdapter.closeAllWindows();
    expect(ctx.NwAdapter.showDevTools()).toBe(true);

    expect(calls).toEqual([
      'toggle',
      'toggle',
      ['openExternal', 'https://techindustrylabs.com'],
      ['reload', 3],
      'focus',
      'clearCache',
      'closeAllWindows',
      'showDevTools',
    ]);
  });
});

describe('Giai đoạn 2: platform-shim getAppRoot', () => {
  it('ưu tiên process.cwd() khi chạy NW SDK tách khỏi thư mục game', () => {
    const gameRoot = 'C:/tech-industry-tycoon-core/game';
    const sdkRoot = 'C:/tech-industry-tycoon-core/node_modules/nw/nwjs-sdk-v0.112.0-win-x64';
    const ctx = loadRefactorRuntime(
      ['src/platform/runtime-env.js', 'src/platform/nw-adapter.js', 'src/core/platform-shim.js'],
      {
        window: {},
        navigator: { userAgent: 'Mozilla/5.0' },
        process: {
          cwd() {
            return gameRoot;
          },
          execPath: join(sdkRoot, 'nw.exe'),
          versions: { node: '22.0.0', nw: '0.112.0' },
        },
        require(moduleId) {
          if (moduleId === 'path') {
            return {
              dirname(p) {
                const idx = Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\'));
                return idx >= 0 ? p.slice(0, idx) : p;
              },
              join(...parts) {
                return parts.join('/').replace(/\/+/g, '/');
              },
            };
          }
          if (moduleId === 'fs') {
            return {
              existsSync(p) {
                const normalized = String(p).replace(/\\/g, '/');
                return (
                  normalized === `${gameRoot}/package.json` ||
                  normalized === `${gameRoot}/defaultBrowser.html`
                );
              },
            };
          }
          if (moduleId === 'nw.gui') return {};
          throw new Error(`unexpected require: ${moduleId}`);
        },
      }
    );

    expect(ctx.PlatformShim.getAppRoot()).toBe(gameRoot.replace(/\\/g, '/'));
  });
});
