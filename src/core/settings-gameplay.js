/**
 * SettingsGameplay — cài đặt gameplay: chế độ tutorial + chất lượng animation.
 * Đọc/ghi qua DataStore.settings. tutorialMode: "always" | "onlyNew" | "never".
 * animationMode: "quality" | "performance".
 * LƯU Ý FRAGMENT: dòng `SettingsGameplay = {}` KHÔNG có `var` vì nó là declarator
 * cuối của câu lệnh `var` bắt đầu ở company-names.js (file đứng trước trong
 * parts.json, kết thúc bằng dấu phẩy). Giữ nguyên, không thêm `var`.
 */
  SettingsGameplay = {};
(function() {
  var settings = SettingsGameplay;
  settings.tutorialMode = DataStore.settings.tutorialMode ? DataStore.settings.tutorialMode : "onlyNew";
  settings.animationMode = DataStore.settings.animationMode ? DataStore.settings.animationMode : "quality";
  settings.getTutorialMode = function() { return DataStore.settings.tutorialMode };
  settings.alwaysShowTutorials = function() { return "always" == settings.getTutorialMode() };
  settings.isTutorialOff = function() { return "never" == settings.getTutorialMode() };
  settings.getAnimationMode = function() { return DataStore.settings.animationMode };
  // Đổ giá trị hiện tại vào panel Settings và lưu lại khi người chơi đổi lựa chọn
  settings.updateValuesOnPanel = function(panel) {
    var tutorialMode =
      DataStore.settings.tutorialMode ? DataStore.settings.tutorialMode : "onlyNew",
      animationMode = DataStore.settings.animationMode ? DataStore.settings.animationMode : "quality",
      tutorialSelect = $(panel).find(".tutorialSelection");
    var animationSelect = $(panel).find(".animationSelection");
    0 < tutorialSelect.length && tutorialSelect.val(tutorialMode).change(function(event, ui) { var selectedValue = $(this).val();
      settings.tutorialMode = selectedValue;
      DataStore.settings.tutorialMode = selectedValue;
      DataStore.saveSettings() });
    0 < animationSelect.length && animationSelect.val(animationMode).change(function(event, ui) { var selectedValue = $(this).val();
      settings.animationMode = selectedValue;
      DataStore.settings.animationMode = selectedValue;
      DataStore.saveSettings() })
  };
  // Bật cache text khi chạy chế độ performance (hoặc ép qua GameFlags)
  settings.isTextCacheEnabled = function() { return GameFlags.TEXT_CACHING || "performance" == settings.getAnimationMode() };
  // Bỏ khung hình (frame skip) khi chạy chế độ performance
  settings.isFrameSkipEnabled = function() { return GameFlags.SKIP_FRAME || "performance" == settings.getAnimationMode() }
})();
