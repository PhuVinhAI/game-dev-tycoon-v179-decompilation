import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { repoRoot } from '../helpers/game-runtime.js';

const hardwareSource = readFileSync(join(repoRoot, 'game/mods/TAG_Mod/Code/hardware.js'), 'utf8');

describe('TAG Mod hardware menu', () => {
  it('trả về ảnh console chưa dùng khi tạo console đầu tiên', () => {
    const sandbox = loadHardwareSandbox({});

    expect(sandbox.tagMod.getAvailableConsoleImages()).toEqual([
      'CustomPlatform1V1.png',
      'CustomPlatform1V2.png',
      'CustomPlatform1V3.png',
      'CustomPlatform2V1.png',
      'CustomPlatform2V2.png',
      'CustomPlatform2V3.png',
    ]);
  });

  it('bỏ qua generation console đã dùng', () => {
    const sandbox = loadHardwareSandbox({ console1Used: true });

    expect(sandbox.tagMod.getAvailableConsoleImages()).toEqual([
      'CustomPlatform2V1.png',
      'CustomPlatform2V2.png',
      'CustomPlatform2V3.png',
      'CustomPlatform3V1.png',
      'CustomPlatform3V2.png',
      'CustomPlatform3V3.png',
    ]);
  });

  it('reset flag khi đã dùng hết ảnh console mà không lặp vô hạn', () => {
    const flags = {
      console1Used: true,
      console2Used: true,
      console3Used: true,
      console4Used: true,
    };
    const sandbox = loadHardwareSandbox(flags);

    expect(sandbox.tagMod.getAvailableConsoleImages()).toEqual([
      'CustomPlatform1V1.png',
      'CustomPlatform1V2.png',
      'CustomPlatform1V3.png',
      'CustomPlatform2V1.png',
      'CustomPlatform2V2.png',
      'CustomPlatform2V3.png',
    ]);
    expect(flags).toEqual({
      console1Used: undefined,
      console2Used: undefined,
      console3Used: undefined,
      console4Used: undefined,
    });
  });
});

function loadHardwareSandbox(flags) {
  const sandbox = {
    GameManager: {
      company: {
        flags,
      },
    },
    UI: {},
    tagMod: {
      patch() {},
    },
    $: function(callback) {
      if (typeof callback === 'function') {
        callback();
      }
      return {};
    },
  };

  vm.createContext(sandbox);
  vm.runInContext(hardwareSource, sandbox, { filename: 'game/mods/TAG_Mod/Code/hardware.js' });
  return sandbox;
}
