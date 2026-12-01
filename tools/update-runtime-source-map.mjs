#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'acorn';
import * as walk from 'acorn-walk';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PARTS_PATH = path.join(ROOT, 'build', 'parts.json');
const DOC_PATH = path.join(ROOT, 'docs', 'RUNTIME_SOURCE_MAP.md');
const args = new Set(process.argv.slice(2));

const VENDOR_GLOBALS = new Set([
  '$',
  'jQuery',
  'createjs',
  'window',
  'document',
  'navigator',
  'localStorage',
  'sessionStorage',
  'console',
  'alert',
  'setTimeout',
  'clearTimeout',
  'setInterval',
  'clearInterval',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'require',
  'define',
  'Languages',
  'Image',
  'Audio',
  'XMLHttpRequest',
  'MersenneTwister',
  'JSZip',
  'TweenMax',
  'TweenLite',
  'TimelineMax',
  'Draggable'
]);

const ROLE_OVERRIDES = new Map([
  ['src/domain/content/research/console.js', 'Khởi tạo `Research.consoleItems` rỗng; dữ liệu console tự chế được đổ lúc runtime.'],
]);

function main() {
  if (args.has('--help') || args.has('-h')) {
    console.log([
      'Cập nhật docs/RUNTIME_SOURCE_MAP.md từ runtime source hiện tại.',
      '',
      'Cách dùng:',
      '  node tools/update-runtime-source-map.mjs',
      '  node tools/update-runtime-source-map.mjs --check',
      '  node tools/update-runtime-source-map.mjs --stdout'
    ].join('\n'));
    return;
  }

  const next = generateDocument();

  if (args.has('--stdout')) {
    process.stdout.write(next);
    return;
  }

  if (args.has('--check')) {
    const current = fs.existsSync(DOC_PATH) ? fs.readFileSync(DOC_PATH, 'utf8') : '';
    if (normalizeNewlines(current) !== normalizeNewlines(next)) {
      console.error('docs/RUNTIME_SOURCE_MAP.md đã lỗi thời. Chạy `npm run docs:runtime-map` để cập nhật.');
      process.exit(1);
    }
    console.log('docs/RUNTIME_SOURCE_MAP.md đang khớp với source runtime.');
    return;
  }

  fs.mkdirSync(path.dirname(DOC_PATH), { recursive: true });
  fs.writeFileSync(DOC_PATH, next, 'utf8');
  console.log(`Đã cập nhật ${path.relative(ROOT, DOC_PATH).replaceAll(path.sep, '/')}`);
}

function generateDocument() {
  const parts = readParts();
  const parsedFiles = parts.map((relativePath, index) => parseRuntimeFile(relativePath, index + 1));
  const globalNames = collectGlobalNames(parsedFiles);
  const analyzedFiles = parsedFiles.map((info) => analyzeRuntimeFile(info, globalNames));
  const groups = buildGlobalGroups(analyzedFiles);

  return [
    '# Game Runtime Source Map',
    '',
    'File này dành cho AI đọc trước khi sửa game runtime core. Nội dung được sinh từ `build/parts.json`, comment đầu file, phân tích AST top-level và đọc các entry runtime ngoài bundle; không thay thế việc đọc source thật khi sửa code.',
    '',
    'Phạm vi của file này gồm `src/`, entry HTML, manifest NW, vendor, tài nguyên runtime, các file loader trong `game/js/` và tài nguyên TAG trong `game/tag-ui/`. Thư mục `game/mods` do bộ nạp quản lý. Bản đồ tập trung vào runtime được tích hợp với game.',
    '',
    `Sinh lại file này bằng \`npm run docs:runtime-map\`. Kiểm tra file còn khớp source bằng \`npm run docs:runtime-map:check\`.`,
    '',
    '## Quy Tắc Nhanh',
    '',
    '- `build/parts.json` quy định trình tự khởi tạo các module ESM của core. `src/presentation/tag/index.js` quy định thứ tự cài giao diện TAG. esbuild sinh `compressed/codeNw.js` và `compressed/tagUi.js` theo từng nền tảng.',
    '- Import tĩnh đi đến module đã khởi tạo. Cầu nối `src/runtime/compatibility.js` công bố API cho TAG, mod và các tham chiếu được tra sau khi khởi tạo.',
    '- Khi thêm, xóa hoặc đổi vị trí file runtime, cập nhật manifest hoặc import tương ứng, kiểm tra build/test rồi chạy `npm run docs:runtime-map`.',
    '- Bảng dưới chỉ là bản đồ định hướng. Trước khi sửa một vùng, vẫn phải đọc file source liên quan và các dependency được liệt kê.',
    '- Sửa source trong `src/` rồi chạy lại build cho nền tảng cần kiểm tra.',
    '',
    '## Load Order HTML',
    '',
    '`game/defaultBrowser.html` nạp jQuery 1.7.2, jQuery UI 1.8.19, html5Preloader, SimpleModal, WipeTouch, Transit, Timeago, ArcText, Touch Punch, EaselJS, TweenJS, SoundJS, PreloadJS, Mersenne Twister, GreenSock, JSZip, RequireJS, mkdirp và RoyalSlider. Sau đó nạp `i18n/languages.js`, `compressed/codeNw.js`, `js/TechTycoon.js`, `js/mod-persistence.js`, `js/modSupport.js` và `compressed/tagUi.js`. Khi boot, TAG nạp dữ liệu bản dịch và thư viện biểu đồ rồi cài giao diện trước khi mở menu và khởi tạo mod tùy chọn.',
    '',
    '## Game Runtime Ngoài Source Bundle',
    '',
    runtimeOutsideBundleTable(),
    '',
    '## Source Bundle Theo build/parts.json',
    '',
    sourceBundleTable(analyzedFiles),
    '',
    '## Global Chính Theo Chức Năng',
    '',
    globalGroupsMarkdown(groups)
  ].join('\n') + '\n';
}

