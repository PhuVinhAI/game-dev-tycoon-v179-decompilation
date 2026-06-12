/**
 * Build and launch the in-repo Game Dev Tycoon payload with the local NW.js runtime.
 */
import { existsSync, mkdirSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { spawnSync, spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const coreRoot = resolve(__dirname, '..');
const gameRoot = join(coreRoot, 'game');
const nwExe = join(gameRoot, 'nw.exe');
const args = new Set(process.argv.slice(2));

function runNodeScript(scriptName, scriptArgs = []) {
  const result = spawnSync(process.execPath, [join(coreRoot, 'tools', scriptName), ...scriptArgs], {
    cwd: coreRoot,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    throw new Error(`${scriptName} failed with exit code ${result.status}`);
  }
}

function runBuild() {
  const buildArgs = ['build.mjs'];
  if (args.has('--prod')) {
    buildArgs.push('--prod');
  }
  const result = spawnSync(process.execPath, buildArgs, {
    cwd: coreRoot,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    throw new Error(`build failed with exit code ${result.status}`);
  }
}

if (!existsSync(gameRoot)) {
  throw new Error(`Missing game payload: ${gameRoot}`);
}

if (args.has('--setup-runtime') || !existsSync(nwExe)) {
  runNodeScript('setup-dev-runtime.mjs');
}

if (!args.has('--no-build')) {
  runBuild();
}

for (const dirName of ['mods_ws', 'temp', 'ugc']) {
  mkdirSync(join(gameRoot, dirName), { recursive: true });
}

console.log(`[dev:game] launch ${nwExe}`);
console.log(`[dev:game] cwd ${gameRoot}`);

if (args.has('--wait')) {
  const result = spawnSync(nwExe, ['.'], {
    cwd: gameRoot,
    stdio: 'inherit',
  });
  process.exit(result.status ?? 0);
}

const child = spawn(nwExe, ['.'], {
  cwd: gameRoot,
  detached: true,
  stdio: 'ignore',
  windowsHide: false,
});
child.unref();
