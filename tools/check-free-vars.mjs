// tools/check-free-vars.mjs — Phát hiện biến "tự do" đáng ngờ trong từng file src.
//
// Bối cảnh: code gốc có những IIFE lớn bị tách thành nhiều file, mỗi file lại được
// bọc IIFE riêng. Nếu file A dùng biến cục bộ khai báo ở file B (cùng IIFE gốc) thì sau
// khi tách sẽ thành ReferenceError lúc chạy. Script này parse từng file bằng acorn,
// gom mọi binding (var/function/param/catch) theo scope, rồi báo các identifier được
// đọc nhưng không có binding trong file và không thuộc danh sách global đã biết.
//
// Cách dùng:  node tools/check-free-vars.mjs [--all]
//   mặc định: chỉ báo tên 1-2 ký tự (nghi là biến minify bị vỡ scope)
//   --all   : báo mọi tên không khai báo (ồn hơn — gồm cả global game chưa liệt kê)
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const parts = JSON.parse(readFileSync(join(root, 'build', 'parts.json'), 'utf8'));
const sourceOrder = new Map(parts.map((part, index) => [resolve(root, part), index]));
const showAll = process.argv.includes('--all');

// Global của trình duyệt/NW.js + global do chính game bundle định nghĩa (file khác định nghĩa là hợp lệ)
const KNOWN = new Set(`undefined NaN Infinity Object Function Array String Number Boolean Date RegExp Error TypeError RangeError JSON Math parseInt parseFloat isNaN isFinite decodeURIComponent encodeURIComponent unescape escape eval arguments console window document navigator location history localStorage setTimeout setInterval clearTimeout clearInterval alert confirm prompt XMLHttpRequest Image Audio FileReader Blob URL require process global Buffer module exports Promise tagMod Symbol Map Set WeakMap Proxy Reflect Intl performance requestAnimationFrame cancelAnimationFrame addEventListener removeEventListener toStaticHTML MSApp Windows WinJS jQuery $ createjs TweenMax TweenLite TimelineMax Linear Elastic Back Bounce Quad MersenneTwister moment Localytics ga
GameFlags GameDev GameManager GameGenre Genre GameState State UI VisualsManager CanvasManager Sound Logger Localization LanguageManager PlatformShim ErrorReporting Analytics DataStore SaveGameData SavegameMigrator SavegameConverter LevelCalculator General Media Missions Reviews Sales SalesEvents ProjectContracts Knowledge Tutorial Achievements GameTrends DecisionNotifications Topics Platforms Research Training Character Company Game Notification NotificationType Booth CharacterState CompanyFeature SpawnedPoints PointsSpawner WindowsIntegration SupportPacks UpdateChecker UpdateNotifications CustomAlert SplashScreen Startup ModSupport TechTycoon FeatureRegistry CompanyNames Engine EngineParts SpriteSheetX PointColors ResourceKeys SettingsGameplay rm ghg4 ANALYTICS_ENABLED SOUND_DISABLED VERSION ISLOWRES labelText splashScreen showing showConfirmDismissBanner headerText speed preload i length msg h x y`.split(/\s+/).filter(Boolean));
// h/x/y: implicit global trong UI._populateMessagesGrid — quirk có sẵn trong code gốc (dòng 7315),
// không phải lỗi tách file. msg: implicit global trong OldEngine (decisions).

// Quirk gốc đã xác minh — báo dạng thông tin, không tính là lỗi.
const KNOWN_ORIGINAL_BUGS = new Map();

