import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const scriptFile = fileURLToPath(import.meta.url);
const root = join(dirname(scriptFile), '..');
const i18nRoot = join(root, 'game', 'i18n');
const sourceDir = join(i18nRoot, 'languages');
const manifestFile = join(sourceDir, 'manifest.json');
const bundleFile = join(i18nRoot, 'languages.js');

function readLanguages(file) {
  const source = readFileSync(file, 'utf8');
  const context = {};
  vm.createContext(context);
  vm.runInContext(source, context, { filename: file });
  if (!context.Languages || typeof context.Languages !== 'object') {
    throw new Error(`${file} did not define global Languages`);
  }
  return context.Languages;
}

function formatEntry(entry) {
  const fields = [];
  fields.push(`      "value": ${JSON.stringify(entry.value)}`);
  if (Object.prototype.hasOwnProperty.call(entry, 'comment')) {
    fields.push(`      "comment": ${JSON.stringify(entry.comment)}`);
  }
  fields.push(`      "translation": ${JSON.stringify(entry.translation)}`);
  return `    {\n${fields.join(',\n')}\n    }`;
}

function formatLanguageValue(value) {
  if (value && Array.isArray(value.values)) {
    return `{\n  "values": [\n${value.values.map(formatEntry).join(',\n')}\n  ]\n}`;
  }
  return JSON.stringify(value, null, 2);
}

function splitCurrentBundle() {
  const languages = readLanguages(bundleFile);
  const langCodes = [...new Set(Object.keys(languages).map((key) => key.split('_')[0]))];
  mkdirSync(sourceDir, { recursive: true });
  writeFileSync(manifestFile, JSON.stringify(langCodes, null, 2) + '\n', 'utf8');

  for (const lang of langCodes) {
    const keys = Object.keys(languages).filter((key) => key === lang || key.startsWith(`${lang}_`));
    const lines = [
      `// ${lang} localization pack. Generated from game/i18n/languages.js; edit this file for translations.`,
      'var Languages = Languages || {};',
    ];
    for (const key of keys) {
      lines.push(`Languages[${JSON.stringify(key)}] = ${formatLanguageValue(languages[key])};`);
    }
    writeFileSync(join(sourceDir, `${lang}.js`), lines.join('\n') + '\n', 'utf8');
    console.log(`[i18n split] ${lang}: ${keys.length} key(s)`);
  }
}

function loadManifest() {
  if (!existsSync(manifestFile)) {
    throw new Error(`Missing ${manifestFile}. Run node tools/build-i18n.mjs --split-current first.`);
  }
  const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
  if (!Array.isArray(manifest) || manifest.some((entry) => typeof entry !== 'string')) {
    throw new Error('i18n manifest must be an array of language codes.');
  }
  return manifest;
}

export function renderLanguageBundle() {
  const manifest = loadManifest();
  const chunks = ['var Languages = {};', '(function(){'];
  for (const lang of manifest) {
    const file = join(sourceDir, `${lang}.js`);
    if (!existsSync(file)) {
      throw new Error(`Missing i18n language source: ${file}`);
    }
    const source = readFileSync(file, 'utf8')
      .replace(/^\s*var\s+Languages\s*=\s*Languages\s*\|\|\s*\{\};?\s*$/gm, '')
      .replace(/\r\n?/g, '\n')
      .trim();
    chunks.push(source);
  }
  chunks.push('})();');
  return chunks.join('\n') + '\n';
}

if (process.argv[1] && resolve(process.argv[1]) === scriptFile) {
  if (process.argv.includes('--split-current')) {
    splitCurrentBundle();
  } else {
    writeFileSync(bundleFile, renderLanguageBundle(), 'utf8');
    console.log(`[i18n build] ${bundleFile}`);
  }
}
