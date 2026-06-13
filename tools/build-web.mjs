/**
 * Build payload web tĩnh, không Steam/Greenworks/mod đọc thư mục.
 *
 * Output dùng để chạy qua HTTP static server:
 *   build/web/index.html
 */
import { spawnSync } from 'child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'fs';
import { basename, dirname, join } from 'path';
import { fileURLToPath } from 'url';

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const gameRoot = join(repoRoot, 'game');
const webRoot = join(repoRoot, 'build', 'web');

const excludedTopLevel = new Set([
  'steamIntegration',
  'mods',
  'mods_ws',
  'temp',
  'ugc',
]);

const excludedFiles = new Set([
  'nw.exe',
  'GameDevTycoon.exe',
  'nw.pak',
  'debug.log',
]);

function runBuild() {
  const result = spawnSync(process.execPath, ['build.mjs', '--no-deploy'], {
    cwd: repoRoot,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    throw new Error('build web: build.mjs failed');
  }
}

function shouldSkip(sourcePath, entryName) {
  if (excludedTopLevel.has(entryName)) return true;
  if (excludedFiles.has(entryName)) return true;
  if (/\.dll$/i.test(entryName)) return true;
  if (/\.node$/i.test(entryName)) return true;
  if (/\.log$/i.test(entryName)) return true;
  return false;
}

function copyPayload() {
  rmSync(webRoot, { recursive: true, force: true });
  mkdirSync(webRoot, { recursive: true });

  for (const entry of [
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
    'Scripts',
  ]) {
    const source = join(gameRoot, entry);
    if (existsSync(source)) {
      cpSync(source, join(webRoot, entry), {
        recursive: true,
        filter: (sourcePath) => {
          const name = basename(sourcePath);
          return !shouldSkip(sourcePath, name);
        },
      });
    }
  }

  for (const file of ['defaultBrowser.html', 'package.png', 'readme.txt']) {
    const source = join(gameRoot, file);
    if (existsSync(source)) {
      cpSync(source, join(webRoot, file));
    }
  }
}

function patchWebRuntime() {
  const codePath = join(webRoot, 'compressed', 'codeNw.js');
  let code = readFileSync(codePath, 'utf8');
  code = code.replace(/IS_STEAM:\s*!0/g, 'IS_STEAM: !1');
  code = code.replace(/SHOW_FPS:\s*!1/g, 'SHOW_FPS: !1');
  code = code.replace(
    /preload\.onComplete\s*=\s*\n\s*this\.playJingle;/,
    'preload.onComplete = function() { if (PlatformShim.hasNode && PlatformShim.hasNode()) Sound.playJingle(); };'
  );
  writeFileSync(codePath, code, 'utf8');

  const htmlPath = join(webRoot, 'defaultBrowser.html');
  let html = readFileSync(htmlPath, 'utf8');
  html = html.replace(
    '<meta name="viewport" content="initial-scale=1.0,minimum-scale=1.0,maximum-scale=1.0,width=device-width,user-scalable=no" />',
    '<meta name="viewport" content="width=1024,initial-scale=1.0,minimum-scale=0.5,maximum-scale=2.0,user-scalable=yes" />'
  );
  html = html.replace(/\s*<script src="\.\/libs\/mkdirp\.js"><\/script>\r?\n?/g, '\n');
  html = html.replace(/\.\/images\/splashScreen\.png/g, './images/splashscreen.png');
  html = html.replace(
    '    <script src="./i18n/languages.js"></script>',
    [
      '    <script>',
      '        try {',
      '            if (window.localStorage && !window.localStorage.getItem("language")) {',
      '                window.localStorage.setItem("language", "vi");',
      '            }',
      '        } catch (error) {}',
      '    </script>',
      '    <script src="./i18n/languages.js"></script>',
    ].join('\n')
  );
  html = html.replace(
    '</head>',
    '    <link rel="stylesheet" href="./css/web-static.css" />\n</head>'
  );
  html = html.replace(
    /onclick="Greenworks\.skipSync\(\);"/g,
    'onclick="if (window.Greenworks) Greenworks.skipSync();"'
  );
  writeFileSync(htmlPath, html, 'utf8');
  writeFileSync(join(webRoot, 'index.html'), html, 'utf8');

  writeFileSync(
    join(webRoot, 'css', 'web-static.css'),
    [
      'html, body {',
      '  margin: 0;',
      '  padding: 0;',
      '  width: 100%;',
      '  height: 100%;',
      '  overflow: hidden;',
      '  background: #000;',
      '}',
      '',
      'body {',
      '  position: fixed;',
      '  inset: 0;',
      '}',
      '',
      '#windowSettings,',
      '#greenworksLoading,',
      '#modsPanelActions,',
      '#mainMenu .modsButton,',
      '#mainMenu .exitButton {',
      '  display: none !important;',
      '}',
      '',
      '#gameContainerWrapper {',
      '  position: fixed !important;',
      '  inset: 0;',
      '  overflow: hidden;',
      '}',
      '',
    ].join('\n'),
    'utf8'
  );
}

function assertPayload() {
  const required = [
    'defaultBrowser.html',
    'index.html',
    'compressed/codeNw.js',
    'js/GDT.js',
    'js/modSupport.js',
    'i18n/languages.js',
    'css/web-static.css',
    'images/splashscreen.png',
  ];

  for (const file of required) {
    const target = join(webRoot, file);
    if (!existsSync(target) || !statSync(target).isFile()) {
      throw new Error(`build web: missing ${file}`);
    }
  }

  const html = readFileSync(join(webRoot, 'index.html'), 'utf8');
  if (html.includes('libs/mkdirp.js')) {
    throw new Error('build web: index.html still references libs/mkdirp.js');
  }
  if (html.includes('./images/splashScreen.png')) {
    throw new Error('build web: index.html still references images/splashScreen.png');
  }
  if (!html.includes('window.localStorage.setItem("language", "vi")')) {
    throw new Error('build web: index.html does not default to Vietnamese');
  }
}

runBuild();
copyPayload();
patchWebRuntime();
assertPayload();
console.log(`[web] payload ready: ${webRoot}`);
