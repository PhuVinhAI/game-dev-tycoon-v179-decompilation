/**
 * NwAdapter — bọc API NW.js desktop-only, tránh gọi trực tiếp require("nw.gui") rải rác.
 * Global: `NwAdapter`.
 */

import { publishRuntime } from "../runtime/compatibility.js";

let NwAdapter = {};
(function () {
  let guiModule = null;
  let guiUnavailable = false;

  function getGui() {
    if (guiUnavailable) return null;
    if (guiModule) return guiModule;
    try {
      if ("function" != typeof require) {
        guiUnavailable = true;
        return null;
      }
      guiModule = require("nw.gui");
      return guiModule;
    } catch (error) {
      guiUnavailable = true;
      return null;
    }
  }

  NwAdapter.isAvailable = function () {
    return !!getGui();
  };

  NwAdapter.getWindow = function () {
    const gui = getGui();
    return gui && gui.Window ? gui.Window.get() : null;
  };

  NwAdapter.openExternal = function (url) {
    const gui = getGui();
    gui && gui.Shell && gui.Shell.openExternal(url);
  };

  NwAdapter.toggleFullscreen = function () {
    const win = NwAdapter.getWindow();
    if (!win || !win.toggleFullscreen) return false;
    // NW.js có thể chưa cập nhật win.isFullscreen ngay sau toggle — đọc trước rồi suy ra trạng thái mới.
    const wasFullscreen = !!win.isFullscreen;
    win.toggleFullscreen();
    return !wasFullscreen;
  };

  NwAdapter.reloadApp = function (mode) {
    const win = NwAdapter.getWindow();
    if (win && win.reload) {
      win.reload(null == mode ? 3 : mode);
      return;
    }
    "undefined" != typeof window && window.location && window.location.reload();
  };

  NwAdapter.closeAllWindows = function () {
    const gui = getGui();
    gui && gui.App && gui.App.closeAllWindows();
  };

  NwAdapter.clearCache = function () {
    const gui = getGui();
    gui && gui.App && gui.App.clearCache();
  };

  NwAdapter.focusWindow = function () {
    const win = NwAdapter.getWindow();
    win && win.focus && win.focus();
  };

  NwAdapter.closeWindow = function (force) {
    const win = NwAdapter.getWindow();
    win && win.close && win.close(force);
  };

  NwAdapter.onWindowClose = function (handler) {
    const win = NwAdapter.getWindow();
    win && win.on && win.on("close", handler);
  };

  NwAdapter.showDevTools = function () {
    const win = NwAdapter.getWindow();
    if (win && win.showDevTools) {
      win.showDevTools();
      return true;
    }
    return false;
  };
})();

publishRuntime({
  get NwAdapter() {
    return NwAdapter;
  },
  set NwAdapter(value) {
    NwAdapter = value;
  },
});

export { NwAdapter };
