import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { repoRoot } from '../helpers/game-runtime.js';

const tagRoot = join(repoRoot, 'game', 'tag-ui');
const entry = readFileSync(join(tagRoot, 'Main.js'), 'utf8');

describe('Giao diện TAG trong core', () => {
  it('nạp hết các module TAG đúng một lần trước khi hiện menu', async () => {
    const { context, loaded } = createLoader();
    const ready = context.tagMod.load();

    expect(context.tagMod.load()).toBe(ready);
    await ready;
    expect(loaded.slice(0, 5)).toEqual([
      'Code/localization.js',
      'translations/tagmod-translations.json',
      'libs/Chart.min.js',
      'libs/circle-progress.js',
      'Code/polyfills.js',
    ]);
    expect(loaded.at(-1)).toBe('Code/mainmenu.js');
    expect(loaded.filter((path) => path.startsWith('Code/')).sort()).toEqual(
      readdirSync(join(tagRoot, 'Code')).map((file) => 'Code/' + file).sort(),
    );
  });

  it('chặn việc mở menu khi một module TAG bắt buộc bị lỗi', async () => {
    const { context, loaded } = createLoader('Code/hud.js');

    await expect(context.tagMod.load()).rejects.toThrow('Code/hud.js');
    expect(loaded).not.toContain('Code/mainmenu.js');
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

function createLoader(failure) {
  const loaded = [];
  const element = {
    toggleClass() { return this; },
    find() { return this; },
    hide() { return this; },
    append() { return this; },
  };
  const context = vm.createContext({
    $: () => element,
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
          if (path === 'Code/localization.js') {
            context.tagMod.loadTranslations = () => {
              loaded.push('translations/tagmod-translations.json');
              return Promise.resolve();
            };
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
  vm.runInContext(entry, context, { filename: 'tag-ui/Main.js' });
  return { context, loaded };
}
