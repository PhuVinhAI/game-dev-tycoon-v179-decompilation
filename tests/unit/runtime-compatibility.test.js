import { describe, expect, it, vi } from 'vitest';
import { publishRuntime } from '../../src/runtime/compatibility.js';
import { loadRefactorRuntime } from '../helpers/game-runtime.js';

describe('Tương thích runtime sau khi chuyển sang ESM', () => {
  it('giữ chung giá trị giữa binding của module và API mà mod đọc hoặc gán', () => {
    const global = { Notification: 'API của trình duyệt' };
    let Notification = 'API của core';

    publishRuntime({
      get Notification() { return Notification; },
      set Notification(value) { Notification = value; },
    }, global);

    expect(global.Notification).toBe('API của core');
    global.Notification = 'API do mod thay thế';
    expect(Notification).toBe('API do mod thay thế');
    Notification = 'API của core mới';
    expect(global.Notification).toBe('API của core mới');
  });

  it.each([
    ['web', false, false],
    ['web', true, true],
    [null, false, true],
    [null, true, true],
  ])('giữ hành vi nhạc khởi động với đích %s và Node %s', (target, hasNode, playsJingle) => {
    let preloader;
    const context = loadRefactorRuntime(['src/core/sound.js'], {
      document: { documentElement: { getAttribute: () => target } },
      PlatformShim: { hasNode: () => hasNode },
      createjs: {
        Sound: { registerPlugins() {} },
        LoadQueue: function () {
          preloader = this;
          this.installPlugin = vi.fn();
          this.loadManifest = vi.fn();
        },
      },
    });
    context.Sound.playJingle = vi.fn();

    context.Sound.init();
    preloader.onComplete();

    expect(preloader.loadManifest).toHaveBeenCalledOnce();
    expect(context.Sound.playJingle).toHaveBeenCalledTimes(playsJingle ? 1 : 0);
  });
});
