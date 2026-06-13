import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

export const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

export function createGameSandbox(extraGlobals = {}) {
  const sandbox = {
    console,
    GameFlags: { ghg6: false },
    PlatformShim: { ISLOWRES: false, toStaticHtml: (html) => html, execUnsafeLocalFunction: (fn) => fn() },
    Languages: {},
    Logger: { LogInfo() {}, LogWarning() {}, LogError() {} },
    GameManager: {},
    DataStore: { settings: {}, getValue() {}, setValue() {}, saveSettings() {} },
    $: createJQueryStub(),
    jQuery: null,
    ...extraGlobals,
  };
  sandbox.jQuery = sandbox.$;
  vm.createContext(sandbox);
  vm.runInContext(
    [
      'String.prototype.localize = function() { return String(this); };',
      'String.prototype.format = function() {',
      '  var args = arguments;',
      '  return this.replace(/{(\\d+)}/g, function(match, index) {',
      '    return typeof args[index] != "undefined" ? args[index] : match;',
      '  });',
      '};',
      'String.prototype.log = function() {};',
      'Number.prototype.clamp = function(min, max) { return Math.min(Math.max(this, min), max); };',
      'Array.prototype.weakIndexOf = function(value) {',
      '  for (var i = 0; i < this.length; i++) if (this[i] == value) return i;',
      '  return -1;',
      '};',
      'Array.prototype.pickRandom = function(randomSource) {',
      '  randomSource = !randomSource && GameManager.company ? GameManager.company.getRandom() : randomSource ? randomSource.random() : Math.random();',
      '  return this[Math.min(this.length - 1, Math.floor(randomSource * this.length))];',
      '};',
      'Array.prototype.shuffle = function(randomSource) {',
      '  if (this.length <= 1) return this.slice();',
      '  for (var indices = [], i = 0; i < this.length; i++) indices.push(i);',
      '  for (var result = [], i = 0; i < this.length; i++) {',
      '    var pickedIndex = indices.pickRandom(randomSource);',
      '    indices.remove(pickedIndex);',
      '    result.push(this[pickedIndex]);',
      '  }',
      '  return result;',
      '};',
      'Array.prototype.first = function(predicate) {',
      '  if (!predicate) return this.length ? this[0] : null;',
      '  for (var i = 0; i < this.length; i++) if (predicate(this[i])) return this[i];',
      '  return null;',
      '};',
      'Array.prototype.last = function(predicate) {',
      '  if (!predicate) return this.length ? this[this.length - 1] : null;',
      '  for (var i = this.length - 1; 0 <= i; i--) if (predicate(this[i])) return this[i];',
      '  return null;',
      '};',
      'Array.prototype.sum = function(selector) {',
      '  for (var total = 0, i = 0; i < this.length; i++) total += selector ? selector(this[i]) : this[i];',
      '  return total;',
      '};',
      'Array.prototype.average = function(selector) { return this.length ? this.sum(selector) / this.length : 0; };',
      'Array.prototype.count = function(predicate) { return predicate ? this.filter(predicate).length : this.length; };',
      'Array.prototype.max = function(selector) {',
      '  for (var best = NaN, i = 0; i < this.length; i++) {',
      '    var value = selector ? selector(this[i]) : this[i];',
      '    if (isNaN(best) || value > best) best = value;',
      '  }',
      '  return best;',
      '};',
      'Array.prototype.min = function(selector) {',
      '  for (var best = NaN, i = 0; i < this.length; i++) {',
      '    var value = selector ? selector(this[i]) : this[i];',
      '    if (isNaN(best) || value < best) best = value;',
      '  }',
      '  return best;',
      '};',
      'Array.prototype.addRange = function(items) { for (var i = 0; items && i < items.length; i++) this.push(items[i]); };',
      'Array.prototype.insertAt = function(index, item) { this.splice(index, 0, item); };',
      'Array.prototype.except = function(excluded) { return this.filter(function(item) { return excluded.indexOf(item) === -1; }); };',
      'Array.prototype.skip = function(count) { return this.length < count ? [] : this.slice(count, this.length); };',
      'Array.prototype.remove = function(item) {',
      '  item = this.indexOf(item);',
      '  if (0 > item) return this;',
      '  this.splice(item, 1);',
      '};',
      'function MersenneTwister(seed) { this.seed = seed || 1; }',
      'MersenneTwister.prototype.random = function() {',
      '  this.seed = (this.seed * 1664525 + 1013904223) >>> 0;',
      '  return this.seed / 4294967296;',
      '};',
      'MersenneTwister.prototype.randomSign = function() { return Math.floor(2 * this.random()) === 0 ? -1 : 1; };',
      'Math.randomSign = function() { return GameManager.company && GameManager.company.getRandom ? (Math.floor(2 * GameManager.company.getRandom()) === 0 ? -1 : 1) : (Math.floor(2 * Math.random()) === 0 ? -1 : 1); };',
      'Math.roundToDecimals = function(value, decimals) { return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals); };',
    ].join('\n'),
    sandbox
  );
  return sandbox;
}

