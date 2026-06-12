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
      'Number.prototype.clamp = function(min, max) { return Math.min(Math.max(this, min), max); };',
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
      'Array.prototype.addRange = function(items) { for (var i = 0; items && i < items.length; i++) this.push(items[i]); };',
      'Array.prototype.except = function(excluded) { return this.filter(function(item) { return excluded.indexOf(item) === -1; }); };',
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
