/**
 * Copy the installed NW.js runtime next to the in-repo game payload.
 *
 * The legacy game resolves several folders from path.dirname(process.execPath).
 * For dev runs we therefore keep nw.exe beside game/package.json so mods/temp/ugc
 * resolve to gdt-core/game instead of the installed game folder.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'fs';
import { basename, dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const coreRoot = resolve(__dirname, '..');
const gameRoot = join(coreRoot, 'game');
const defaultRuntimeRoot = resolve(coreRoot, '..');
const runtimeRoot = resolve(process.env.GDT_RUNTIME_ROOT || defaultRuntimeRoot);

const requiredRuntimeFiles = [
  'nw.exe',
  'nw.pak',
  'ffmpegsumo.dll',
  'icudt.dll',
  'libEGL.dll',
  'libGLESv2.dll',
];

const optionalRuntimeFiles = [
  'GameDevTycoon.exe',
];

function copyRuntimeFile(fileName, required = true) {
  const source = join(runtimeRoot, fileName);
  const target = join(gameRoot, fileName);
  if (!existsSync(source)) {
    if (required) {
      throw new Error(`Missing runtime file: ${source}`);
    }
    console.log(`[setup-dev-runtime] skip optional missing: ${source}`);
    return;
  }
  copyFileSync(source, target);
  console.log(`[setup-dev-runtime] ${source} -> ${target}`);
}

if (!existsSync(gameRoot)) {
  throw new Error(`Missing game payload: ${gameRoot}`);
}

for (const fileName of requiredRuntimeFiles) {
  copyRuntimeFile(fileName);
}

for (const fileName of optionalRuntimeFiles) {
  copyRuntimeFile(fileName, false);
}

const runtimeLocales = join(runtimeRoot, 'locales');
const devLocales = join(gameRoot, 'locales');
if (existsSync(runtimeLocales)) {
  mkdirSync(devLocales, { recursive: true });
  for (const fileName of readdirSync(runtimeLocales)) {
    copyFileSync(join(runtimeLocales, fileName), join(devLocales, fileName));
  }
  console.log(`[setup-dev-runtime] ${runtimeLocales} -> ${devLocales}`);
}

for (const dirName of ['mods_ws', 'temp', 'ugc']) {
  const dir = join(gameRoot, dirName);
  mkdirSync(dir, { recursive: true });
  console.log(`[setup-dev-runtime] ensured ${basename(dir)}/`);
}