function readParts() {
  const parts = JSON.parse(fs.readFileSync(PARTS_PATH, 'utf8'));
  if (!Array.isArray(parts)) {
    throw new Error('build/parts.json phải là array path source.');
  }
  for (const part of parts) {
    if (typeof part !== 'string') {
      throw new Error('build/parts.json chỉ được chứa string path.');
    }
    const absolutePath = path.join(ROOT, part);
    if (!fs.existsSync(absolutePath)) {
      throw new Error(`Không tìm thấy source runtime: ${part}`);
    }
  }
  return parts;
}

function parseRuntimeFile(relativePath, order) {
  const absolutePath = path.join(ROOT, relativePath);
  const source = fs.readFileSync(absolutePath, 'utf8');
  const comments = [];
  const ast = parse(source, {
    ecmaVersion: 'latest',
    sourceType: 'module',
    allowHashBang: true,
    locations: true,
    onComment: comments
  });
  const topLevelGlobals = collectTopLevelGlobals(ast);

  return {
    order,
    relativePath,
    source,
    comments,
    ast,
    topLevelGlobals,
    declaredGlobalNames: new Set(topLevelGlobals.map((entry) => entry.name))
  };
}

function analyzeRuntimeFile(info, globalNames) {
  const propertyAssignments = collectPropertyAssignments(info.ast, info.topLevelGlobals, globalNames);
  const references = collectGlobalReferences(info.ast, info.declaredGlobalNames, globalNames);

  return {
    ...info,
    role: extractRole(info),
    topLevelGlobalLabels: info.topLevelGlobals.map((entry) => entry.label),
    propertyAssignments,
    references
  };
}

function collectTopLevelGlobals(ast) {
  const globals = [];
  const exportedNames = new Set();
  for (const statement of ast.body) {
    if (statement.type !== 'ExportNamedDeclaration' || statement.source) continue;
    for (const specifier of statement.specifiers) exportedNames.add(specifier.local.name);
  }

  for (const node of ast.body) {
    const directExport = node.type === 'ExportNamedDeclaration' && !!node.declaration;
    const statement = directExport ? node.declaration : node;
    const add = (name, kind, line) => {
      if (directExport || exportedNames.has(name)) globals.push(labelGlobal(name, kind, line));
    };
    if (statement.type === 'FunctionDeclaration' || statement.type === 'ClassDeclaration') {
      add(statement.id.name, statement.type === 'FunctionDeclaration' ? 'function' : 'class', statement.loc.start.line);
      continue;
    }

    if (statement.type === 'VariableDeclaration') {
      for (const declaration of statement.declarations) {
        for (const name of namesFromPattern(declaration.id)) {
          add(name, statement.kind, declaration.loc.start.line);
        }
      }
    }
  }

  return dedupeBy(globals, (entry) => `${entry.name}:${entry.kind}:${entry.line}`);
}

