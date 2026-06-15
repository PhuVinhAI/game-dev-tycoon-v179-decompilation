/**
 * Chạy executable Game Dev Tycoon ở thư mục cha sau khi deploy mod.
 */
import { existsSync } from 'fs';
import { spawn } from 'child_process';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const gameRoot = resolve(repoRoot, '..');
const exe = resolve(gameRoot, 'GameDevTycoon.exe');
const fallback = resolve(gameRoot, 'nw.exe');
const target = existsSync(exe) ? exe : fallback;

if (!existsSync(target)) {
  console.error(`[mods:run] could not find GameDevTycoon.exe or nw.exe in ${gameRoot}`);
  process.exit(1);
}

const child = spawn(target, {
  cwd: gameRoot,
  detached: true,
  stdio: 'ignore',
  windowsHide: false,
});

child.unref();
console.log(`[mods:run] launched ${target}`);
