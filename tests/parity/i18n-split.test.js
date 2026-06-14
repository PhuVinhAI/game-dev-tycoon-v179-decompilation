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

function getLanguageEntries(lang) {
  return readLanguages(readFileSync(join('game/i18n/languages', `${lang}.js`), 'utf8'))[lang].values;
}

function keyOf(value, comment = '') {
  return `${value}°°${comment}`;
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

  it('covers workstation UI and catalog strings in Vietnamese', () => {
    const entries = getLanguageEntries('vi');
    const keys = new Set(entries.map((entry) => keyOf(entry.value, entry.comment || '')));
    const values = new Set(entries.map((entry) => entry.value));

    [
      keyOf('Storage', 'workstation part category'),
      keyOf(
        '{0} | slots CPU {1}, RAM {2}, GPU {3}, Storage {4} | max tier {5} | {6} per month',
        'workstation detail'
      ),
      keyOf('Empty slot', 'workstation part slot'),
      keyOf('Workstation chassis', 'cash log'),
      keyOf('A new Workstation Chassis is now available: {0}. Check the Workstation shop for expansion options.'),
      keyOf(
        'Google has introduced Android, an open mobile platform that will run on phones from multiple manufacturers. Analysts expect the open approach and growing smartphone market to create a strong alternative ecosystem for mobile games. Android development will be available {0}.',
        '{0} is date referral sentence fragment'
      ),
    ].forEach((key) => {
      expect(keys.has(key), key).toBe(true);
    });

    const workstationSource = readFileSync('src/domain/workstation/workstation-service.js', 'utf8');
    const catalogBlock = workstationSource.slice(
      workstationSource.indexOf('var PARTS = ['),
      workstationSource.indexOf('  enrichPartVendors();')
    );
    const catalogStrings = [...catalogBlock.matchAll(/\b(?:name|description):\s*"([^"]+)"/g)].map(
      (match) => match[1]
    );
    const missing = [...new Set(catalogStrings)].filter((value) => !values.has(value));

    expect(missing).toEqual([]);
  });
});