function labelGlobal(name, kind, line) {
  return {
    name,
    kind,
    line,
    label: `${name} (${kind}@${line})`
  };
}

function collectGlobalNames(parsedFiles) {
  const names = new Set();
  for (const info of parsedFiles) {
    for (const entry of info.topLevelGlobals) {
      names.add(entry.name);
    }
  }
  for (const name of VENDOR_GLOBALS) {
    names.add(name);
  }
  names.add('TechTycoon');
  names.add('ModSupport');
  names.add('tagMod');
  return names;
}

function collectPropertyAssignments(ast, topLevelGlobals, globalNames) {
  const results = new Set();
  const topLevelNames = new Set(topLevelGlobals.map((entry) => entry.name));

  for (const statement of ast.body) {
    if (statement.type === 'VariableDeclaration') {
      for (const declaration of statement.declarations) {
        if (declaration.id.type === 'Identifier' && declaration.init?.type === 'ObjectExpression') {
          addObjectExpressionProperties(results, declaration.id.name, declaration.init);
        }
      }
    }

    if (statement.type === 'ExpressionStatement' && statement.expression.type === 'AssignmentExpression') {
      const expression = statement.expression;
      if (expression.left.type === 'Identifier' && expression.right?.type === 'ObjectExpression') {
        addObjectExpressionProperties(results, expression.left.name, expression.right);
      }
    }
  }

  walk.simple(ast, {
    AssignmentExpression(node) {
      if (node.left.type !== 'MemberExpression') {
        return;
      }

      const root = memberRootName(node.left);
      if (!root || !globalNames.has(root)) {
        return;
      }

      const chain = memberChain(node.left);
      if (!chain) {
        return;
      }

      results.add(chain);
      if (node.right?.type === 'ObjectExpression') {
        addObjectExpressionProperties(results, chain, node.right);
      }
    },
    CallExpression(node) {
      collectExtendAssignments(results, node, globalNames);
    }
  });

  for (const name of topLevelNames) {
    results.delete(name);
  }

  return Array.from(results).sort(compareNames);
}

function collectExtendAssignments(results, node, globalNames) {
  if (!isExtendCall(node)) {
    return;
  }

  const target = node.arguments[0];
  const sourceObjects = node.arguments.slice(1).filter((argument) => argument.type === 'ObjectExpression');
  if (!target || sourceObjects.length === 0) {
    return;
  }

  const targetChain = target.type === 'Identifier' ? target.name : target.type === 'MemberExpression' ? memberChain(target) : '';
  const root = target.type === 'Identifier' ? target.name : target.type === 'MemberExpression' ? memberRootName(target) : '';
  if (!targetChain || !root || !globalNames.has(root)) {
    return;
  }

  for (const sourceObject of sourceObjects) {
    addObjectExpressionProperties(results, targetChain, sourceObject);
  }
}

function isExtendCall(node) {
  const callee = node.callee;
  if (callee.type !== 'MemberExpression') {
    return false;
  }
  const property = propertyName(callee.property, callee.computed);
  if (property !== 'extend') {
    return false;
  }
  if (callee.object.type === 'Identifier') {
    return callee.object.name === '$' || callee.object.name === 'jQuery';
  }
  return false;
}

function addObjectExpressionProperties(results, prefix, objectExpression) {
  for (const property of objectExpression.properties) {
    if (property.type !== 'Property') {
      continue;
    }
    const key = propertyName(property.key, property.computed);
    if (key) {
      results.add(`${prefix}.${key}`);
    }
  }
}

