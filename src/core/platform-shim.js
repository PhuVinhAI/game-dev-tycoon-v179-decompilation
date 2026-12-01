/**
 * core/platform-shim.js — Lớp trừu tượng nền tảng cho bản local NW.js/browser.
 * Định nghĩa global: PlatformShim (được gán = browserShim hoặc win8Shim ngay lúc nạp).
 * Cung cấp: alert, xhr, mở URL ngoài, fullscreen, version, restart/terminate app,
 * đường dẫn script đang chạy, và handler lỗi toàn cục cho từng nền tảng.
 */

import { Logger } from "./logger.js";
import { RuntimeEnv } from "../platform/runtime-env.js";
import { NwAdapter } from "../platform/nw-adapter.js";
import { GameFlags } from "../boot/game-flags.js";
import { publishRuntime } from "../runtime/compatibility.js";

let PlatformShim = {};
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

  function normalizeAppRootPath(dir) {
    return dir.replaceAll("\\", "/");
  }

  function resolveMacAppRoot(execDir) {
    let searchString = "/Contents/Frameworks/node-webkit";
    if (-1 < execDir.lastIndexOf(searchString)) {
      return execDir.substr(0, execDir.lastIndexOf(searchString)) + "/Contents/Resources/app.nw";
    }
    searchString = "/Contents/Frameworks/nwjs Framework.framework";
    if (-1 < execDir.lastIndexOf(searchString)) {
      return execDir.substr(0, execDir.lastIndexOf(searchString)) + "/Contents/Resources/app.nw";
    }
    return execDir;
  }

  function isLikelyAppRoot(dir) {
    if (!hasNodeRuntime()) return false;
    const path = require("path");
    const fs = require("fs");
    return (
      fs.existsSync(path.join(dir, "package.json")) &&
      fs.existsSync(path.join(dir, "defaultBrowser.html"))
    );
  }

  const browserShim = {};
  (function () {
    browserShim.execUnsafeLocalFunction = function (fn) {
      fn();
    };
    browserShim.toStaticHtml = function (html) {
      return html;
    };
    browserShim.getUserName = function () {
      return "Player".localize();
    };
    browserShim.goToReviewPage = function () {};
    browserShim.xhr = function (opts, ok, fail) {
      fail && fail();
    };
    // Quirk gốc: alert() của trình duyệt không có tiêu đề — tham số title bị bỏ qua
    browserShim.alert = function (msg, title) {
      alert(msg);
    };
  })();
  PlatformShim = browserShim;
  // NW.js: chặn kéo-thả file vào cửa sổ game
  window.ondragover = function (e) {
    e.preventDefault();
    return false;
  };
  window.ondrop = function (e) {
    e.preventDefault();
    return false;
  };
  // Lỗi toàn cục trên desktop chỉ log qua Logger (Logger tự lo việc report/hiển thị)
  window.onerror = function (msg, url, line, col, err) {
    Logger.LogError(
      "Unexpected error. You might have to restart the game.".localize() + "\n{0}".format(msg),
      null,
      err
    );
  };
  PlatformShim.openUrlExternal = function (url) {
    if (RuntimeEnv.isDesktopNw && RuntimeEnv.isDesktopNw() && NwAdapter.isAvailable()) {
      NwAdapter.openExternal(url);
    }
  };
  // Bật/tắt fullscreen, trả về trạng thái sau khi đổi
  PlatformShim.toggleFullscreen = function () {
    if (RuntimeEnv.isDesktopNw && RuntimeEnv.isDesktopNw() && NwAdapter.isAvailable()) {
      return NwAdapter.toggleFullscreen();
    }
    return false;
  };
  PlatformShim.getVersion = function () {
    return "1.7.9";
  };
  PlatformShim.restartApp = function () {
    NwAdapter.reloadApp(3);
  };
  PlatformShim.terminateApp = function () {
    if (RuntimeEnv.isDesktopNw && RuntimeEnv.isDesktopNw()) {
      NwAdapter.closeAllWindows();
    }
  };
  // Đường dẫn file script đang chạy (bỏ tiền tố file:/// và các "../")
  PlatformShim.getScriptFile = function (resolvePath) {
    let src = document.currentScript ? unescape(document.currentScript.src) : "";
    if ("" === src) return "";
    const path = hasNodeRuntime() ? require("path") : null;
    // Quirk gốc: biểu thức dưới tính xong rồi vứt kết quả (dead code)
    (path && "undefined" != typeof process ? path.dirname(process.execPath) : "").replaceAll("\\", "/");
    src = src.replaceAll("../", "").replaceAll("..\\", "");
    if ("file:///" == src.substring(0, 8)) {
      src = src.substring(8);
    }
    return true === resolvePath ? (path ? path.resolve(src) : "") : src;
  };
  // Thư mục chứa script đang chạy
  PlatformShim.getScriptPath = function (resolvePath) {
    const file = PlatformShim.getScriptFile(resolvePath);
    return file && 0 <= file.lastIndexOf("/") ? file.substr(0, file.lastIndexOf("/")) : file;
  };
  // Thư mục gốc app NW: bản ship (nw.exe cạnh package.json) hoặc dev (cwd = game/).
  PlatformShim.getAppRoot = function () {
    if (!hasNodeRuntime()) return "";
    const path = require("path");
    const execDir = normalizeAppRootPath(resolveMacAppRoot(path.dirname(process.execPath)));
    const cwd = normalizeAppRootPath(process.cwd());
    if (isLikelyAppRoot(cwd)) return cwd;
    if (isLikelyAppRoot(execDir)) return execDir;
    return execDir;
  };

  PlatformShim.hasNode = hasNodeRuntime;
  PlatformShim.ISWIN8 = false;
  PlatformShim.ISLOWRES = GameFlags.IS_LOW_RES;
  PlatformShim.IS_MOBILE_WEBVIEW =
    RuntimeEnv.isAndroid && RuntimeEnv.isAndroid()
      ? true
      : !hasNodeRuntime() && /Android/i.test(navigator.userAgent || "");
  PlatformShim.isTouchCapable = function () {
    return !!(
      ("undefined" != typeof window && "ontouchstart" in window) ||
      ("undefined" != typeof navigator && navigator.maxTouchPoints && 0 < navigator.maxTouchPoints)
    );
  };

  // Chuỗi version đầy đủ cho bản local.
  PlatformShim.getFullVersionString = function () {
    const ver = PlatformShim.getVersion();
    let suffix = "";
    if (GameFlags.ARM_VERSION) suffix += "-arm";
    suffix = suffix + "-standalone";
    return "{0}{1}{2}".format(ver, suffix, GameFlags.ghg6 ? "-debug" : "");
  };
})();

publishRuntime({
  get PlatformShim() {
    return PlatformShim;
  },
  set PlatformShim(value) {
    PlatformShim = value;
  },
});

export { PlatformShim };
