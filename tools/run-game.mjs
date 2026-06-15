/**
 * Chạy executable Game Dev Tycoon ở thư mục cha sau khi deploy mod.
 *
 * DevTools mode:
 *   node tools/run-game.mjs --devtools
 *   node tools/run-game.mjs --devtools --port=9223
 *
 * Chế độ DevTools chỉ mở Chrome/NW DevTools qua remote debugging port. Không
 * mirror console.log ra terminal hay file.
 */
import { existsSync } from 'fs';
import { get } from 'http';
import { spawn } from 'child_process';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const gameRoot = resolve(repoRoot, '..');
const exe = resolve(gameRoot, 'GameDevTycoon.exe');
const fallback = resolve(gameRoot, 'nw.exe');
const requestedArgs = process.argv.slice(2);
const devtools = requestedArgs.includes('--devtools');
const help = requestedArgs.includes('--help') || requestedArgs.includes('-h');
const portArg = requestedArgs.find((arg) => arg.startsWith('--port='));
const remoteDebuggingPort = portArg ? portArg.slice('--port='.length) : '9222';
const target = devtools && existsSync(fallback) ? fallback : existsSync(exe) ? exe : fallback;

if (help) {
  console.log(`Usage:
  node tools/run-game.mjs
  node tools/run-game.mjs --devtools
  node tools/run-game.mjs --devtools --port=9223

DevTools URL:
  http://127.0.0.1:<port>
`);
  process.exit(0);
}

if (!existsSync(target)) {
  console.error(`[mods:run] could not find GameDevTycoon.exe or nw.exe in ${gameRoot}`);
  process.exit(1);
}

const args = [];

if (devtools) {
  args.push(`--remote-debugging-port=${remoteDebuggingPort}`);
  args.push(gameRoot);
}

function openUrl(url) {
  spawn('cmd', ['/c', 'start', '', url], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  }).unref();
}

function readRemoteTargets(port, done) {
  const req = get(`http://127.0.0.1:${port}/json`, (res) => {
    let body = '';
    res.setEncoding('utf8');
    res.on('data', (chunk) => {
      body += chunk;
    });
    res.on('end', () => {
      try {
        done(null, JSON.parse(body));
      } catch (error) {
        done(error);
      }
    });
  });

  req.on('error', done);
  req.setTimeout(500, () => {
    req.destroy(new Error('DevTools endpoint timeout'));
  });
}

function openDevToolsWhenReady(port, attempt = 0) {
  readRemoteTargets(port, (error, targets) => {
    const targetPage = Array.isArray(targets)
      ? targets.find((targetInfo) => targetInfo.type === 'page') || targets[0]
      : null;

    if (!error && targetPage) {
      const frontendUrl = targetPage.devtoolsFrontendUrl
        ? `http://127.0.0.1:${port}${targetPage.devtoolsFrontendUrl}`
        : `http://127.0.0.1:${port}`;
      openUrl(frontendUrl);
      console.log(`[mods:devtools] opened ${frontendUrl}`);
      return;
    }

    if (attempt < 30) {
      setTimeout(() => openDevToolsWhenReady(port, attempt + 1), 500);
      return;
    }

    const fallbackUrl = `http://127.0.0.1:${port}`;
    openUrl(fallbackUrl);
    console.log(`[mods:devtools] opened ${fallbackUrl}`);
  });
}

const child = spawn(target, args, {
  cwd: gameRoot,
  detached: true,
  stdio: 'ignore',
  windowsHide: false,
});

child.unref();

console.log(`[mods:run] launched ${target}${args.length ? ` ${args.join(' ')}` : ''}`);

if (devtools) {
  console.log(`[mods:devtools] waiting for http://127.0.0.1:${remoteDebuggingPort}`);
  openDevToolsWhenReady(remoteDebuggingPort);
}
