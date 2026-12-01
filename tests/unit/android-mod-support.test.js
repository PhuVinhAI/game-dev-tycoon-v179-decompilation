import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { repoRoot } from '../helpers/game-runtime.js';

describe('Android mod support', () => {
  it('loads enabled mods from the public Android mods folder through the native bridge', () => {
    const sandbox = createAndroidModSandbox({
      enabledMods: ['test-mod'],
      mods: [
        {
          id: 'test-mod',
          name: 'Test Mod',
          version: '1.0.0',
          author: 'Tester',
          description: 'Android test mod',
          main: './main.js',
          image: 'image.png',
          folder: '/sdcard/Tech Industry Tycoon/mods/TestMod',
        },
      ],
    });

    loadScript(sandbox, 'game/js/TechTycoon.js');
    loadScript(sandbox, 'game/js/modSupport.js');
    sandbox.ModSupport.init();

    expect(sandbox.ModSupport.availableMods).toHaveLength(1);
    expect(sandbox.ModSupport.availableMods[0].active).toBe(true);
    expect(sandbox.ModSupport.currentMods).toEqual(['test-mod']);
    expect(sandbox.__createdScripts).toHaveLength(1);
    expect(sandbox.__createdScripts[0].text).toContain('android test mod loaded');
    expect(sandbox.__createdScripts[0].attributes['data-android-mod-dir']).toBe('/sdcard/Tech Industry Tycoon/mods/TestMod');
    expect(sandbox.__stored.enabledMods).toBe(JSON.stringify(['test-mod']));
  });

  it('resolves Android mod child scripts relative to the currently executing mod script', () => {
    const sandbox = createAndroidModSandbox({ enabledMods: [], mods: [] });

    loadScript(sandbox, 'game/js/TechTycoon.js');
    sandbox.document.currentScript = {
      getAttribute(name) {
        return name === 'data-android-mod-dir' ? '/sdcard/Tech Industry Tycoon/mods/CheatMod' : null;
      },
    };

    sandbox.TechTycoon.loadJs(['source/source.js']);

    expect(sandbox.__createdScripts).toHaveLength(1);
    expect(sandbox.__readFiles).toEqual(['/sdcard/Tech Industry Tycoon/mods/CheatMod/source/source.js']);
    expect(sandbox.__createdScripts[0].attributes['data-android-mod-dir']).toBe('/sdcard/Tech Industry Tycoon/mods/CheatMod/source');
    expect(vm.runInContext('typeof normalizePath', sandbox)).toBe('undefined');
    expect(vm.runInContext('typeof getSubscribers', sandbox)).toBe('undefined');
  });

  it('provides Android WebView shims for common Node/NW calls used by mods without opening external URLs', () => {
    const sandbox = createAndroidModSandbox({
      enabledMods: [],
      mods: [],
      scriptSources: {
        '/sdcard/Tech Industry Tycoon/mods/TAG_Mod/Main.js': [
          'var fs = require("fs");',
          'var nw = require("nw.gui");',
          'window.__modText = fs.readFileSync("/sdcard/Tech Industry Tycoon/mods/TAG_Mod/translations/tagmod-translations.json");',
          'window.__openExternalResult = nw.Shell.openExternal("ignored");',
        ].join('\n'),
        '/sdcard/Tech Industry Tycoon/mods/TAG_Mod/translations/tagmod-translations.json': '{"ok":true}',
      },
    });

    loadScript(sandbox, 'game/js/TechTycoon.js');
    sandbox.TechTycoon.loadJs(['/sdcard/Tech Industry Tycoon/mods/TAG_Mod/Main.js']);

    expect(sandbox.window.__modText).toBe('{"ok":true}');
    expect(sandbox.window.__openExternalResult).toBe(false);
    expect(sandbox.__openedUrls).toEqual([]);
  });

  it('reports Android all-files permission before scanning public mods', () => {
    const sandbox = createAndroidModSandbox({
      enabledMods: ['test-mod'],
      mods: [],
      needsPermission: true,
    });

    loadScript(sandbox, 'game/js/TechTycoon.js');
    loadScript(sandbox, 'game/js/modSupport.js');
    sandbox.ModSupport.init();

    expect(sandbox.ModSupport.androidModsNeedPermission).toBe(true);
    expect(sandbox.ModSupport.androidModsRoot).toBe('/sdcard/Tech Industry Tycoon/mods');
    expect(sandbox.ModSupport.availableMods).toEqual([]);
    expect(sandbox.ModSupport.currentMods).toEqual([]);
    expect(sandbox.__createdScripts).toEqual([]);
  });
});