function collectGlobalReferences(ast, declaredGlobalNames, globalNames) {
  const references = new Set();

  walk.ancestor(ast, {
    MemberExpression(node) {
      if (node.object.type === 'Identifier' && node.object.name === 'runtimeGlobals') {
        const name = propertyName(node.property, node.computed);
        if (globalNames.has(name)) references.add(name);
      }
    },
    Identifier(node, ancestors) {
      const parent = ancestors[ancestors.length - 2];
      if (!parent || !globalNames.has(node.name) || declaredGlobalNames.has(node.name)) {
        return;
      }
      if (shouldIgnoreIdentifierReference(node, parent)) {
        return;
      }
      references.add(node.name);
    }
  });

  for (const statement of ast.body) {
    if (statement.type === 'ImportDeclaration') {
      for (const specifier of statement.specifiers) {
        if (specifier.type === 'ImportSpecifier') references.add(specifier.imported.name);
      }
    }
  }

  for (const vendorName of VENDOR_GLOBALS) {
    references.delete(vendorName);
  }

  return Array.from(references).sort(compareNames);
}

function shouldIgnoreIdentifierReference(node, parent) {
  if (parent.type === 'VariableDeclarator' && parent.id === node) {
    return true;
  }
  if ((parent.type === 'FunctionDeclaration' || parent.type === 'FunctionExpression') && parent.id === node) {
    return true;
  }
  if ((parent.type === 'FunctionDeclaration' || parent.type === 'FunctionExpression') && parent.params.includes(node)) {
    return true;
  }
  if (parent.type === 'MemberExpression' && parent.property === node && !parent.computed) {
    return true;
  }
  if (parent.type === 'Property' && parent.key === node && !parent.computed) {
    return true;
  }
  if (parent.type === 'LabeledStatement' && parent.label === node) {
    return true;
  }
  if ((parent.type === 'BreakStatement' || parent.type === 'ContinueStatement') && parent.label === node) {
    return true;
  }
  if (parent.type === 'CatchClause' && parent.param === node) {
    return true;
  }
  return false;
}

function extractRole(info) {
  if (ROLE_OVERRIDES.has(info.relativePath)) {
    return ROLE_OVERRIDES.get(info.relativePath);
  }

  const leadingComments = info.comments
    .filter((comment) => comment.loc.start.line <= 35)
    .map((comment) => cleanComment(comment.value))
    .filter(Boolean)
    .filter((comment) => !/^jshint\b/i.test(comment));

  if (leadingComments.length > 0) {
    return truncate(leadingComments[0], 360);
  }

  if (info.topLevelGlobals.length > 0) {
    return `Export module: ${info.topLevelGlobals.map((entry) => entry.name).join(', ')}.`;
  }

  return 'Không có comment đầu file; đọc source trực tiếp trước khi sửa.';
}

