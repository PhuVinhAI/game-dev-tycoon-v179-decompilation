/**
 * Audit gói dịch tiếng Việt của mod so với core readable.
 *
 * Nguồn quét:
 * - toàn bộ JS trong src, bỏ src/_monolith vì đây là bản gộp dễ sinh trùng và rác.
 * - game-reference/root/defaultBrowser.html vì HTML gốc chứa token ll:{}.
 *
 * Mặc định chỉ report. Thêm --fix để append entry thiếu vào mods-src/gdt-vietnamese/vi.js.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'fs';
import { dirname, join, relative, resolve } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const srcRoot = resolve(repoRoot, 'src');
const htmlFile = resolve(repoRoot, 'game-reference', 'root', 'defaultBrowser.html');
const viFile = resolve(repoRoot, 'mods-src', 'gdt-vietnamese', 'vi.js');
const shouldFix = process.argv.includes('--fix');
const jsonOutput = process.argv.includes('--json');

const HARD_CODED_COMMENT = 'hardcoded-ui';
const AUTO_COMMENT = 'auto-added';

const translationHints = new Map([
  ['Available Features°°hardcoded-ui', 'Tính năng khả dụng'],
  ['Unexpected error. You might have to restart the game.°°', 'Lỗi không mong muốn. Có thể bạn cần khởi động lại game.'],
  ['Unexpected error°°', 'Lỗi không mong muốn'],
  ['The following workshop mods could not be found, extracted or loaded:°°', 'Không tìm thấy, giải nén hoặc nạp được các mod Workshop sau:'],
  ['Greenworks requirements missing!°°', 'Thiếu yêu cầu Greenworks!'],
  ['Mod Website°°', 'Trang web của mod'],
  ['No Website°°', 'Không có trang web'],
  ['<span>I agree to the {0}</span>°°where parameter is save sharing policy', '<span>Tôi đồng ý với {0}</span>'],
  ['Import and load game°°', 'Nhập và tải game'],
  ['Idle°°', 'Rảnh'],
  ['Version: {0}°°', 'Phiên bản: {0}'],
  ['Mods: °°', 'Mod: '],
  ['Version: °°', 'Phiên bản: '],
  ['Game Dev Tycoon is best enjoyed in full screen :) - But it will also run with a minimum resolution of 1024x768.°°', 'Game Dev Tycoon chơi tốt nhất ở chế độ toàn màn hình :) - Nhưng game vẫn chạy với độ phân giải tối thiểu 1024x768.'],
  ['Missing Mod(s)°°', 'Thiếu mod'],
  ['Author°°', 'Tác giả'],
  ['Share code°°', 'Mã chia sẻ'],
  ['Hooray! The servers have bestowed this shiny new share code upon you.°°', 'Hoan hô! Máy chủ đã ban cho bạn mã chia sẻ mới toanh này.'],
  ['New From Greenheart Games°°', 'Tin mới từ Greenheart Games'],
  ['Do you want to hide this banner permanently?°°', 'Bạn có muốn ẩn banner này vĩnh viễn không?'],
  ['Please wait. Synchronizing Steam Workshop subscriptions.°°', 'Vui lòng chờ. Đang đồng bộ đăng ký Steam Workshop.'],
  ['Skip°°', 'Bỏ qua'],
  ['version not valid: 1.7.8°°hardcoded-ui', 'Phiên bản không hợp lệ: 1.7.8'],
  ['Close this update notification°°hardcoded-ui', 'Đóng thông báo cập nhật này'],
  ['Click here to head to the Greenheart Games Forums (http://forum.greenheartgames.com/)°°hardcoded-ui', 'Bấm vào đây để mở diễn đàn Greenheart Games (http://forum.greenheartgames.com/)'],
  ['by Greenheart Games°°hardcoded-ui', 'bởi Greenheart Games'],
  ['                                By submitting this item, you agree to our °°hardcoded-ui', '                                Khi gửi mục này, bạn đồng ý với '],
  ['Modding Agreement°°hardcoded-ui', 'Thỏa thuận modding'],
  [' and to the °°hardcoded-ui', ' và '],
  ['workshop terms of service°°hardcoded-ui', 'điều khoản dịch vụ Workshop'],
  ['                        By submitting this item, you agree to our °°hardcoded-ui', '                        Khi gửi mục này, bạn đồng ý với '],
  ['                        Close\r°°hardcoded-ui', '                        Đóng\r'],
  ['Upgrade Notes°°hardcoded-ui', 'Ghi chú nâng cấp'],
  ['It seems that you have played the preview version of Game Dev Tycoon before.°°hardcoded-ui', 'Có vẻ bạn đã từng chơi bản xem trước của Game Dev Tycoon.'],
  ['We are in the process of completing the final game but before we can submit the full game to the Windows Store we had to rename our preview release to °°hardcoded-ui', 'Chúng tôi đang hoàn thiện bản game đầy đủ, nhưng trước khi có thể gửi bản đầy đủ lên Windows Store, chúng tôi phải đổi tên bản xem trước thành '],
  ['Game Dev Tycoon Lite°°hardcoded-ui', 'Game Dev Tycoon Lite'],
  [' to prevent a naming conflict.°°hardcoded-ui', ' để tránh trùng tên.'],
  ['In this new lite version you can experience the first three years of the full game. The game has changed a lot since our first preview and while most changes happened in the later stages of the game some of them are also visible in the first few years. °°hardcoded-ui', 'Trong bản lite mới này, bạn có thể trải nghiệm ba năm đầu của bản game đầy đủ. Game đã thay đổi rất nhiều kể từ bản xem trước đầu tiên; tuy phần lớn thay đổi nằm ở giai đoạn sau, một số thay đổi vẫn xuất hiện trong vài năm đầu. '],
  ['We hope you like the changes and are looking forward to bringing you the full game soon.°°hardcoded-ui', 'Hy vọng bạn thích những thay đổi này, và chúng tôi rất mong sớm mang bản game đầy đủ đến với bạn.'],
  ['For more information please visit our website°°hardcoded-ui', 'Để biết thêm thông tin, vui lòng truy cập website của chúng tôi'],
  ['Full Game available!°°hardcoded-ui', 'Bản game đầy đủ đã có!'],
  ['Good news, the full game of Game Dev Tycoon is now available!°°hardcoded-ui', 'Tin vui, bản đầy đủ của Game Dev Tycoon hiện đã có!'],
  ['                        Find out more\r°°hardcoded-ui', '                        Tìm hiểu thêm\r'],
  ['A true achievement.°°hardcoded-ui', 'Một thành tựu thật sự.'],
  ['Enabled Mods:°°hardcoded-ui', 'Mod đang bật:'],
  ['Game Version:°°hardcoded-ui', 'Phiên bản game:'],
  ['Platform:°°hardcoded-ui', 'Nền tảng:'],
  ['Distribution:°°hardcoded-ui', 'Kênh phát hành:'],
  ['Note:°°hardcoded-ui', 'Ghi chú:'],
  ['Error Alert°°hardcoded-ui', 'Cảnh báo lỗi'],
  ['Success Alert°°hardcoded-ui', 'Thông báo thành công'],
  ['Hint Alert°°hardcoded-ui', 'Gợi ý'],
  ['Warning Alert°°hardcoded-ui', 'Cảnh báo'],
  ['Information Alert°°hardcoded-ui', 'Thông tin'],
  ['Tutorial Alert°°hardcoded-ui', 'Hướng dẫn'],
]);

function walkFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const fullPath = join(dir, name);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      if (name === '_monolith') continue;
      walkFiles(fullPath, out);
    } else if (name.endsWith('.js')) {
      out.push(fullPath);
    }
  }
  return out;
}

function normalizeText(value) {
  return value
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeJsString(raw) {
  try {
    return Function(`"use strict"; return (${raw});`)();
  } catch {
    return null;
  }
}

function isHumanText(value) {
  const text = normalizeText(value);
  if (!text) return false;
  if (text.length < 2) return false;
  if (/^https?:\/\//i.test(text)) return false;
  if (/^\.{0,2}\//.test(text)) return false;
  if (/^[#.][A-Za-z0-9_-]+$/.test(text)) return false;
  if (/^[A-Za-z0-9_-]+$/.test(text) && !/[A-Z][a-z]|[a-z][A-Z]/.test(text)) return false;
  if (!/[A-Za-zÀ-ỹ]/.test(text)) return false;
  return true;
}

function keyOf(value, comment = '') {
  return `${value}°°${comment || ''}`;
}

function addUnique(map, value, comment, source, kind) {
  if (typeof value !== 'string') return;
  const runtimeValue = value.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
  const displayValue = normalizeText(runtimeValue);
  if (!isHumanText(displayValue)) return;
  const key = keyOf(runtimeValue, comment);
  if (!map.has(key)) {
    map.set(key, { value: runtimeValue, displayValue, comment, source, kind });
  }
}

function scanLocalizeCalls(source, sourceName, out) {
  const re = /((?:'[^'\\]*(?:\\.[^'\\]*)*')|(?:"[^"\\]*(?:\\.[^"\\]*)*"))\s*\.localize\s*\(\s*((?:'[^'\\]*(?:\\.[^'\\]*)*')|(?:"[^"\\]*(?:\\.[^"\\]*)*"))?/g;
  let match;
  while ((match = re.exec(source))) {
    const value = decodeJsString(match[1]);
    const comment = match[2] ? decodeJsString(match[2]) : '';
    if (typeof value === 'string') {
      addUnique(out, value, typeof comment === 'string' ? comment : '', sourceName, 'localize');
    }
  }
}

function scanHtmlTokens(source, sourceName, out) {
  const re = /ll:\{([^}]*)\}(?:,lc:\{([^}]*)\})?/g;
  let match;
  while ((match = re.exec(source))) {
    addUnique(out, match[1], match[2] || '', sourceName, 'll');
  }
}

function scanHardcodedHtml(source, sourceName, out) {
  const withoutComments = source.replace(/<!--[\s\S]*?-->/g, '');

  const attrRe = /\s(?:title|placeholder|alt|value)=["']([^"']+)["']/g;
  let match;
  while ((match = attrRe.exec(withoutComments))) {
    if (match[1].includes('ll:{')) continue;
    addUnique(out, match[1], HARD_CODED_COMMENT, sourceName, 'hardcoded-html-attr');
  }

  const textOnly = withoutComments
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '\n');

  for (const fragment of textOnly.split('\n')) {
    if (fragment.includes('ll:{')) continue;
    const text = fragment.replace(/&nbsp;/g, ' ');
    addUnique(out, text, HARD_CODED_COMMENT, sourceName, 'hardcoded-html-text');
  }
}

function addHardcodedJsValue(out, value, sourceName, kind) {
  if (typeof value !== 'string') return;
  if (value.includes('ll:{')) return;

  // JS gốc hay dựng HTML bằng "{0}Label: {1}".format(...). Sau khi format,
  // phần người chơi thấy chỉ còn "Label:", nên tách riêng phần tĩnh này.
  const valueWithoutFormatSlots = value
    .replace(/\{\d+\}/g, ' ')
    .replace(/\{n\}/g, ' ');

  if (/<[A-Za-z][\s\S]*>/i.test(valueWithoutFormatSlots)) {
    scanHardcodedHtml(valueWithoutFormatSlots, sourceName, out);
    return;
  }

  addUnique(out, normalizeText(valueWithoutFormatSlots), HARD_CODED_COMMENT, sourceName, kind);
}

function scanHardcodedJs(source, sourceName, out) {
  const string = `((?:'[^'\\\\]*(?:\\\\.[^'\\\\]*)*')|(?:"[^"\\\\]*(?:\\\\.[^"\\\\]*)*"))`;
  const patterns = [
    new RegExp(`\\.(?:text|html|append|prepend|before|after)\\s*\\(\\s*${string}`, 'g'),
    new RegExp(`\\.(?:attr)\\s*\\(\\s*['"](?:title|placeholder|alt|value|aria-label)['"]\\s*,\\s*${string}`, 'g'),
    new RegExp(`\\binner(?:Text|HTML)\\s*=\\s*${string}`, 'g'),
    new RegExp(`\\bPlatformShim\\.alert\\s*\\(\\s*${string}`, 'g'),
    new RegExp(`\\bCustomAlert\\.(?:warn|info|success|error)\\s*\\(\\s*${string}`, 'g'),
    new RegExp(`\\bheaderText\\s*=\\s*${string}`, 'g'),
  ];

  for (const re of patterns) {
    let match;
    while ((match = re.exec(source))) {
      const raw = match[1];
      const value = decodeJsString(raw);
      if (typeof value !== 'string') continue;

      const after = source.slice(match.index + match[0].length, match.index + match[0].length + 20);
      if (after.startsWith('.localize')) continue;

      addHardcodedJsValue(out, value, sourceName, 'hardcoded-js');
    }
  }
}

function loadVietnamesePack() {
  if (!existsSync(viFile)) {
    throw new Error(`missing ${viFile}`);
  }

  const context = {};
  vm.createContext(context);
  vm.runInContext(readFileSync(viFile, 'utf8'), context, { filename: viFile });
  const values = context.Languages?.vi?.values;
  if (!Array.isArray(values)) {
    throw new Error('mods-src/gdt-vietnamese/vi.js does not expose Languages.vi.values');
  }
  return values;
}

function buildExistingIndex(values) {
  const exact = new Map();
  const fallbackByValue = new Map();
  const anyByValue = new Map();

  for (const entry of values) {
    if (!entry || typeof entry.value !== 'string') continue;
    exact.set(keyOf(entry.value, entry.comment || ''), entry);
    if (!anyByValue.has(entry.value)) {
      anyByValue.set(entry.value, entry);
    }
    if (!entry.comment && !fallbackByValue.has(entry.value)) {
      fallbackByValue.set(entry.value, entry);
    }
  }

  return { exact, fallbackByValue, anyByValue };
}

function isCovered(item, index) {
  if (index.exact.has(keyOf(item.value, item.comment))) return true;
  if (item.comment && index.fallbackByValue.has(item.value)) return true;
  if (index.anyByValue.has(item.value)) return true;
  return false;
}

function chooseTranslation(item, index) {
  const hinted = translationHints.get(keyOf(item.value, item.comment));
  if (hinted) return hinted;

  const fallback = index.fallbackByValue.get(item.value);
  if (fallback?.translation) return fallback.translation;

  const sameValue = index.anyByValue.get(item.value);
  if (sameValue?.translation) return sameValue.translation;

  return item.value;
}

function appendEntries(entries, index) {
  if (!entries.length) return 0;

  const source = readFileSync(viFile, 'utf8');
  const endMatch = source.match(/\r?\n  \]\r?\n};\s*$/);
  if (!endMatch || typeof endMatch.index !== 'number') {
    throw new Error('Could not find vi.js values array ending.');
  }
  const insertionPoint = endMatch.index;

  const blocks = entries.map((item) => {
    const entry = {
      value: item.value,
      ...(item.comment ? { comment: item.comment } : {}),
      translation: chooseTranslation(item, index),
    };
    return JSON.stringify(entry, null, 4)
      .split('\n')
      .map((line) => `    ${line}`)
      .join('\n');
  });

  const prefix = source.slice(0, insertionPoint);
  const suffix = source.slice(insertionPoint);
  const needsComma = /}\s*$/.test(prefix);
  const nextSource = `${prefix}${needsComma ? ',' : ''}\n${blocks.join(',\n')}${suffix}`;
  writeFileSync(viFile, nextSource, 'utf8');
  return entries.length;
}

function applyTranslationHints(values) {
  let changed = 0;
  for (const entry of values) {
    const hinted = translationHints.get(keyOf(entry.value, entry.comment || ''));
    if (hinted && entry.translation !== hinted) {
      entry.translation = hinted;
      changed++;
    }
  }
  if (!changed) return 0;

  const nextSource = `// vi localization pack. Generated from aio-translate; edit this file for translations.\nvar Languages = Languages || {};\nLanguages["vi"] = ${JSON.stringify({ values }, null, 2)};\n`;
  writeFileSync(viFile, nextSource, 'utf8');
  return changed;
}

const localizable = new Map();
const hardcoded = new Map();

for (const file of walkFiles(srcRoot)) {
  const rel = relative(repoRoot, file).replace(/\\/g, '/');
  const source = readFileSync(file, 'utf8');
  scanLocalizeCalls(source, rel, localizable);
  scanHardcodedJs(source, rel, hardcoded);
}

if (existsSync(htmlFile)) {
  const rel = relative(repoRoot, htmlFile).replace(/\\/g, '/');
  const source = readFileSync(htmlFile, 'utf8');
  scanHtmlTokens(source, rel, localizable);
  scanHardcodedHtml(source, rel, hardcoded);
}

const values = loadVietnamesePack();
const index = buildExistingIndex(values);
const languageNames = new Set([
  'Deutsch',
  'English',
  'Pусский',
  'العربية (Beta)',
  'Čeština (Beta)',
  'Ελληνικά (Beta)',
  'Español (Beta)',
  'Français (Beta)',
  'Italiano (Beta)',
  '한국어 (Beta)',
  'Magyar (Beta)',
  'Nederlands (Beta)',
  'Polski',
  'Polski (Beta)',
  'Português brasileiro (Beta)',
  'Svenska (Beta)',
  'Türkçe',
  'Türkçe (Beta)',
  'Yкраїнська (Beta)',
  '中文 (Beta)',
]);
const hardcodedIgnore = new Set([
  'onlyNew',
  '(replaced in code behind)',
  '{{name}}',
  'Pack 1',
  'Pack 2',
  'Cost: 50K',
  'Reviews for Really really long Game Name 15',
  'All Games',
  "mmmmmmmmwwwwwwww",
  'saveFile',
]);

function shouldKeepHardcoded(item) {
  const display = item.displayValue || normalizeText(item.value);
  if (languageNames.has(display)) return false;
  if (hardcodedIgnore.has(display)) return false;
  if (/^<[^>]*$/.test(display)) return false;
  if (/\{[^}]*:[^}]*\}/.test(display)) return false;
  if (display.includes('<b style=')) return false;
  if (/^www\./i.test(display)) return false;
  return true;
}

const missingLocalizable = [...localizable.values()].filter((item) => !isCovered(item, index));
const missingHardcoded = [...hardcoded.values()]
  .filter(shouldKeepHardcoded)
  .filter((item) => !isCovered(item, index));
const allMissing = [...missingLocalizable, ...missingHardcoded];

let fixedCount = 0;
let updatedHints = 0;
if (shouldFix) {
  fixedCount = appendEntries(allMissing, index) || 0;
  const nextValues = loadVietnamesePack();
  updatedHints = applyTranslationHints(nextValues);
}

const report = {
  viEntries: values.length,
  localizableTotal: localizable.size,
  localizableMissing: missingLocalizable.length,
  hardcodedCandidates: hardcoded.size,
  hardcodedMissing: missingHardcoded.length,
  fixed: shouldFix ? fixedCount : 0,
  updatedHints: shouldFix ? updatedHints : 0,
  missingLocalizable,
  missingHardcoded,
};

if (jsonOutput) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`[i18n:audit] vi entries: ${report.viEntries}`);
  console.log(`[i18n:audit] localizable: ${report.localizableTotal}, missing: ${report.localizableMissing}`);
  console.log(`[i18n:audit] hardcoded candidates: ${report.hardcodedCandidates}, missing: ${report.hardcodedMissing}`);
  if (shouldFix) console.log(`[i18n:audit] appended entries: ${report.fixed}`);
  if (shouldFix) console.log(`[i18n:audit] updated hinted translations: ${report.updatedHints}`);

  const printSample = (title, items) => {
    if (!items.length) return;
    console.log(`\n${title}`);
    for (const item of items.slice(0, 80)) {
      const text = item.displayValue || normalizeText(item.value);
      console.log(`- ${text}${item.comment ? ` (${item.comment})` : ''} [${item.source}]`);
    }
    if (items.length > 80) console.log(`... ${items.length - 80} more`);
  };

  printSample('Missing localizable:', missingLocalizable);
  printSample('Missing hardcoded UI:', missingHardcoded);
}

if (!shouldFix && allMissing.length) {
  process.exitCode = 1;
}
