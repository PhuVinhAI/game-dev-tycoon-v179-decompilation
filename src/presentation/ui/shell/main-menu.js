/** Phím tắt và trạng thái khóa cho menu TAG của core. */

import { GameFlags } from "../../../boot/game-flags.js";
import { UI } from "../init.js";

(function () {
  GameFlags.RCLICK_MENU &&
    document.addEventListener(
      "contextmenu",
      function (event) {
        event.preventDefault();
        if (UI.toggleMainMenu) UI.toggleMainMenu();
        return false;
      },
      false
    );
  GameFlags.ESC_MENU &&
    window.addEventListener(
      "keydown",
      function (event) {
        if (27 == event.which && !event.defaultPrevented && UI.toggleMainMenu)
          return (UI.toggleMainMenu(), event.preventDefault(), false);
      },
      false
    );
  let menuDisabled = false;
  UI.disableMainMenu = function () {
    menuDisabled = true;
  };
  UI.enableMainMenu = function () {
    menuDisabled = false;
  };
  UI.isMainMenuDisabled = function () {
    return menuDisabled;
  };
})();