function cleanComment(value) {
  return value
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\*?\s?/, '').trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function runtimeOutsideBundleTable() {
  const rows = [
    ['`game/package.json`', 'Manifest NW.js của game local: `main`, cấu hình cửa sổ, quota storage, `chromium-args`.', 'Khi đổi entry app, cửa sổ, fullscreen, storage quota hoặc flag Chromium/NW.', 'Runtime config, không phải package npm của repo.'],
    ['`game/defaultBrowser.html`', 'HTML entry của game chứa thứ tự nạp vendor, bundle, loader và template UI.', 'Luôn đọc khi đổi load order, CSS/JS runtime, selector/template UI, hoặc thêm vendor runtime.', 'Token `ll:{}` được `Localization` xử lý sau khi nạp bundle.'],
    ['`game/compressed/codeNw.js`', 'Bundle runtime sinh từ `src/` theo thứ tự `build/parts.json`.', 'Chỉ dùng để đối chiếu bản build đang chạy.', 'Không sửa trực tiếp; sửa `src/` và build lại.'],
    ['`game/js/TechTycoon.js`', 'Loader/event bus nằm trong game runtime: khai báo `TechTycoon`, event keys, `on/off/fire`, load script phụ, helper path và settings tab.', 'Khi sửa event hook runtime, script loader, bridge desktop/Android hoặc integration sau khi core bundle đã load.', 'File thuộc game runtime dù nó phục vụ API mở rộng.'],
    ['`game/js/modSupport.js`', 'Loader mở rộng nằm trong game runtime: scan `game/mods` trên NW hoặc thư mục mod Android, quản lý package mở rộng, bật/tắt, dependency order, mismatch dialog và metadata lưu kèm save.', 'Khi sửa luồng khởi động sau bundle, trạng thái mở rộng, hoặc cảnh báo mismatch liên quan save.', 'Biết thư mục mod tồn tại, nhưng không dùng file này để liệt kê source của từng mod.'],
    ['`src/presentation/tag/` → `compressed/tagUi.js`', 'Mã giao diện TAG của Bellwood Studios. `index.js` nạp dữ liệu và thư viện rồi cài các màn theo thứ tự.', 'Khi sửa menu, HUD, lịch sử, review hoặc giao diện hộp thoại TAG.', 'Công bố `tagMod`, `MOD_DIR` và giữ khóa lưu `TAGMod` để đọc thiết lập cũ.'],
    ['`game/tag-ui/`', 'CSS, tài nguyên, thư viện biểu đồ và dữ liệu bản dịch TAG.', 'Khi đổi bố cục, icon SVG, bản dịch TAG hoặc đường dẫn tài nguyên.', 'Tài nguyên nằm ở cùng đường dẫn trên các nền tảng.'],
    ['`game/js/mod-persistence.js`', 'Khởi tạo kho dữ liệu dùng chung của TAG và API mod, đọc ghi theo các sự kiện save/load.', 'Khi sửa thiết lập hoặc dữ liệu lưu của giao diện hay mod.', 'Nạp trước TAG và các mod tùy chọn.'],
    ['`game/i18n/languages.js`', 'Bundle ngôn ngữ được HTML load trực tiếp; tạo global `Languages` cho `Localization`.', 'Khi đổi cách game nạp bản dịch hoặc debug lỗi thiếu chuỗi sau khi build i18n.', 'Thường là output tổng hợp; tránh sửa tay nếu có nguồn lẻ tương ứng.'],
    ['`game/i18n/languages/manifest.json` và `game/i18n/languages/*.js`', 'Dữ liệu ngôn ngữ lẻ theo locale, gồm `vi.js` và các locale khác.', 'Khi sửa bản dịch hoặc thêm/bớt ngôn ngữ.', 'Cần giữ format mà `Localization` và bước build i18n đang đọc.'],
    ['`game/Scripts/`', 'Vendor nền tảng UI đầu tiên: jQuery 1.7.2 và jQuery UI 1.8.19.', 'Khi đổi plugin jQuery, kiểm tra xung đột `$`, widget UI hoặc thứ tự load.', 'Đây là global vendor cũ; không load trực tiếp từ `node_modules`.'],
    ['`game/libs/`', 'Vendor global/plugin runtime: html5Preloader, SimpleModal, WipeTouch, Transit, Timeago, ArcText, Touch Punch, CreateJS/EaselJS/TweenJS/SoundJS/PreloadJS, Mersenne Twister, GSAP, JSZip, RequireJS, mkdirp, RoyalSlider.', 'Khi thêm/thay thư viện runtime, sửa canvas/audio/preload/slider/zip/animation.', 'Ưu tiên UMD/IIFE/browser global tương thích legacy runtime.'],
    ['`game/css/` và `game/Content/themes/`', 'CSS runtime chính: layout, default skin, achievements, SimpleModal, jQuery UI theme, RTL.', 'Khi sửa giao diện runtime hoặc thêm class/template trong HTML/UI source.', 'CSS có thể ảnh hưởng toàn UI vì selector global.'],
    ['`game/images/`, `game/audio/`, `game/animations/`, `game/fonts/`, `game/Content/`', 'Tài sản runtime: ảnh văn phòng/UI/platform/topic, âm thanh, sprite/animation, font và theme asset.', 'Khi đổi `ResourceKeys`, visual/canvas, sound manifest, CSS font hoặc đường dẫn asset.', 'Kiểm tra đường dẫn tương đối từ HTML/runtime sau khi đổi.'],
    ['File NW runtime trong `game/` như `nw.exe`, `nw.dll`, `*.pak`, `icudt.dll`, `v8_context_snapshot.bin`', 'Binary/runtime Chromium-NW để app chạy local.', 'Chỉ quan tâm khi cập nhật NW.js hoặc đóng gói runtime.', 'Không phải source game; không đọc/sửa khi thay gameplay/UI/save.']
  ];

  return markdownTable(
    ['File/thư mục', 'Vai trò runtime', 'Khi cần đọc/chạm', 'Ghi chú'],
    rows
  );
}

