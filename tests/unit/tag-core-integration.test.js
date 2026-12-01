import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { bundleRuntimeScript, repoRoot } from '../helpers/game-runtime.js';

const entry = bundleRuntimeScript('import "./src/presentation/tag/index.js";');

describe('Giao diện TAG trong core', () => {
  it('chỉ nạp dữ liệu và thư viện TAG bắt buộc một lần theo thứ tự', async () => {
    const { context, loaded } = createLoader('libs/circle-progress.js');
    expect(context.MOD_DIR).toBe('./tag-ui/');
    expect(vm.runInContext('typeof installMainMenu', context)).toBe('undefined');
    const ready = context.tagMod.load();

    expect(context.tagMod.load()).toBe(ready);
    await expect(ready).rejects.toThrow('libs/circle-progress.js');
    expect(loaded).toEqual([
      'translations/tagmod-translations.json',
      'libs/Chart.min.js',
      'libs/circle-progress.js',
    ]);
    expect(context.tagMod.showMainMenu).toBeUndefined();
  });

  it('chặn việc mở menu khi bước cài giao diện gặp lỗi', async () => {
    const { context, loaded } = createLoader();
    context.Knowledge = new Proxy({}, {
      set() { throw new Error('Không mở được phần gợi ý TAG.'); },
    });

    await expect(context.tagMod.load()).rejects.toThrow('Không mở được phần gợi ý TAG.');
    expect(loaded.at(-1)).toBe('libs/circle-progress.js');
    expect(context.tagMod.patch).toBeTypeOf('function');
    expect(context.tagMod.showMainMenu).toBeUndefined();
  });

  it('bỏ mục TAG khỏi danh sách mod đã ghi trong bản lưu cũ', () => {
    const context = vm.createContext({});
    vm.runInContext(readFileSync(join(repoRoot, 'game', 'js', 'modSupport.js'), 'utf8'), context);
    const legacy = { id: 'TAGMod' };
    const optional = { id: 'optional-mod' };

    expect(context.ModSupport.getOptionalSaveMods([legacy, optional])).toEqual([optional]);
    expect(context.ModSupport.checkMissingMods([legacy, optional], [])).toEqual([optional]);
  });
});

describe('QuickTest', () => {
  it('chỉ thêm một mục Dev Mod khi nạp lại script và giữ hàm nội bộ trong block', () => {
    const entries = [];
    const data = new Map();
    const body = {
      data(key, value) {
        if (value === undefined) return data.get(key);
        data.set(key, value);
      },
    };
    const context = vm.createContext({
      console: { log() {} },
      $: () => body,
      TechTycoon: {
        eventKeys: { ui: { contextMenuShowing: 'menu' }, mod: { loadError: 'error' } },
        on(key, handler) { entries.push([key, handler]); },
      },
    });
    const filename = 'game/mods/techtycoon-quickTest/main.js';
    const source = readFileSync(join(repoRoot, filename), 'utf8');

    vm.runInContext(source, context, { filename });
    vm.runInContext(source, context, { filename });

    expect(entries.map(([key]) => key)).toEqual(['menu', 'error']);
    const menu = { items: [] };
    entries[0][1](menu);
    expect(menu.items.map(({ label }) => label)).toEqual(['Dev Mod...']);
    expect(vm.runInContext('typeof openStageFour', context)).toBe('undefined');
  });
});

function createLoader(failure) {
  const loaded = [];
  const element = {
    toggleClass() { return this; },
    find() { return this; },
    hide() { return this; },
    append() { return this; },
  };
  const context = vm.createContext({
    $: Object.assign(() => element, {
      ajax({ url, success }) {
        loaded.push(url.replace('./tag-ui/', ''));
        success({});
      },
    }),
    document: {
      createElement: () => ({}),
      head: {
        appendChild(script) {
          const path = script.src.replace('./tag-ui/', '');
          loaded.push(path);
          if (path === failure) {
            script.onerror();
            return;
          }
          script.onload();
        },
      },
    },
    requireLoad([path], resolve) {
      loaded.push(path.replace('./tag-ui/', ''));
      resolve();
    },
    TechTycoon: { getDataStore: () => ({ settings: {} }) },
  });
  vm.runInContext('String.prototype.localize = function() { return String(this); };', context);
  vm.runInContext(entry, context, { filename: 'compressed/tagUi.js' });
  return { context, loaded };
}
