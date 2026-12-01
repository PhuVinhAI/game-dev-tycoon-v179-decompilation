/**
 * UI.showModMismatchDialog — cảnh báo khi load save có bộ mod khác hiện tại:
 * liệt kê mod thiếu (save cần nhưng chưa bật) và mod thừa (đang bật nhưng save
 * không có). Confirm → tiếp tục load; Cancel → quay về splash screen.
 */

import { UI } from "../init.js";
import { Sound } from "../../../core/sound.js";
import { SplashScreen } from "../../../boot/splash-startup.js";

(function () {
  // Dựng danh sách tên mod (kèm tooltip "tên - tác giả(id) - version")
  function buildModList(mods) {
    const container = $("<div>"),
      lastIndex = mods.length - 1;
    mods.filter((mod, index) => {
      const tooltip = "{0} - {1}({2}) - {3}".format(
          mod.name,
          mod.author,
          mod.id,
          "Version: {0}".localize().format(mod.version)
        ),
        item = $(".modMismatchModItem").clone();
      item.text(mod.name);
      item.attr("title", tooltip);
      lastIndex != index ? item.append(", ") : item.append(" ");
      container.append(item);
    });
    return container;
  }

  // Clone template dialog và đổ 2 nhóm mod (thiếu / thừa) vào
  function buildDialog(missingMods, additionalMods) {
    let section;

    const dialog = $("#modMismatchDialog").clone();
    if (0 < missingMods.length) {
      section = $("#modMismatchTextMissingMods").clone();
      section.append(buildModList(missingMods));
      section.appendTo(dialog.find("#modMismatchModPrintout"));
    }
    0 < additionalMods.length &&
      ((section = $("#modMismatchTextAdditionalMods").clone()),
      section.append(buildModList(additionalMods)),
      section.appendTo(dialog.find("#modMismatchModPrintout")));
    0 < additionalMods.length &&
      0 < missingMods.length &&
      dialog.find("#modMismatchTextMissingMods").after("<br/>");
    return dialog;
  }
  // Không lệch mod nào → gọi thẳng onConfirm, khỏi hiện dialog
  UI.showModMismatchDialog = function (onConfirm, missingMods, additionalMods) {
    if (1 > missingMods.length && 1 > additionalMods.length) return onConfirm();
    const dialog = buildDialog(missingMods, additionalMods);
    dialog.gdDialog({
      close: false,
      zIndex: 8e3,
      onOpen: function () {
        UI.disableMainMenu();
        dialog.find(".confirmActionButton").clickExclOnce(function () {
          Sound.click();
          onConfirm();
          dialog.dialog("close");
          dialog.dialog("destroy").remove();
        });
        dialog.find(".cancelActionButton").clickExclOnce(function () {
          Sound.click();
          SplashScreen.reshow();
          dialog.dialog("close");
          dialog.dialog("destroy").remove();
        });
      },
      onClose: function () {
        UI.enableMainMenu();
        dialog.dialog("destroy").remove();
      },
    });
  };
})();
