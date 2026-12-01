/**
 * Build and launch the in-repo Tech Industry Tycoon payload with NW.js SDK.
 */
import { existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { spawnSync, spawn } from 'child_process';
import {
  coreRoot,
  getExecutableName,
  getSdkExecutable,
  loadNwManifest,
} from './nw-dev-runtime.mjs';

const gameRoot = join(coreRoot, 'game');
const manifest = loadNwManifest();
const rawArgs = process.argv.slice(2);
const args = new Set(rawArgs);
const devtoolsEnabled = !args.has('--no-devtools');
const shouldOpenDevtools = devtoolsEnabled && !args.has('--no-open-devtools');
const debugPort = getArgValue('--debug-port', '9222');
const chromiumDebugArgs = devtoolsEnabled
  ? [
      `--remote-debugging-port=${debugPort}`,
      '--remote-allow-origins=*',
      ...(shouldOpenDevtools ? ['--auto-open-devtools-for-tabs'] : []),
    ]
  : [];
const nwArgs = [...chromiumDebugArgs, `--nwapp=${gameRoot}`];

function getArgValue(name, fallback) {
  const inlinePrefix = `${name}=`;
  const inline = rawArgs.find((arg) => arg.startsWith(inlinePrefix));
  if (inline) {
    return inline.slice(inlinePrefix.length);
  }

  const index = rawArgs.indexOf(name);
  if (index !== -1 && rawArgs[index + 1] && !rawArgs[index + 1].startsWith('--')) {
    return rawArgs[index + 1];
  }

  return fallback;
}

async function resolveNwLaunchCommand() {
  if (args.has('--use-local-runtime')) {
    const localExe = join(gameRoot, getExecutableName(manifest));
    if (!existsSync(localExe)) {
      throw new Error(`Không tìm thấy ${localExe}. Chạy npm run setup:dev-runtime trước.`);
    }
    console.log('[dev:game] --use-local-runtime: dùng game/nw.exe (có thể không có DevTools nếu là bản cũ).');
    return { command: localExe, args: nwArgs, cwd: gameRoot, label: `${localExe} (game)` };
  }

  const sdkExe = await getSdkExecutable(manifest);
  const localExe = join(gameRoot, getExecutableName(manifest));
  if (existsSync(localExe)) {
    console.log(`[dev:game] bỏ qua game/nw.exe; bản dev dùng NW.js SDK ${manifest.nwVersion} có DevTools.`);
  }
  return { command: sdkExe, args: nwArgs, cwd: gameRoot, label: `${sdkExe} (sdk)` };
}

async function ensureRuntimeReady() {
  if (args.has('--setup-runtime')) {
    runNodeScript('setup-dev-runtime.mjs');
  }
  return resolveNwLaunchCommand();
}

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

function getDebugRootUrl() {
  return `http://127.0.0.1:${debugPort}`;
}

function spawnGame(launch, stdio) {
  return spawn(launch.command, launch.args, {
    cwd: launch.cwd,
    detached: stdio === 'ignore',
    stdio,
    windowsHide: false,
    env: { ...process.env, NWJS_BUILD_TYPE: 'sdk' },
  });
}

if (!existsSync(gameRoot)) {
  throw new Error(`Missing game payload: ${gameRoot}`);
}

const launch = await ensureRuntimeReady();

if (!args.has('--no-build')) {
  runBuild();
}

for (const dirName of ['temp']) {
  mkdirSync(join(gameRoot, dirName), { recursive: true });
}

console.log(`[dev:game] launch ${launch.label}`);
console.log(`[dev:game] cwd ${gameRoot}`);
if (devtoolsEnabled) {
  console.log(`[dev:game] remote debugging ${getDebugRootUrl()}`);
  if (shouldOpenDevtools) {
    console.log('[dev:game] DevTools gắn trong cửa sổ game (--auto-open-devtools-for-tabs). F12 nếu cần mở lại.');
  }
}

if (args.has('--wait')) {
  const child = spawnGame(launch, 'inherit');
  const exitCode = await new Promise((resolveExit, rejectExit) => {
    child.on('error', rejectExit);
    child.on('exit', (code) => resolveExit(code ?? 0));
  });
  process.exit(exitCode);
}

const child = spawnGame(launch, 'ignore');
child.unref();