export function loadRefactorRuntime(paths, extraGlobals = {}) {
  const sandbox = createGameSandbox(extraGlobals);
  for (const relPath of paths) {
    vm.runInContext(readFileSync(join(repoRoot, relPath), 'utf8'), sandbox, { filename: relPath });
  }
  return sandbox;
}

export function loadMonolithRuntime(moduleNames, extraGlobals = {}) {
  const sandbox = createGameSandbox(extraGlobals);
  // Monolith gốc vẫn gọi global GDT. Shim này chỉ dùng trong test parity
  // để đối chiếu hành vi lịch sử; runtime refactor không nhận lại global GDT.
  if (!sandbox.GDT && sandbox.TechTycoon) sandbox.GDT = sandbox.TechTycoon;
  const source = readFileSync(join(repoRoot, 'src/_monolith/beautified.js'), 'utf8');
  for (const moduleName of moduleNames) {
    vm.runInContext(extractMonolithModule(source, moduleName), sandbox, {
      filename: `src/_monolith/beautified.js#${moduleName}`,
    });
  }
  return sandbox;
}

export function getRuntimePair({ refactorPaths, monolithModules, extraGlobals }) {
  return [
    { name: 'refactor', ctx: loadRefactorRuntime(refactorPaths, extraGlobals) },
    { name: 'monolith', ctx: loadMonolithRuntime(monolithModules, extraGlobals) },
  ];
}

export function extractMonolithModule(source, moduleName) {
  const startRe = new RegExp(`(?:^|\\n)var ${escapeRegExp(moduleName)}\\b`);
  const startMatch = startRe.exec(source);
  if (!startMatch) throw new Error(`Cannot find monolith module ${moduleName}`);
  const start = startMatch.index + (startMatch[0].startsWith('\n') ? 1 : 0);
  const nextMatch = /\nvar [A-Za-z_$][\w$]*\b/g;
  nextMatch.lastIndex = start + 1;
  let match;
  while ((match = nextMatch.exec(source))) {
    const candidate = match.index + 1;
    if (candidate > start) return source.slice(start, candidate);
  }
  return source.slice(start);
}

function createJQueryStub() {
  function jquery() {
    return Object.create(jquery.fn);
  }
  jquery.fn = jquery.prototype = {
    length: 0,
    extend(obj) {
      Object.assign(jquery.fn, obj);
      return jquery.fn;
    },
    html(value) {
      return value === undefined ? '' : this;
    },
    text(value) {
      return value === undefined ? '' : this;
    },
    find() {
      return this;
    },
    val(value) {
      return value === undefined ? '' : this;
    },
    change() {
      return this;
    },
  };
  jquery.extend = function (target, ...sources) {
    return Object.assign(target, ...sources);
  };
  return jquery;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
