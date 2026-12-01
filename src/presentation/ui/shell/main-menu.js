/** Phím tắt và trạng thái khóa cho menu TAG của core. */
(function() {
  GameFlags.RCLICK_MENU && document.addEventListener("contextmenu", function(event) { event.preventDefault();
    if (UI.toggleMainMenu) UI.toggleMainMenu(); return !1 }, !1);
  GameFlags.ESC_MENU && window.addEventListener("keydown", function(event) { if (27 == event.which && !event.defaultPrevented && UI.toggleMainMenu) return UI.toggleMainMenu(), event.preventDefault(), !1 }, !1);
  var menuDisabled = !1;
  UI.disableMainMenu = function() { menuDisabled = !0 };
  UI.enableMainMenu = function() { menuDisabled = !1 };
  UI.isMainMenuDisabled = function() { return menuDisabled };
})();
