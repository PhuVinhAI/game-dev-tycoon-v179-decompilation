import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { repoRoot } from '../helpers/game-runtime.js';

describe('mobile build config', () => {
  it('injects the Android native input bridge and smaller viewport into the payload', () => {
    const source = readFileSync(join(repoRoot, 'tools/build-mobile.mjs'), 'utf8');

    expect(source).toContain("width=1440,minimum-scale=0.25,maximum-scale=1.0,user-scalable=no,viewport-fit=cover");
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
    const activity = readFileSync(join(repoRoot, 'android/app/src/main/java/com/phuvinhai/gdtcore/MainActivity.java'), 'utf8');

    expect(source).toContain('window.AndroidInputBridge');
    expect(source).toContain('bridge.openInput(id, getNativeTitle(target)');
    expect(source).toContain('activeInputId = id');
    expect(source).toContain('if (now < suppressUntil || activeInputId) return');
    expect(source).toContain('if (activeInputId == id) activeInputId = null');
    expect(source).toContain('document.addEventListener("pointerdown", interceptInputEvent, !0)');
    expect(source).toContain('document.addEventListener("focusin", interceptFocusEvent, !0)');
    expect(source).toContain('if (nowMs() < suppressUntil || activeInputId) return');
    expect(source).not.toContain('mobileInputProxy');
    expect(source).not.toContain('mobile-input-proxy-open');
    expect(source).not.toContain('document.addEventListener("focusin", interceptInputEvent, !0)');
    expect(activity).toContain('addJavascriptInterface(new AndroidInputBridge(), "AndroidInputBridge")');
    expect(activity).toContain('new AlertDialog.Builder(this)');
    expect(activity).toContain('.setPositiveButton("OK", null)');
    expect(activity).toContain('finishNativeInput(inputId, editor.getText().toString())');
    expect(activity).toContain('EditorInfo.IME_ACTION_DONE');
    expect(activity).not.toContain('setNegativeButton');
    expect(activity).not.toContain('Button cancelButton');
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
