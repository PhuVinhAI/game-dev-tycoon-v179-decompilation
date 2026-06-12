/**
 * core/platform-shim.js — Lớp trừu tượng nền tảng: NW.js (desktop) vs Windows 8 (WinJS).
 * Định nghĩa global: PlatformShim (được gán = browserShim hoặc win8Shim ngay lúc nạp).
 * Cung cấp: alert, xhr, mở URL ngoài, fullscreen, version, restart/terminate app,
 * đường dẫn script đang chạy, và handler lỗi toàn cục cho từng nền tảng.
 */
var PlatformShim = {};
(function () {
  function hasNodeRuntime() {
    return (
      'function' == typeof require &&
      'undefined' != typeof process &&
      process &&
      process.versions &&
      process.versions.node
    );
  }

  // Shim cho NW.js / trình duyệt thường
  var browserShim = {};
  (function () {
    browserShim.execUnsafeLocalFunction = function (fn) {
      fn();
    };
    browserShim.toStaticHtml = function (html) {
      return html;
    };
    browserShim.getUserName = function () {
      return 'Player'.localize();
    };
    browserShim.goToReviewPage = function () {};
    // Quirk gốc: xhr bản desktop là hàm giả — không request gì, gọi ok() ngay lập tức
    browserShim.xhr = function (opts, ok, fail) {
      ok();
    };
    // Quirk gốc: alert() của trình duyệt không có tiêu đề — tham số title bị bỏ qua
    browserShim.alert = function (msg, title) {
      alert(msg);
    };
  })();

  // Shim cho Windows 8 (WinJS / WinRT)
  var win8Shim = {};
  (function () {
    win8Shim.execUnsafeLocalFunction = function (fn) {
      MSApp.execUnsafeLocalFunction(fn);
    };
    win8Shim.toStaticHtml = function (html) {
      return toStaticHTML(html);
    };
    win8Shim.getUserName = function () {
      return WindowsIntegration.getUserName();
    };
    win8Shim.goToReviewPage = function () {
      WindowsIntegration.goToReviewPage();
    };
    win8Shim.xhr = function (opts, ok, fail) {
      WinJS.xhr(opts).done(ok, fail);
    };
    win8Shim.alert = function (msg, title) {
      new Windows.UI.Popups.MessageDialog(msg, title).showAsync();
    };
    win8Shim.ISWIN8 = !0;
    win8Shim.ISLOWRES = GameFlags.IS_LOW_RES;
    win8Shim.getVersion = function () {
      var v = Windows.ApplicationModel.Package.current.id.version;
      return [v.major, v.minor, v.build, v.revision].join('.');
    };
    win8Shim.openUrlExternal = function (url) {
      url = new Windows.Foundation.Uri(url); // tái sử dụng biến: chuỗi -> Uri (quirk gốc)
      Windows.System.Launcher.launchUriAsync(url).done();
    };
  })();

  // Phát hiện môi trường: MSApp chỉ tồn tại trong WinJS, ngoài đó sẽ throw ReferenceError
  var isWin8 = !1;
  try {
    isWin8 = void 0 != MSApp;
  } catch (e) {
    Logger.LogInfo('hasMSapp check failed', e);
  }

  if (isWin8) {
    PlatformShim = win8Shim;
    // Handler lỗi toàn cục WinJS: report về server + alert cho người chơi
    WinJS.Application.onerror = function (ev) {
      if ('error' == ev.type) {
        if (ev.detail.stack) {
          ErrorReporting.report(ev.detail);
          PlatformShim.alert(
            'Unexpected error. You might have to restart the game.'.localize() +
              '\n{0}'.format(ev.detail.message),
            'Unexpected error'.localize()
          );
        } else {
          var msg = ev.detail.errorMessage;
          var line = ev.detail.errorLine;
          var url = ev.detail.errorUrl;
          ErrorReporting.report('{0}-{1}-{2}'.format(msg, url, line));
          PlatformShim.alert(
            'Unexpected error. You might have to restart the game.'.localize() +
              '\n{0}-{1}-{2}'.format(msg, url, line),
            'Unexpected error'.localize()
          );
        }
        return !0;
      }
    };
  } else {
    PlatformShim = browserShim;
    // NW.js: chặn kéo-thả file vào cửa sổ game
    window.ondragover = function (e) {
      e.preventDefault();
      return !1;
    };
    window.ondrop = function (e) {
      e.preventDefault();
      return !1;
    };
    // Lỗi toàn cục trên desktop chỉ log qua Logger (Logger tự lo việc report/hiển thị)
    window.onerror = function (msg, url, line, col, err) {
      Logger.LogError(
        'Unexpected error. You might have to restart the game.'.localize() +
          '\n{0}'.format(msg),
        null,
        err
      );
    };
    PlatformShim.openUrlExternal = function (url) {
      if (hasNodeRuntime()) {
        require('nw.gui').Shell.openExternal(url);
        return;
      }
      window.open(url, '_blank');
    };
    // Bật/tắt fullscreen, trả về trạng thái sau khi đổi
    PlatformShim.toggleFullscreen = function () {
      if (!hasNodeRuntime()) return !1;
      var win = require('nw.gui').Window.get();
      win.toggleFullscreen();
      return win.isFullscreen;
    };
    // '{VERSION}' là placeholder khi UpdateChecker chưa nạp
    PlatformShim.getVersion = function () {
      return 'undefined' != typeof UpdateChecker ? UpdateChecker.VERSION : '{VERSION}';
    };
    PlatformShim.restartApp = function () {
      if (!hasNodeRuntime()) {
        window.location.reload();
        return;
      }
      require('nw.gui').Window.get().reload(3);
    };
    PlatformShim.terminateApp = function () {
      if (!hasNodeRuntime()) return;
      require('nw.gui').App.closeAllWindows();
    };
    // Đường dẫn file script đang chạy (bỏ tiền tố file:/// và các "../")
    PlatformShim.getScriptFile = function (resolvePath) {
      var src = document.currentScript ? unescape(document.currentScript.src) : '';
      if ('' === src) return '';
      var path = hasNodeRuntime() ? require('path') : null;
      // Quirk gốc: biểu thức dưới tính xong rồi vứt kết quả (dead code)
      (path && 'undefined' != typeof process ? path.dirname(process.execPath) : '').replaceAll('\\', '/');
      src = src.replaceAll('../', '').replaceAll('..\\', '');
      if ('file:///' == src.substring(0, 8)) {
        src = src.substring(8);
      }
      return !0 === resolvePath ? (path ? path.resolve(src) : '') : src;
    };
    // Thư mục chứa script đang chạy
    PlatformShim.getScriptPath = function (resolvePath) {
      var file = PlatformShim.getScriptFile(resolvePath);
      return file && 0 <= file.lastIndexOf('/')
        ? file.substr(0, file.lastIndexOf('/'))
        : file;
    };
  }

  PlatformShim.hasNode = hasNodeRuntime;
  PlatformShim.IS_MOBILE_WEBVIEW = !PlatformShim.ISWIN8 && !hasNodeRuntime() && /Android/i.test(navigator.userAgent || '');
  PlatformShim.isTouchCapable = function () {
    return !!(
      (PlatformShim.ISWIN8 &&
        'undefined' != typeof WindowsIntegration &&
        WindowsIntegration &&
        WindowsIntegration.isTouchCapable) ||
      ('undefined' != typeof window && 'ontouchstart' in window) ||
      ('undefined' != typeof navigator && navigator.maxTouchPoints && 0 < navigator.maxTouchPoints)
    );
  };

  // Chuỗi version đầy đủ: <ver>[-winstore][-arm](-steam|-standalone)[-debug]
  PlatformShim.getFullVersionString = function () {
    var ver = PlatformShim.getVersion();
    var suffix = '';
    if (PlatformShim.ISWIN8) suffix += '-winstore';
    if (GameFlags.ARM_VERSION) suffix += '-arm';
    suffix = GameFlags.IS_STEAM ? suffix + '-steam' : suffix + '-standalone';
    return '{0}{1}{2}'.format(ver, suffix, GameFlags.ghg6 ? '-debug' : '');
  };
})();
