/**
 * PlatformShim — NW.js / Win8 abstraction layer.
 */
var PlatformShim = {};
(function () {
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
    browserShim.xhr = function (opts, ok, fail) {
      ok();
    };
    browserShim.alert = function (msg, title) {
      alert(msg);
    };
  })();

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
      url = new Windows.Foundation.Uri(url);
      Windows.System.Launcher.launchUriAsync(url).done();
    };
  })();

  var isWin8 = !1;
  try {
    isWin8 = void 0 != MSApp;
  } catch (e) {
    Logger.LogInfo('hasMSapp check failed', e);
  }

  if (isWin8) {
    PlatformShim = win8Shim;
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
    window.ondragover = function (e) {
      e.preventDefault();
      return !1;
    };
    window.ondrop = function (e) {
      e.preventDefault();
      return !1;
    };
    window.onerror = function (msg, url, line, col, err) {
      Logger.LogError(
        'Unexpected error. You might have to restart the game.'.localize() +
          '\n{0}'.format(msg),
        null,
        err
      );
    };
    PlatformShim.openUrlExternal = function (url) {
      require('nw.gui').Shell.openExternal(url);
    };
    PlatformShim.toggleFullscreen = function () {
      var win = require('nw.gui').Window.get();
      win.toggleFullscreen();
      return win.isFullscreen;
    };
    PlatformShim.getVersion = function () {
      return 'undefined' != typeof UpdateChecker ? UpdateChecker.VERSION : '{VERSION}';
    };
    PlatformShim.restartApp = function () {
      require('nw.gui').Window.get().reload(3);
    };
    PlatformShim.terminateApp = function () {
      require('nw.gui').App.closeAllWindows();
    };
    PlatformShim.getScriptFile = function (resolvePath) {
      var src = document.currentScript ? unescape(document.currentScript.src) : '';
      if ('' === src) return '';
      var path = require('path');
      (path ? path.dirname(process.execPath) : '').replaceAll('\\', '/');
      src = src.replaceAll('../', '').replaceAll('..\\', '');
      if ('file:///' == src.substring(0, 8)) {
        src = src.substring(8);
      }
      return !0 === resolvePath ? (path ? path.resolve(src) : '') : src;
    };
    PlatformShim.getScriptPath = function (resolvePath) {
      var file = PlatformShim.getScriptFile(resolvePath);
      return file && 0 <= file.lastIndexOf('/')
        ? file.substr(0, file.lastIndexOf('/'))
        : file;
    };
  }

  PlatformShim.getFullVersionString = function () {
    var ver = PlatformShim.getVersion();
    var suffix = '';
    if (PlatformShim.ISWIN8) suffix += '-winstore';
    if (GameFlags.ARM_VERSION) suffix += '-arm';
    suffix = GameFlags.IS_STEAM ? suffix + '-steam' : suffix + '-standalone';
    return '{0}{1}{2}'.format(ver, suffix, GameFlags.ghg6 ? '-debug' : '');
  };
})();
