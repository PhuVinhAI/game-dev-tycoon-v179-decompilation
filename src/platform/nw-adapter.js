/**
 * NwAdapter — bọc API NW.js desktop-only, tránh gọi trực tiếp require("nw.gui") rải rác.
 * Global: `NwAdapter`.
 */
var NwAdapter = {};
(function () {
  var guiModule = null;
  var guiUnavailable = !1;

  function getGui() {
    if (guiUnavailable) return null;
    if (guiModule) return guiModule;
    try {
      if ('function' != typeof require) {
        guiUnavailable = !0;
        return null;
      }
      guiModule = require('nw.gui');
      return guiModule;
    } catch (error) {
      guiUnavailable = !0;
      return null;
    }
  }

  NwAdapter.isAvailable = function () {
    return !!getGui();
  };

  NwAdapter.getWindow = function () {
    var gui = getGui();
    return gui && gui.Window ? gui.Window.get() : null;
  };

  NwAdapter.openExternal = function (url) {
    var gui = getGui();
    gui && gui.Shell && gui.Shell.openExternal(url);
  };

  NwAdapter.toggleFullscreen = function () {
    var win = NwAdapter.getWindow();
    if (!win || !win.toggleFullscreen) return !1;
    // NW.js có thể chưa cập nhật win.isFullscreen ngay sau toggle — đọc trước rồi suy ra trạng thái mới.
    var wasFullscreen = !!win.isFullscreen;
    win.toggleFullscreen();
    return !wasFullscreen;
  };

  NwAdapter.reloadApp = function (mode) {
    var win = NwAdapter.getWindow();
    if (win && win.reload) {
      win.reload(null == mode ? 3 : mode);
      return;
    }
    'undefined' != typeof window && window.location && window.location.reload();
  };

  NwAdapter.closeAllWindows = function () {
    var gui = getGui();
    gui && gui.App && gui.App.closeAllWindows();
  };

  NwAdapter.clearCache = function () {
    var gui = getGui();
    gui && gui.App && gui.App.clearCache();
  };

  NwAdapter.focusWindow = function () {
    var win = NwAdapter.getWindow();
    win && win.focus && win.focus();
  };

  NwAdapter.closeWindow = function (force) {
    var win = NwAdapter.getWindow();
    win && win.close && win.close(force);
  };

  NwAdapter.onWindowClose = function (handler) {
    var win = NwAdapter.getWindow();
    win && win.on && win.on('close', handler);
  };

  NwAdapter.showDevTools = function () {
    var win = NwAdapter.getWindow();
    if (win && win.showDevTools) {
      win.showDevTools();
      return true;
    }
    return false;
  };
})();
