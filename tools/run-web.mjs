/**
 * Build và serve bản web tĩnh qua HTTP.
 *
 * Ví dụ:
 *   npm run web
 *   npm run web -- --port 4200
 *   npm run web -- --no-build --port 4179
 *   npm run web -- --quick-test
 */
import { createReadStream, existsSync, readFileSync, statSync } from 'fs';
import { createServer } from 'http';
import { extname, join, resolve, sep } from 'path';
import { spawnSync } from 'child_process';
import { dirname } from 'path';
import { fileURLToPath } from 'url';

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const webRoot = resolve(repoRoot, 'build', 'web');
const quickTestFile = join(repoRoot, 'game', 'mods', 'techtycoon-quickTest', 'main.js');
const quickTestRoute = '/__quicktest/main.js';
const webEntries = [join(webRoot, 'index.html'), join(webRoot, 'defaultBrowser.html')];
const args = parseArgs(process.argv.slice(2));

const host = args.host || process.env.HOST || '127.0.0.1';
const port = Number(args.port || process.env.PORT || (args.quickTest ? 4180 : 4179));

if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  throw new Error(`Port không hợp lệ: ${args.port}`);
}

if (args.quickTest && !['127.0.0.1', 'localhost', '::1'].includes(host)) {
  throw new Error('QuickTest dùng địa chỉ cục bộ như 127.0.0.1.');
}

if (!args.noBuild) {
  const result = spawnSync(process.execPath, [join(repoRoot, 'tools', 'build-web.mjs')], {
    cwd: repoRoot,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    process.exit(result.status || 1);
  }
}

if (!existsSync(join(webRoot, 'index.html'))) {
  throw new Error('Chưa có build/web/index.html. Hãy chạy npm run build:web trước hoặc bỏ --no-build.');
}

const server = createServer((request, response) => {
  try {
    const requestUrl = new URL(request.url || '/', 'http://localhost');
    const serveQuickTest = args.quickTest && requestUrl.pathname === quickTestRoute;
    const filePath = serveQuickTest ? quickTestFile : resolveRequestPath(requestUrl);
    if (!filePath) {
      response.writeHead(403);
      response.end('Forbidden');
      return;
    }

    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      response.writeHead(404);
      response.end('Not found');
      return;
    }

    const serveQuickTestHtml = args.quickTest && webEntries.includes(filePath);
    const headers = {
      'Content-Type': getContentType(filePath),
      'Cache-Control': serveQuickTest || isHtml(filePath) ? 'no-store' : 'public, max-age=3600',
    };
    if (serveQuickTest || serveQuickTestHtml) {
      const content = readFileSync(filePath, 'utf8');
      response.writeHead(200, headers);
      response.end(serveQuickTestHtml
        ? content.replace('</body>', `<script defer src="${quickTestRoute}"></script>\n</body>`)
        : content);
      return;
    }
    response.writeHead(200, headers);
    createReadStream(filePath).pipe(response);
  } catch (error) {
    response.writeHead(500);
    response.end(String(error && error.message ? error.message : error));
  }
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Cổng ${port} đang bận. Thử npm run web -- ${args.quickTest ? '--quick-test ' : ''}--port ${port + 1}`);
    process.exit(1);
  }
  throw error;
});

server.listen(port, host, () => {
  const displayHost = host.includes(':') ? `[${host}]` : host;
  console.log(`[web] running: http://${displayHost}:${port}/`);
  if (args.quickTest) console.log('[web] QuickTest bật cho phiên này.');
  console.log('[web] nhấn Ctrl+C để dừng server.');
});

function parseArgs(argv) {
  const parsed = { noBuild: false, quickTest: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--no-build') {
      parsed.noBuild = true;
    } else if (arg === '--quick-test') {
      parsed.quickTest = true;
    } else if (arg === '--port' || arg === '-p') {
      parsed.port = argv[++i];
    } else if (arg.startsWith('--port=')) {
      parsed.port = arg.slice('--port='.length);
    } else if (arg === '--host') {
      parsed.host = argv[++i];
    } else if (arg.startsWith('--host=')) {
      parsed.host = arg.slice('--host='.length);
    }
  }
  return parsed;
}

function resolveRequestPath(url) {
  const root = resolve(webRoot);
  const rootComparable = root.toLowerCase();
  const pathname = decodeURIComponent(url.pathname);
  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  let filePath = resolve(root, relativePath);

  if (existsSync(filePath) && statSync(filePath).isDirectory()) {
    filePath = resolve(filePath, 'index.html');
  }

  const comparable = filePath.toLowerCase();
  if (comparable !== rootComparable && !comparable.startsWith(rootComparable + sep.toLowerCase())) {
    return null;
  }

  return filePath;
}

function getContentType(filePath) {
  const ext = extname(filePath).toLowerCase();
  return {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.ttf': 'font/ttf',
    '.ogg': 'audio/ogg',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.rtf': 'application/rtf',
  }[ext] || 'application/octet-stream';
}

function isHtml(filePath) {
  return extname(filePath).toLowerCase() === '.html';
}