let totalIssues = 0;
for (const rel of parts) {
  const relNorm = rel.replaceAll('\\', '/');
  const file = join(root, rel);
  let src;
  try { src = readFileSync(file, 'utf8'); } catch { continue; }
  let ast;
  try {
    ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
  } catch (error) {
    console.error(`${rel}: ${error.message}`);
    totalIssues++;
    continue;
  }
  for (const statement of ast.body) {
    if (statement.type !== 'ImportDeclaration') continue;
    const dependency = statement.source.value;
    if (!dependency.startsWith('.')) continue;
    const order = sourceOrder.get(resolve(dirname(file), dependency));
    if (order === undefined || order >= sourceOrder.get(file)) {
      console.error(`${rel}: import ${dependency} phải đứng trước module hiện tại trong build/parts.json.`);
      totalIssues++;
    }
  }

  // Gom binding theo scope-node (Program / Function), kèm chain cha để tra cứu
  const scopeBindings = new Map(); // node -> Set(tên)
  const parentScope = new Map(); // scopeNode -> scopeNode cha
  const addBinding = (scopeNode, name) => {
    let set = scopeBindings.get(scopeNode);
    if (!set) scopeBindings.set(scopeNode, (set = new Set()));
    set.add(name);
  };
  const declarePattern = (scopeNode, pat) => {
    if (!pat) return;
    switch (pat.type) {
      case 'Identifier': addBinding(scopeNode, pat.name); break;
      case 'ObjectPattern': pat.properties.forEach(p => declarePattern(scopeNode, p.value || p.argument)); break;
      case 'ArrayPattern': pat.elements.forEach(el => declarePattern(scopeNode, el)); break;
      case 'AssignmentPattern': declarePattern(scopeNode, pat.left); break;
      case 'RestElement': declarePattern(scopeNode, pat.argument); break;
    }
  };

  // Duyệt AST giữ track scope hiện tại (var-scope: function/program; catch param riêng)
  const issues = new Map(); // tên -> [dòng…]
  const visit = (node, scopes) => {
    if (!node || typeof node.type !== 'string') return;
    let nextScopes = scopes;
    switch (node.type) {
      case 'Program':
        scopeBindings.set(node, scopeBindings.get(node) || new Set());
        nextScopes = [node];
        break;
      case 'FunctionDeclaration':
      case 'FunctionExpression':
      case 'ArrowFunctionExpression': {
        const current = scopes[scopes.length - 1];
        if (node.type === 'FunctionDeclaration' && node.id) addBinding(current, node.id.name);
        scopeBindings.set(node, scopeBindings.get(node) || new Set());
        parentScope.set(node, current);
        if (node.type === 'FunctionExpression' && node.id) addBinding(node, node.id.name);
        node.params.forEach(p => declarePattern(node, p));
        addBinding(node, 'arguments');
        nextScopes = scopes.concat(node);
        break;
      }
      case 'CatchClause': {
        // param của catch gắn vào function scope gần nhất cho đơn giản (đủ cho mã ES5 minify)
        declarePattern(scopes[scopes.length - 1], node.param);
        break;
      }
      case 'VariableDeclaration': {
        const target = scopes[scopes.length - 1];
        node.declarations.forEach(d => declarePattern(target, d.id));
        break;
      }
      case 'ImportDeclaration':
        for (const specifier of node.specifiers) addBinding(ast, specifier.local.name);
        break;
    }
    for (const key of Object.keys(node)) {
      if (key === 'type' || key === 'start' || key === 'end' || key === 'loc') continue;
      const child = node[key];
      if (Array.isArray(child)) child.forEach(c => c && typeof c.type === 'string' && visit(c, nextScopes));
      else if (child && typeof child.type === 'string') visit(child, nextScopes);
    }
  };
  visit(ast, []);

  // Lần 2: tìm Identifier được tham chiếu (đọc/gọi) mà không bound trong chain scope
  const isBound = (name, scopeNode) => {
    let s = scopeNode;
    while (s) {
      const set = scopeBindings.get(s);
      if (set && set.has(name)) return true;
      s = parentScope.get(s);
    }
    return false;
  };
  const ancestors = [];
  walk.fullAncestor(ast, (node, _state, anc) => {
    if (node.type !== 'Identifier') return;
    const parent = anc[anc.length - 2];
    if (!parent) return;
    // Bỏ qua vị trí không phải tham chiếu giá trị
    if (parent.type === 'Property' && parent.key === node && !parent.computed) return;
    if (parent.type === 'MemberExpression' && parent.property === node && !parent.computed) return;
    if ((parent.type === 'FunctionDeclaration' || parent.type === 'FunctionExpression') &&
        (parent.id === node || parent.params.includes(node))) return;
    if (parent.type === 'ArrowFunctionExpression' && parent.params.includes(node)) return;
    if (parent.type === 'VariableDeclarator' && parent.id === node) return;
    if (parent.type === 'CatchClause' && parent.param === node) return;
    if (parent.type === 'LabeledStatement' || parent.type === 'BreakStatement' || parent.type === 'ContinueStatement') return;
    // Tìm function scope gần nhất chứa node
    let scopeNode = ast;
    for (let k = anc.length - 1; k >= 0; k--) {
      const t = anc[k].type;
      if (t === 'FunctionDeclaration' || t === 'FunctionExpression' || t === 'ArrowFunctionExpression' || t === 'Program') { scopeNode = anc[k]; break; }
    }
    const name = node.name;
    if (isBound(name, scopeNode)) return;
    if (KNOWN.has(name)) return;
    if (!showAll && name.length > 2) return;
    const line = src.slice(0, node.start).split('\n').length;
    if (!issues.has(name)) issues.set(name, []);
    issues.get(name).push(line);
  }, undefined, ancestors);

  if (issues.size) {
    const knownBugs = KNOWN_ORIGINAL_BUGS.get(relNorm);
    let printedHeader = false;
    for (const [name, lines] of issues) {
      const isKnown = knownBugs && knownBugs.has(name);
      if (!printedHeader) { console.log('\n' + rel); printedHeader = true; }
      if (isKnown) {
        console.log(`  ${name}  (dòng ${[...new Set(lines)].slice(0, 8).join(', ')}) — quirk gốc đã xác minh, bỏ qua`);
      } else {
        totalIssues++;
        console.log(`  ${name}  (dòng ${[...new Set(lines)].slice(0, 8).join(', ')})`);
      }
    }
  }
}
console.log(totalIssues ? `\nTổng: ${totalIssues} tên đáng ngờ.` : 'Không phát hiện biến tự do đáng ngờ.');