function sourceBundleTable(files) {
  const rows = files.map((info) => [
    String(info.order),
    `\`${info.relativePath}\``,
    info.role,
    formatList(info.topLevelGlobalLabels, 10),
    formatList(info.propertyAssignments, 18),
    formatList(info.references, 22)
  ]);

  return markdownTable(
    ['#', 'File', 'Vai trò đọc được', 'Export của module', 'Property runtime được gán', 'Tham chiếu runtime khác'],
    rows
  );
}

function buildGlobalGroups(files) {
  const groups = [
    ['Boot/platform/core', /src\/(boot|core|platform|framework)\//],
    ['Persistence/save', /src\/persistence\//],
    ['Domain models/content/simulation', /src\/domain\//],
    ['UI', /src\/presentation\/ui\//],
    ['Visual/canvas', /src\/presentation\/visuals\//]
  ];
  const result = new Map(groups.map(([name]) => [name, new Set()]));

  for (const file of files) {
    for (const entry of file.topLevelGlobals) {
      for (const [groupName, pattern] of groups) {
        if (pattern.test(file.relativePath)) {
          result.get(groupName).add(entry.name);
        }
      }
    }
  }

  result.set('Mod runtime', new Set(['TechTycoon', 'ModSupport']));
  return result;
}

function globalGroupsMarkdown(groups) {
  const lines = [];
  for (const [groupName, names] of groups) {
    lines.push(`### ${groupName}`);
    lines.push('');
    lines.push(formatInlineCodeList(Array.from(names).sort(compareNames)));
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}

function namesFromPattern(pattern) {
  if (pattern.type === 'Identifier') {
    return [pattern.name];
  }
  if (pattern.type === 'ArrayPattern') {
    return pattern.elements.flatMap((element) => element ? namesFromPattern(element) : []);
  }
  if (pattern.type === 'ObjectPattern') {
    return pattern.properties.flatMap((property) => {
      if (property.type === 'RestElement') {
        return namesFromPattern(property.argument);
      }
      return namesFromPattern(property.value);
    });
  }
  if (pattern.type === 'AssignmentPattern') {
    return namesFromPattern(pattern.left);
  }
  if (pattern.type === 'RestElement') {
    return namesFromPattern(pattern.argument);
  }
  return [];
}

function memberRootName(node) {
  let current = node;
  while (current.type === 'MemberExpression') {
    current = current.object;
  }
  return current.type === 'Identifier' ? current.name : '';
}

function memberChain(node) {
  const parts = [];
  let current = node;

  while (current.type === 'MemberExpression') {
    const key = propertyName(current.property, current.computed);
    if (!key) {
      return '';
    }
    parts.unshift(key);
    current = current.object;
  }

  if (current.type !== 'Identifier') {
    return '';
  }

  parts.unshift(current.name);
  return parts.join('.');
}

function propertyName(node, computed) {
  if (!computed && node.type === 'Identifier') {
    return node.name;
  }
  if (node.type === 'Literal' && (typeof node.value === 'string' || typeof node.value === 'number')) {
    return String(node.value);
  }
  return '';
}

function markdownTable(headers, rows) {
  return [
    `| ${headers.map(escapeCell).join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.map(escapeCell).join(' | ')} |`)
  ].join('\n');
}

function escapeCell(value) {
  return String(value)
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .replaceAll('|', '&#124;')
    .trim();
}

function formatList(values, limit) {
  const unique = Array.from(new Set(values)).filter(Boolean).sort(compareNames);
  if (unique.length === 0) {
    return '-';
  }
  if (unique.length <= limit) {
    return unique.join('; ');
  }
  return `${unique.slice(0, limit).join('; ')}; ... +${unique.length - limit}`;
}

function formatInlineCodeList(values) {
  if (values.length === 0) {
    return '-';
  }
  return values.map((value) => `\`${value}\``).join(', ');
}

function truncate(value, maxLength) {
  if (value.length <= maxLength) {
    return value;
  }
  return `${value.slice(0, maxLength - 1).trim()}…`;
}

function dedupeBy(items, keyFn) {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    const key = keyFn(item);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

function compareNames(a, b) {
  return String(a).localeCompare(String(b), 'en');
}

function normalizeNewlines(value) {
  return value.replace(/\r\n/g, '\n');
}

main();
