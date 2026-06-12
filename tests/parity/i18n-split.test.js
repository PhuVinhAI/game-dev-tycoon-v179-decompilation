import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

function readLanguages(source) {
  const context = {};
  vm.createContext(context);
  vm.runInContext(source, context);
  return context.Languages;
}

function buildFromSplitSources() {
  const manifest = JSON.parse(readFileSync('game/i18n/languages/manifest.json', 'utf8'));
  const chunks = ['var Languages = {};', '(function(){'];
  for (const lang of manifest) {
    chunks.push(
      readFileSync(join('game/i18n/languages', `${lang}.js`), 'utf8')
        .replace(/^\s*var\s+Languages\s*=\s*Languages\s*\|\|\s*\{\};?\s*$/gm, '')
        .replace(/\r\n?/g, '\n')
        .trim()
    );
  }
  chunks.push('})();');
  return chunks.join('\n') + '\n';
}

describe('i18n split language sources', () => {
  it('rebuild to the same Languages payload as the runtime bundle', () => {
    const bundle = readLanguages(readFileSync('game/i18n/languages.js', 'utf8'));
    const source = readLanguages(buildFromSplitSources());

    expect(Object.keys(source)).toEqual(Object.keys(bundle));
    for (const key of Object.keys(bundle)) {
      expect(source[key]).toEqual(bundle[key]);
    }
  });

  it('tracks all language source files in the manifest', () => {
    const manifest = JSON.parse(readFileSync('game/i18n/languages/manifest.json', 'utf8'));
    expect(manifest).toEqual([
      'arsa',
      'cs',
      'de',
      'el',
      'es',
      'fr',
      'hu',
      'it',
      'ko',
      'nl',
      'pl',
      'ptbr',
      'ru',
      'sv',
      'tr',
      'uk',
      'vi',
      'zhcn',
    ]);
  });
});
