/**
 * RuntimeEnv — phát hiện môi trường chạy: desktop NW.js, web tĩnh, Android WebView.
 * Global: `RuntimeEnv`.
 */

import { publishRuntime } from "../runtime/compatibility.js";

let RuntimeEnv = {};
(function () {
  function hasNodeRuntime() {
    return (
      "function" == typeof require &&
      "undefined" != typeof process &&
      process &&
      process.versions &&
      process.versions.node
    );
  }

  function isNwDesktop() {
    return !!(hasNodeRuntime() && process.versions && process.versions.nw);
  }

  function isCapacitorNative() {
    return !!(
      "undefined" != typeof window &&
      window.Capacitor &&
      "function" == typeof window.Capacitor.isNativePlatform &&
      window.Capacitor.isNativePlatform()
    );
  }

  function isAndroidUserAgent() {
    return /Android/i.test(("undefined" != typeof navigator && navigator.userAgent) || "");
  }

  RuntimeEnv.getKind = function () {
    if (isNwDesktop()) return "desktop-nw";
    if (isCapacitorNative() || isAndroidUserAgent()) return "android";
    return "web";
  };

  RuntimeEnv.isDesktopNw = function () {
    return "desktop-nw" === RuntimeEnv.getKind();
  };

  RuntimeEnv.isWeb = function () {
    return "web" === RuntimeEnv.getKind();
  };

  RuntimeEnv.isAndroid = function () {
    return "android" === RuntimeEnv.getKind();
  };

  RuntimeEnv.hasNode = hasNodeRuntime;
})();

publishRuntime({
  get RuntimeEnv() {
    return RuntimeEnv;
  },
  set RuntimeEnv(value) {
    RuntimeEnv = value;
  },
});

export { RuntimeEnv };
