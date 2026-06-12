/**
 * Export the in-repo dev game payload to the installed Game Dev Tycoon folder.
 *
 * This intentionally copies web assets, scripts, mods and native Steam extension files only.
 * Runtime binaries such as nw.exe/GameDevTycoon.exe/DLLs stay owned by the installed game.
 */
import { cpSync, existsSync, mkdirSync, rmSync, statSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const coreRoot = resolve(__dirname, '..');
const sourceRoot = join(coreRoot, 'game');
const defaultTargetRoot = resolve(coreRoot, '..');

const args = process.argv.slice(2);
const targetArgIndex = args.indexOf('--target');
const targetRoot = targetArgIndex >= 0 && args[targetArgIndex + 1]
  ? resolve(args[targetArgIndex + 1])
  : defaultTargetRoot;

const payloadDirs = [
  'animations',
  'audio',
  'compressed',
  'Content',
  'css',
  'fonts',
  'i18n',
  'images',
  'js',
  'libs',
  'licenses',
  'Scripts',
];

const payloadFiles = [
  'changelog.txt',
  'defaultBrowser.html',
  'package.json',
  'package.png',
  'readme.txt',
  '_EULA.rtf',
];

const overlayDirs = [
  'mods/gdt-modAPI',
  'steamIntegration/steam_settings',
];

const optionalOverlayDirs = [
  'mods/gdt-quickTest',
];

const overlayFiles = [
  'mods/_Modding Agreement.rtf',
  'steamIntegration/greenworks-win.node',
  'steamIntegration/steam_api.dll',
];

if (!existsSync(sourceRoot)) {
  throw new Error(`Missing dev game payload: ${sourceRoot}`);
}

mkdirSync(targetRoot, { recursive: true });

for (const dir of payloadDirs) {
  copyPath(join(sourceRoot, dir), join(targetRoot, dir));
}

for (const file of payloadFiles) {
  copyPath(join(sourceRoot, file), join(targetRoot, file));
}

for (const dir of overlayDirs) {
  copyPath(join(sourceRoot, dir), join(targetRoot, dir));
}

for (const dir of optionalOverlayDirs) {
  copyPathIfExists(join(sourceRoot, dir), join(targetRoot, dir));
}

for (const file of overlayFiles) {
  copyPath(join(sourceRoot, file), join(targetRoot, file));
}

function copyPathIfExists(source, target) {
  if (!existsSync(source)) {
    console.log(`[export-game] skip missing optional payload: ${source}`);
    return;
  }
  copyPath(source, target);
}

console.log(`[export-game] ${sourceRoot} -> ${targetRoot}`);

function copyPath(source, target) {
  if (!existsSync(source)) {
    throw new Error(`Missing export source: ${source}`);
  }

  const stat = statSync(source);
  if (stat.isDirectory()) {
    if (existsSync(target)) {
      rmSync(target, { recursive: true, force: true });
    }
    cpSync(source, target, { recursive: true });
    return;
  }

  mkdirSync(dirname(target), { recursive: true });
  cpSync(source, target);
}