function loadScript(sandbox, relPath) {
  vm.runInContext(readFileSync(join(repoRoot, relPath), 'utf8'), sandbox, { filename: relPath });
}

function createAndroidModSandbox({ enabledMods, mods, needsPermission = false, scriptSources = {} }) {
  const createdScripts = [];
  const readFiles = [];
  const openedUrls = [];
  const stored = { enabledMods: JSON.stringify(enabledMods) };
  const head = {
    appendChild(script) {
      createdScripts.push(script);
      if (script.text) vm.runInContext(script.text, sandbox, { filename: 'android-mod-inline.js' });
    },
  };
  const document = {
    currentScript: null,
    head,
    createElement(tagName) {
      const element = {
          tagName,
          attributes: {},
          text: '',
          setAttribute(name, value) {
            this.attributes[name] = value;
          },
      };
      return element;
    },
  };

  const sandbox = vm.createContext({
    __createdScripts: createdScripts,
    __readFiles: readFiles,
    __openedUrls: openedUrls,
    __stored: stored,
    console,
    window: {
      AndroidModBridge: {
        listMods() {
          return JSON.stringify({ root: '/sdcard/Tech Industry Tycoon/mods', mods, needsPermission });
        },
        fileExists() {
          return true;
        },
        toFileUrl(path) {
          return path.startsWith('file://') ? path : `file://${path}`;
        },
        readTextFile(path) {
          readFiles.push(path);
          return scriptSources[path] || 'console.log("android test mod loaded");';
        },
      },
    },
    document,
    PlatformShim: {
      ISWIN8: false,
      IS_MOBILE_WEBVIEW: true,
      hasNode() {
        return false;
      },
    },
    DataStore: {
      getValue(key) {
        return stored[key];
      },
      setValue(key, value) {
        stored[key] = value;
      },
    },
    GameManager: { company: { mods: [] } },
    Logger: { LogModError() {}, LogWarning() {} },
  });
  sandbox.window.window = sandbox.window;
  sandbox.window.document = document;
  sandbox.window.jQuery = undefined;
  sandbox.window.$ = undefined;
  sandbox.window.AndroidModBridge = sandbox.window.AndroidModBridge;
  sandbox.window.PlatformShim = sandbox.PlatformShim;
  sandbox.window.Logger = sandbox.Logger;
  sandbox.window.TechTycoon = undefined;
  sandbox.AndroidModBridge = sandbox.window.AndroidModBridge;
  sandbox.require = undefined;
  vm.runInContext(
    [
      'String.prototype.format = function() {',
      '  var args = arguments;',
      '  return this.replace(/{(\\d+)}/g, function(match, index) {',
      '    return typeof args[index] != "undefined" ? args[index] : match;',
      '  });',
      '};',
      'String.prototype.localize = function() { return String(this); };',
      'String.prototype.replaceAll = function(search, replacement) { return this.split(search).join(replacement); };',
      'Array.prototype.first = function(predicate) {',
      '  if (!predicate) return this.length ? this[0] : null;',
      '  for (var i = 0; i < this.length; i++) if (predicate(this[i])) return this[i];',
      '  return null;',
      '};',
      'Array.prototype.remove = function(item) {',
      '  var index = this.indexOf(item);',
      '  if (0 <= index) this.splice(index, 1);',
      '  return this;',
      '};',
      'Array.prototype.insertAt = function(index, item) { this.splice(index, 0, item); };',
    ].join('\n'),
    sandbox
  );
  return sandbox;
}
