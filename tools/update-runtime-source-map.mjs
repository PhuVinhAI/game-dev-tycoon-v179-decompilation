#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'acorn';
import { simple } from 'acorn-walk';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const documentPath = 'docs/RUNTIME_SOURCE_MAP.md';
const htmlEntry = 'game/defaultBrowser.html';
const tagEntry = 'src/presentation/tag/index.js';
const apiRows = [
  [['GameManager'], 'Khởi tạo ván, điều phối tiến trình và lưu/tải.'],
  [['UI'], 'Menu, hộp thoại và các điểm mở rộng giao diện.'],
  [['CanvasManager'], 'Khởi tạo và vẽ canvas của game.'],
  [['DataStore'], 'Thiết lập và các ô lưu cục bộ.'],
  [['Company'], 'Trạng thái công ty và khôi phục dữ liệu công ty từ bản lưu.'],
  [['Localization'], 'Tra bản dịch và xử lý token HTML.'],
  [['Research', 'Topics', 'Platforms'], 'Danh mục gameplay được TAG và mod sử dụng.'],
  [['RuntimeEnv', 'PlatformShim'], 'Nhận diện môi trường và gọi API theo nền tảng.'],
  [['tagMod', 'MOD_DIR'], 'Khởi tạo TAG và định vị tài nguyên giao diện.'],
];

function read(relativePath) {
  return readFileSync(join(root, relativePath), 'utf8');
}

function code(value) {
  return '`' + value + '`';
}

function getScriptOrder() {
  const html = read(htmlEntry).replace(/<!--[\s\S]*?-->/g, '');
  const scripts = [...html.matchAll(/<script\b[^>]*\s+src\s*=\s*["']\.\/([^"']+)["']/gi)]
    .map(([, file]) => file);
  const firstRuntimeScript = scripts.findIndex(file => !/^(?:Scripts|libs)\//.test(file));
  if (firstRuntimeScript < 0) throw new Error('Thiếu script runtime trong ' + htmlEntry);
  return scripts.slice(firstRuntimeScript).map(code).join(' → ');
}

function getPublishers() {
  const parts = JSON.parse(read('build/parts.json'));
  if (!Array.isArray(parts) || !parts.length || parts.some(file => typeof file !== 'string')) {
    throw new Error('build/parts.json phải chứa danh sách đường dẫn module core.');
  }

  const names = new Set(apiRows.flatMap(([apis]) => apis));
  const publishers = new Map();
  for (const file of [...parts, tagEntry]) {
    const source = read(file);
    if (!source.includes('publishRuntime')) continue;

    const ast = parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
    simple(ast, {
      CallExpression({ callee, arguments: [bindings] }) {
        if (callee.name !== 'publishRuntime' || bindings?.type !== 'ObjectExpression') return;
        for (const property of bindings.properties) {
          const name = property.computed ? property.key.value : property.key?.name ?? property.key?.value;
          if (!names.has(name)) continue;
          if (!publishers.has(name)) publishers.set(name, new Set());
          publishers.get(name).add(file);
        }
      },
    });
  }
  return publishers;
}

function renderApiRows(publishers) {
  return apiRows.map(([names, purpose]) => {
    const sources = new Set();
    for (const name of names) {
      const files = publishers.get(name);
      if (!files) throw new Error('Thiếu nơi công bố API trong bản đồ runtime: ' + name);
      for (const file of files) sources.add(file);
    }
    return '| ' + names.map(code).join(', ') + ' | ' + [...sources].map(code).join(', ') + ' | ' + purpose + ' |';
  });
}

function generateDocument() {
  return [
    '# Bản đồ runtime',
    '',
    'Tra điểm vào, thứ tự khởi động và API dùng chung giữa core, TAG và mod.',
    '',
    '## Điểm vào và thứ tự nạp',
    '',
    '1. Manifest `game/package.json` trỏ tới `game/defaultBrowser.html` trên NW.js. Build web và Android tạo `index.html` từ cùng mẫu trong `build/web/` và `build/mobile-www/`.',
    '2. HTML nạp thư viện nền trước. Chuỗi script của game trong mẫu HTML theo thứ tự sau.',
    '',
    '   ' + getScriptOrder(),
    '',
    '3. `build/parts.json` quy định thứ tự khởi tạo các module ESM trong `codeNw.js`. `src/presentation/tag/index.js` là điểm vào của `tagUi.js` và quy định thứ tự cài các màn TAG.',
    '4. `src/boot/splash-startup.js` khởi tạo game và kho dữ liệu, chờ TAG nạp bản dịch, thư viện biểu đồ và cài giao diện, rồi gọi `ModSupport.init()` và mở menu TAG.',
    '',
    '## API dùng chung',
    '',
    '`src/runtime/compatibility.js` dùng `publishRuntime` để công bố API cho TAG, mod và các tham chiếu tra lúc chạy.',
    '',
    '| API | Nơi công bố | Vai trò |',
    '| --- | --- | --- |',
    ...renderApiRows(getPublishers()),
    '| `TechTycoon` | `game/js/TechTycoon.js`, `game/js/mod-persistence.js` | Sự kiện, nạp script và kho dữ liệu mod. TAG lưu thiết lập bằng khóa `TAGMod`. |',
    '| `ModSupport` | `game/js/modSupport.js` | Tìm, bật và nạp mod theo phụ thuộc, đối chiếu mod khi tải bản lưu. |',
    '| `AndroidModBridge`, `AndroidInputBridge` | [MainActivity.java](../android/app/src/main/java/com/phuvinhai/techindustrytycoon/MainActivity.java) | Đọc mod và nhận dữ liệu nhập từ giao diện Android. |',
    '',
    '## Phụ thuộc tra lúc chạy',
    '',
    '- Dùng `import` tĩnh cho phụ thuộc core đã khởi tạo theo `build/parts.json`. Với module khởi tạo sau, tra qua `runtimeGlobals` trong hàm hoặc callback cần dùng.',
    '- `src/boot/splash-startup.js` tra `runtimeGlobals.CanvasManager` khi dựng canvas và `runtimeGlobals.UI` khi quay lại menu. `src/core/game-manager.js` tra `runtimeGlobals.Company` khi tạo công ty hoặc khôi phục bản lưu.',
    '- TAG bọc một số hàm trên `UI` qua `tagMod.patch` trong `src/presentation/tag/util.js`. Khi sửa hành vi của hộp thoại, đọc cả hàm core lẫn module TAG cài phần bọc.',
    '',
    'Sinh lại bằng `npm run docs:runtime-map`. Đối chiếu bằng `npm run docs:runtime-map:check`.',
    '',
  ].join('\n');
}

function main() {
  const args = new Set(process.argv.slice(2));
  if (args.has('--help') || args.has('-h')) {
    console.log([
      'Cập nhật ' + documentPath + ' từ runtime hiện tại.',
      '',
      'node tools/update-runtime-source-map.mjs [--check | --stdout]',
    ].join('\n'));
    return;
  }

  const next = generateDocument();
  const output = join(root, documentPath);
  if (args.has('--stdout')) {
    process.stdout.write(next);
  } else if (args.has('--check')) {
    const current = existsSync(output) ? read(documentPath).replace(/\r\n/g, '\n') : '';
    if (current !== next) {
      console.error(documentPath + ' đã lỗi thời. Chạy npm run docs:runtime-map để cập nhật.');
      process.exitCode = 1;
    } else {
      console.log(documentPath + ' đang khớp với source runtime.');
    }
  } else {
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, next, 'utf8');
    console.log('Đã cập nhật ' + documentPath);
  }
}

main();
