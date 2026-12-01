import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { bundleRuntimeScript, repoRoot, runRuntimeFile } from '../helpers/game-runtime.js';
import { compileRuntime } from '../../build.mjs';

describe('mobile build config', () => {
  it('biên dịch core, TAG và bản dịch độc lập cho từng đích', async () => {
    const config = JSON.parse(readFileSync(join(repoRoot, 'capacitor.config.json'), 'utf8'));
    const targets = [
      ['desktop', 'chrome158'],
      ['web', 'chrome158'],
      ['android', `chrome${config.android.minWebViewVersion}`],
    ];

    const bundles = await Promise.all(targets.map(([platform]) => compileRuntime(platform)));
    for (const [index, [platform, version]] of targets.entries()) {
      const files = bundles[index];
      const marker = `/* Đích runtime: ${platform} (${version}) */`;
      expect(Buffer.from(files['compressed/codeNw.js']).toString().split('\n')[0]).toBe(marker);
      expect(Buffer.from(files['compressed/tagUi.js']).toString().split('\n')[0]).toBe(marker);
      expect(files['i18n/languages.js']).toContain('Languages["vi"]');
    }
    expect(config.server.errorPath).toBe('webview-error.html');
  });

  it('injects the Android native input bridge and APK-style WebView viewport into the payload', () => {
    const source = readFileSync(join(repoRoot, 'tools/build-mobile.mjs'), 'utf8');

    expect(source).toContain("width=1024,initial-scale=0.5,minimum-scale=0.5,maximum-scale=0.5,user-scalable=no,viewport-fit=cover");
    expect(source).toContain('-webkit-tap-highlight-color: transparent');
    expect(source).toContain('user-select: none !important');
    expect(source).toContain('::selection');
    expect(source).toContain("src/mobile/android-native-input.js");
    expect(source).toContain('<script src="./js/android-native-input.js"></script>');
    expect(source).toContain('build mobile: Android native input bridge is not injected');
    expect(source).toContain('build mobile: mobile input proxy should not be injected');
    expect(source).not.toContain("src/mobile/mobile-input-proxy.js");
    expect(source).not.toContain("src/mobile/mobile-input-proxy.css");
    expect(source).not.toContain('<link rel="stylesheet" href="./css/mobile-input-proxy.css" />');
    expect(source).not.toContain('<script src="./js/mobile-input-proxy.js"></script>');
  });

  it('uses Android native input without a web overlay', () => {
    const source = readFileSync(join(repoRoot, 'src/mobile/android-native-input.js'), 'utf8');
    const activity = readFileSync(join(repoRoot, 'android/app/src/main/java/com/phuvinhai/techindustrytycoon/MainActivity.java'), 'utf8');

    expect(source).toContain('window.AndroidInputBridge');
    expect(source).toMatch(/bridge\.openInput\(\s*id,\s*getNativeTitle\(target\)/);
    expect(source).toContain('activeInputId = id');
    expect(source).toContain('if (now < suppressUntil || activeInputId) return');
    expect(source).toContain('if (activeInputId == id) activeInputId = null');
    expect(source).toContain('document.addEventListener("pointerdown", interceptInputEvent, true)');
    expect(source).toContain('document.addEventListener("focusin", interceptFocusEvent, true)');
    expect(source).toContain('document.addEventListener("selectstart", suppressSelectionEvent, true)');
    expect(source).toContain('document.addEventListener("contextmenu", suppressSelectionEvent, true)');
    expect(source).toContain('document.addEventListener("dblclick", suppressSelectionEvent, true)');
    expect(source).toContain('document.addEventListener("selectionchange", clearWebSelection, true)');
    expect(source).toContain('if (nowMs() < suppressUntil || activeInputId) return');
    expect(source).not.toContain('mobileInputProxy');
    expect(source).not.toContain('mobile-input-proxy-open');
    expect(source).not.toContain('document.addEventListener("focusin", interceptInputEvent, true)');
    expect(activity).toContain('addJavascriptInterface(new AndroidInputBridge(), "AndroidInputBridge")');
    expect(activity).toContain('GAME_WEBVIEW_INITIAL_SCALE = 50');
    expect(activity).toContain("width=1024, initial-scale=0.5, maximum-scale=0.5, minimum-scale=0.5, user-scalable=no, viewport-fit=cover");
    expect(activity).toContain('bridgeBuilder.addWebViewListener(new WebViewListener()');
    expect(activity).toContain('webView.setInitialScale(GAME_WEBVIEW_INITIAL_SCALE)');
    expect(activity).toContain('DOUBLE_TAP_TIMEOUT_MS = 300L');
    expect(activity).toContain('webView.setLongClickable(false)');
    expect(activity).toContain('webView.setOnLongClickListener(view -> true)');
    expect(activity).toContain('MotionEvent.ACTION_POINTER_DOWN');
    expect(activity).toContain('clearWebSelection(webView)');
    expect(activity).toContain('new AlertDialog.Builder(this)');
    expect(activity).toContain('.setPositiveButton("OK", null)');
    expect(activity).toContain('finishNativeInput(inputId, editor.getText().toString())');
    expect(activity).toContain('EditorInfo.IME_ACTION_DONE');
    expect(activity).toContain('WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_HIDDEN');
    expect(activity).not.toContain('WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE');
    expect(activity).not.toContain('editor.requestFocus();');
    expect(activity).not.toContain('imm.showSoftInput(editor, InputMethodManager.SHOW_IMPLICIT)');
    expect(activity).not.toContain('setNegativeButton');
    expect(activity).not.toContain('Button cancelButton');
  });

  it('hiển thị nút Mods trong menu chính trên Android WebView không có Node', () => {
    const sandbox = createMainMenuSandbox({ hasNode: false, isMobileWebView: true });
    runRuntimeFile(sandbox, 'src/presentation/ui/shell/main-menu.js');
    const tagMenu = bundleRuntimeScript(`
      import { installMainMenu } from './src/presentation/tag/mainmenu.js';
      installMainMenu();
    `);
    vm.runInContext(tagMenu, sandbox, { filename: 'src/presentation/tag/mainmenu.js' });
    sandbox.UI.toggleMainMenu();

    const modsButton = sandbox.__mainMenuControls.modsButton;
    expect(modsButton.visible).toBe(true);
    expect(typeof modsButton.handler).toBe('function');

    modsButton.handler();

    expect(sandbox.__events).toContain('toggleModsPanel');
    expect(sandbox.__events).toContain('fadeIn');
  });

  it('commits Android native input values back into the original game input', () => {
    const events = [];
    const attributes = {};
    const input = {
      tagName: 'INPUT',
      value: 'Tên cũ',
      defaultValue: 'Tên cũ',
      disabled: false,
      readOnly: false,
      className: '',
      ownerDocument: { documentElement: { contains: () => true } },
      getAttribute(name) {
        return attributes[name] || null;
      },
      setAttribute(name, value) {
        attributes[name] = value;
      },
      dispatchEvent(event) {
        events.push(event.type);
      },
      blur() {
        events.push('dom-blur-call');
      },
    };
    const jqueryEvents = [];
    const sandbox = vm.createContext({
      document: {
        readyState: 'complete',
        body: {},
        addEventListener() {},
        createEvent() {
          return {
            initEvent(type) {
              this.type = type;
            },
          };
        },
        querySelector() {
          return input;
        },
      },
      window: {
        PointerEvent: function PointerEvent() {},
        jQuery(target) {
          return {
            trigger(type) {
              jqueryEvents.push({ target, type });
            },
          };
        },
      },
      Date,
    });

    const source = readFileSync(join(repoRoot, 'src/mobile/android-native-input.js'), 'utf8');
    vm.runInContext(source, sandbox, { filename: 'src/mobile/android-native-input.js' });
    sandbox.window.AndroidNativeInput.finish('input-1', 'Tên mới');

    expect(input.value).toBe('Tên mới');
    expect(input.defaultValue).toBe('Tên mới');
    expect(attributes.value).toBe('Tên mới');
    expect(events).toEqual(['input', 'change', 'keyup', 'blur', 'dom-blur-call']);
    expect(jqueryEvents.map((event) => event.type)).toEqual(['input', 'change', 'keyup', 'blur']);
    expect(sandbox.window.AndroidNativeInput.isActive()).toBe(true);
  });
});

function createMainMenuSandbox({ hasNode, isMobileWebView }) {
  const events = [];
  const controls = {};
  const menu = {
    find(selector) {
      const key = selector.replace(/^\./, '');
      if (!controls[key]) controls[key] = createMainMenuControl(key);
      return controls[key];
    },
    appendTo() { return this; },
    removeClass() { return this; },
    show() { return this; },
  };
  const splash = {
    stop() { return this; },
    fadeIn() { events.push("fadeIn"); return this; },
    fadeOut() { events.push("fadeOut"); return this; },
  };
  const body = { removeClass() {}, addClass() {} };
  const floatingPanels = { click() {} };

  const sandbox = vm.createContext({
    __events: events,
    __mainMenuControls: controls,
    document: { addEventListener() {} },
    window: {
      addEventListener() {},
      close() {
        events.push('windowClose');
      },
    },
    tagMod: {},
    MOD_DIR: './tag-ui/',
    GameFlags: { RCLICK_MENU: false, ESC_MENU: false, G782: false },
    GameManager: {
      company: null,
      getGameToContinue() {
        return null;
      },
      pause() {
        events.push('pause');
      },
      resume() {
        events.push('resume');
      },
      continueGame() {
        events.push('continueGame');
      },
      startNewGame() {
        events.push('startNewGame');
      },
      saveActualGame() {
        events.push('saveActualGame');
      },
      openLoadView() {
        events.push('openLoadView');
      },
    },
    PlatformShim: {
      ISWIN8: false,
      IS_MOBILE_WEBVIEW: isMobileWebView,
      hasNode() {
        return hasNode;
      },
      getVersion() {
        return '1.7.9';
      },
    },
    Sound: {
      click() {
        events.push('click');
      },
    },
    SplashScreen: {
      isVisible() {
        return false;
      },
    },
    UI: {
      closePanels() {
        events.push('closePanels');
      },
      hideAboutBadge() {
        events.push('hideAboutBadge');
      },
      toggleHighScorePanel() {
        events.push('toggleHighScorePanel');
      },
      toggleAchievementPanel() {
        events.push('toggleAchievementPanel');
      },
      toggleSettingsPanel() {
        events.push('toggleSettingsPanel');
      },
      toggleModsPanel() {
        events.push('toggleModsPanel');
      },
      toggleHelpPanel() {
        events.push('toggleHelpPanel');
      },
      showAboutBadge() {
        events.push('showAboutBadge');
      },
    },
    $(selector) {
      if (typeof selector === 'function') return selector();
      if (selector === '#mainMenu') return menu;
      if (selector === '#splashScreen') return splash;
      if (selector === 'body') return body;
      if (selector === '#achievementsPanel, #highScorePanel') return floatingPanels;
      if (selector.startsWith('#mainMenu .')) return menu.find(selector.slice('#mainMenu '.length));
      throw new Error(`Selector chưa được hỗ trợ trong test: ${selector}`);
    },
  });

  sandbox.window.window = sandbox.window;
  sandbox.window.document = sandbox.document;
  sandbox.window.$ = sandbox.$;
  return sandbox;
}

function createMainMenuControl(name) {
  return {
    name,
    disabled: false,
    handler: null,
    textValue: '',
    visible: null,
    addClass(className) {
      if (className === 'disabled') this.disabled = true;
      return this;
    },
    removeClass(className) {
      if (className === 'disabled') this.disabled = false;
      return this;
    },
    clickExclOnce(handler) {
      this.handler = typeof handler === 'function' ? handler : null;
      return this;
    },
    prepend() { return this; },
    off() { this.handler = null; return this; },
    on(_event, handler) { this.handler = handler; return this; },
    hide() {
      this.visible = false;
      return this;
    },
    show() {
      this.visible = true;
      return this;
    },
    text(value) {
      this.textValue = value;
      return this;
    },
  };
}
