/**
 * Build and launch the in-repo Game Dev Tycoon payload with NW.js.
 */
import { existsSync, mkdirSync, readFileSync } from 'fs';
import http from 'http';
import { dirname, join, resolve } from 'path';
import { spawnSync, spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const coreRoot = resolve(__dirname, '..');
const gameRoot = join(coreRoot, 'game');
const manifest = JSON.parse(readFileSync(join(coreRoot, 'build/nw-runtime.manifest.json'), 'utf8'));
const rawArgs = process.argv.slice(2);
const args = new Set(rawArgs);
const devtoolsEnabled = !args.has('--no-devtools');
const shouldOpenDevtools = devtoolsEnabled && !args.has('--no-open-devtools');
const debugPort = getArgValue('--debug-port', '9222');
const nwArgs = devtoolsEnabled ? [`--remote-debugging-port=${debugPort}`, '.'] : ['.'];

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

function getNwCliPath() {
  return join(coreRoot, 'node_modules', '.bin', process.platform === 'win32' ? 'nw.cmd' : 'nw');
}

function getCopiedNwExePath() {
  const executableName = manifest.executables[process.platform] || manifest.executables.linux;
  return join(gameRoot, pathBasename(executableName));
}

function pathBasename(filePath) {
  return filePath.replace(/\\/g, '/').split('/').pop();
}

function resolveNwLaunchCommand() {
  const copiedExe = getCopiedNwExePath();
  if (existsSync(copiedExe)) {
    return { command: copiedExe, args: nwArgs, cwd: gameRoot, label: copiedExe };
  }

  const nwCli = getNwCliPath();
  if (existsSync(nwCli)) {
    return { command: nwCli, args: [...nwArgs], cwd: gameRoot, label: nwCli };
  }

  return null;
}

function ensureRuntimeReady() {
  if (args.has('--setup-runtime')) {
    runNodeScript('setup-dev-runtime.mjs');
  }

  let launch = resolveNwLaunchCommand();
  if (launch) return launch;

  runNodeScript('setup-dev-runtime.mjs');
  launch = resolveNwLaunchCommand();
  if (!launch) {
    throw new Error('Không tìm thấy NW.js runtime. Chạy npm install và thử lại.');
  }
  return launch;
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

function sleep(ms) {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

function getDebugRootUrl() {
  return `http://127.0.0.1:${debugPort}`;
}

function getJson(pathName) {
  return new Promise((resolveJson, rejectJson) => {
    const request = http.get(
      {
        hostname: '127.0.0.1',
        port: debugPort,
        path: pathName,
        timeout: 1000,
      },
      (response) => {
        let body = '';
        response.setEncoding('utf8');
        response.on('data', (chunk) => {
          body += chunk;
        });
        response.on('end', () => {
          if (response.statusCode < 200 || response.statusCode >= 300) {
            rejectJson(new Error(`HTTP ${response.statusCode}`));
            return;
          }

          try {
            resolveJson(JSON.parse(body));
          } catch (error) {
            rejectJson(error);
          }
        });
      }
    );

    request.on('timeout', () => request.destroy(new Error('timeout')));
    request.on('error', rejectJson);
  });
}

async function getDebugTargets() {
  try {
    return await getJson('/json/list');
  } catch (error) {
    return getJson('/json');
  }
}

function toDevtoolsUrl(target) {
  if (!target || !target.devtoolsFrontendUrl) {
    return null;
  }

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(target.devtoolsFrontendUrl)) {
    return target.devtoolsFrontendUrl;
  }

  return `${getDebugRootUrl()}${target.devtoolsFrontendUrl}`;
}

async function waitForDevtoolsUrl() {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    try {
      const targets = await getDebugTargets();
      const target = Array.isArray(targets)
        ? targets.find((item) => item.type === 'page' && item.url && item.url.includes('defaultBrowser.html')) ||
          targets.find((item) => item.type === 'page') ||
          targets[0]
        : null;
      const devtoolsUrl = toDevtoolsUrl(target);
      if (devtoolsUrl) {
        return devtoolsUrl;
      }
    } catch (error) {}

    await sleep(400);
  }

  return getDebugRootUrl();
}

function openUrl(url) {
  let command;
  let commandArgs;

  if (process.platform === 'win32') {
    command = 'rundll32.exe';
    commandArgs = ['url.dll,FileProtocolHandler', url];
  } else if (process.platform === 'darwin') {
    command = 'open';
    commandArgs = [url];
  } else {
    command = 'xdg-open';
    commandArgs = [url];
  }

  const opener = spawn(command, commandArgs, {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  opener.unref();
}

async function openDevtoolsPage() {
  const url = await waitForDevtoolsUrl();
  console.log(`[dev:game] DevTools ${url}`);
  openUrl(url);
}

function spawnGame(launch, stdio) {
  return spawn(launch.command, launch.args, {
    cwd: launch.cwd,
    detached: stdio === 'ignore',
    stdio,
    windowsHide: false,
  });
}

if (!existsSync(gameRoot)) {
  throw new Error(`Missing game payload: ${gameRoot}`);
}

const launch = ensureRuntimeReady();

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
}

if (args.has('--wait')) {
  const child = spawnGame(launch, 'inherit');
  if (shouldOpenDevtools) {
    openDevtoolsPage().catch((error) => {
      console.log(`[dev:game] không tự mở được DevTools: ${error.message}`);
    });
  }
  const exitCode = await new Promise((resolveExit, rejectExit) => {
    child.on('error', rejectExit);
    child.on('exit', (code) => resolveExit(code ?? 0));
  });
  process.exit(exitCode);
}

const child = spawnGame(launch, 'ignore');
child.unref();

if (shouldOpenDevtools) {
  await openDevtoolsPage().catch((error) => {
    console.log(`[dev:game] không tự mở được DevTools: ${error.message}`);
    console.log(`[dev:game] mở thủ công: ${getDebugRootUrl()}`);
  });
}
