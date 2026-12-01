/**
 * Build payload mobile cho Capacitor.
 *
 * Mục tiêu APK hiện tại:
 * - dùng core hiện tại trong WebView Android;
 * - tắt mod đọc thư mục;
 * - copy asset offline cần thiết vào build/mobile-www;
 * - không copy runtime desktop hoặc cache runtime local.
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
const mobileRoot = join(repoRoot, 'build', 'mobile-www');
const mobileRuntimeFiles = [
  ['src/mobile/android-native-input.js', 'js/android-native-input.js'],
];

const excludedTopLevel = new Set([
  'mods',
  'mods_ws',
  'temp',
  'ugc',
]);

const excludedFiles = new Set([
  'nw.exe',
  'TechIndustryTycoon.exe',
  'nw.pak',
  'debug.log',
]);

function runBuild() {
  const result = spawnSync(process.execPath, ['build.mjs', '--no-deploy'], {
    cwd: repoRoot,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    throw new Error('build mobile: build.mjs failed');
  }
}

function shouldSkip(sourcePath, entryName) {
  if (excludedTopLevel.has(entryName)) return true;
  if (excludedFiles.has(entryName)) return true;
  if (/\.dll$/i.test(entryName)) return true;
  if (/\.log$/i.test(entryName)) return true;
  return false;
}

function copyPayload() {
  rmSync(mobileRoot, { recursive: true, force: true });
  mkdirSync(mobileRoot, { recursive: true });

  for (const entry of ['animations', 'audio', 'compressed', 'Content', 'css', 'fonts', 'i18n', 'images', 'js', 'libs', 'Scripts', 'tag-ui']) {
    const source = join(gameRoot, entry);
    if (existsSync(source)) {
      cpSync(source, join(mobileRoot, entry), {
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
      cpSync(source, join(mobileRoot, file));
    }
  }
}

function copyMobileRuntimeFiles() {
  for (const [sourceFile, targetFile] of mobileRuntimeFiles) {
    const source = join(repoRoot, sourceFile);
    if (!existsSync(source)) {
      throw new Error(`build mobile: missing ${sourceFile}`);
    }
    cpSync(source, join(mobileRoot, targetFile));
  }
}

function patchMobileRuntime() {
  const codePath = join(mobileRoot, 'compressed', 'codeNw.js');
  let code = readFileSync(codePath, 'utf8');
  code = code.replace(/IS_STEAM:\s*!0/g, 'IS_STEAM: !1');
  code = code.replace(/SHOW_FPS:\s*!1/g, 'SHOW_FPS: !1');
  writeFileSync(codePath, code, 'utf8');

  const htmlPath = join(mobileRoot, 'defaultBrowser.html');
  let html = readFileSync(htmlPath, 'utf8');
  html = html.replace(
    '<meta name="viewport" content="initial-scale=1.0,minimum-scale=1.0,maximum-scale=1.0,width=device-width,user-scalable=no" />',
    '<meta name="viewport" content="width=1024,initial-scale=0.5,minimum-scale=0.5,maximum-scale=0.5,user-scalable=no,viewport-fit=cover" />'
  );
  html = html.replace(/\s*<script src="\.\/libs\/mkdirp\.js"><\/script>\r?\n?/g, '\n');
  html = html.replace(/\.\/images\/splashScreen\.png/g, './images/splashscreen.png');
  html = html.replace(
    '</head>',
    '    <link rel="stylesheet" href="./css/mobile-apk.css" />\n</head>'
  );
  html = html.replace(
    '</body>',
    '    <script src="./js/android-native-input.js"></script>\n</body>'
  );
  writeFileSync(htmlPath, html, 'utf8');
  writeFileSync(join(mobileRoot, 'index.html'), html, 'utf8');

  const cssPath = join(mobileRoot, 'css', 'mobile-apk.css');
  writeFileSync(
    cssPath,
    [
      'html, body {',
      '  margin: 0;',
      '  padding: 0;',
      '  width: 100%;',
      '  height: 100%;',
      '  overflow: hidden;',
      '  background: #000;',
      '  touch-action: none;',
      '  overscroll-behavior: none;',
      '  user-select: none;',
      '  -webkit-user-select: none;',
      '  -webkit-touch-callout: none;',
      '  -webkit-tap-highlight-color: transparent;',
      '}',
      '',
      '*, *::before, *::after {',
      '  user-select: none !important;',
      '  -webkit-user-select: none !important;',
      '  -webkit-touch-callout: none !important;',
      '  -webkit-tap-highlight-color: transparent !important;',
      '}',
      '',
      'body {',
      '  position: fixed;',
      '  inset: 0;',
      '  user-select: none;',
      '  -webkit-user-select: none;',
      '  -webkit-touch-callout: none;',
      '  -webkit-tap-highlight-color: transparent;',
      '}',
      '',
      'input, textarea, select {',
      '  touch-action: manipulation !important;',
      '  user-select: none !important;',
      '  -webkit-user-select: none !important;',
      '  -webkit-touch-callout: none !important;',
      '  -webkit-tap-highlight-color: transparent !important;',
      '}',
      '',
      '::selection {',
      '  background: transparent;',
      '  color: inherit;',
      '}',
      '',
      '::-moz-selection {',
      '  background: transparent;',
      '  color: inherit;',
      '}',
      '',
      '#windowSettings {',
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
    'js/TechTycoon.js',
    'js/modSupport.js',
    'js/mod-persistence.js',
    'tag-ui/Main.js',
    'tag-ui/css/tag-ui.css',
    'tag-ui/translations/tagmod-translations.json',
    'i18n/languages.js',
    'css/mobile-apk.css',
    'js/android-native-input.js',
    'images/splashscreen.png',
  ];
  for (const file of required) {
    const target = join(mobileRoot, file);
    if (!existsSync(target) || !statSync(target).isFile()) {
      throw new Error(`build mobile: missing ${file}`);
    }
  }

  const html = readFileSync(join(mobileRoot, 'defaultBrowser.html'), 'utf8');
  if (html.includes('libs/mkdirp.js')) {
    throw new Error('build mobile: defaultBrowser.html still references libs/mkdirp.js');
  }
  if (html.includes('./images/splashScreen.png')) {
    throw new Error('build mobile: defaultBrowser.html still references images/splashScreen.png');
  }
  if (html.includes('mobile-input-proxy')) {
    throw new Error('build mobile: mobile input proxy should not be injected');
  }
  if (!html.includes('./js/android-native-input.js')) {
    throw new Error('build mobile: Android native input bridge is not injected');
  }
}

runBuild();
copyPayload();
copyMobileRuntimeFiles();
patchMobileRuntime();
assertPayload();
console.log(`[mobile] payload ready: ${mobileRoot}`);
