/**
 * SettingsGameplay — cài đặt gameplay: chế độ tutorial + chất lượng animation.
 * Đọc/ghi qua DataStore.settings. tutorialMode: "always" | "onlyNew" | "never".
 * animationMode: "quality" | "performance".
 * Tự parse độc lập; trước đây file này là declarator cuối của câu `var` bắt đầu
 * ở company-names.js, nhưng đã được tách để không còn IIFE/câu lệnh vắt qua file.
 */

import { DataStore } from "../persistence/data-store.js";
import { GameFlags } from "../boot/game-flags.js";
import { publishRuntime } from "../runtime/compatibility.js";

let SettingsGameplay = {};
(function () {
  const settings = SettingsGameplay;
  settings.tutorialMode = DataStore.settings.tutorialMode ? DataStore.settings.tutorialMode : "onlyNew";
  settings.animationMode = DataStore.settings.animationMode
    ? DataStore.settings.animationMode
    : "quality";
  settings.getTutorialMode = function () {
    return DataStore.settings.tutorialMode;
  };
  settings.alwaysShowTutorials = function () {
    return "always" == settings.getTutorialMode();
  };
  settings.isTutorialOff = function () {
    return "never" == settings.getTutorialMode();
  };
  settings.getAnimationMode = function () {
    return DataStore.settings.animationMode;
  };
  // Đổ giá trị hiện tại vào panel Settings và lưu lại khi người chơi đổi lựa chọn
  settings.updateValuesOnPanel = function (panel) {
    const tutorialMode = DataStore.settings.tutorialMode ? DataStore.settings.tutorialMode : "onlyNew",
      animationMode = DataStore.settings.animationMode ? DataStore.settings.animationMode : "quality",
      tutorialSelect = $(panel).find(".tutorialSelection");
    const animationSelect = $(panel).find(".animationSelection");
    0 < tutorialSelect.length &&
      tutorialSelect.val(tutorialMode).change(function (event, ui) {
        const selectedValue = $(this).val();
        settings.tutorialMode = selectedValue;
        DataStore.settings.tutorialMode = selectedValue;
        DataStore.saveSettings();
      });
    0 < animationSelect.length &&
      animationSelect.val(animationMode).change(function (event, ui) {
        const selectedValue = $(this).val();
        settings.animationMode = selectedValue;
        DataStore.settings.animationMode = selectedValue;
        DataStore.saveSettings();
      });
  };
  // Bật cache text khi chạy chế độ performance (hoặc ép qua GameFlags)
  settings.isTextCacheEnabled = function () {
    return GameFlags.TEXT_CACHING || "performance" == settings.getAnimationMode();
  };
  // Bỏ khung hình (frame skip) khi chạy chế độ performance
  settings.isFrameSkipEnabled = function () {
    return GameFlags.SKIP_FRAME || "performance" == settings.getAnimationMode();
  };
})();

publishRuntime({
  get SettingsGameplay() {
    return SettingsGameplay;
  },
  set SettingsGameplay(value) {
    SettingsGameplay = value;
  },
});

export { SettingsGameplay };
