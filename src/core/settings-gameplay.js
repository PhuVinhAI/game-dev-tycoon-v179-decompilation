  SettingsGameplay = {};
(function() {
  var a = SettingsGameplay;
  a.tutorialMode = DataStore.settings.tutorialMode ? DataStore.settings.tutorialMode : "onlyNew";
  a.animationMode = DataStore.settings.animationMode ? DataStore.settings.animationMode : "quality";
  a.getTutorialMode = function() { return DataStore.settings.tutorialMode };
  a.alwaysShowTutorials = function() { return "always" == a.getTutorialMode() };
  a.isTutorialOff = function() { return "never" == a.getTutorialMode() };
  a.getAnimationMode = function() { return DataStore.settings.animationMode };
  a.updateValuesOnPanel = function(b) {
    var c =
      DataStore.settings.tutorialMode ? DataStore.settings.tutorialMode : "onlyNew",
      f = DataStore.settings.animationMode ? DataStore.settings.animationMode : "quality",
      d = $(b).find(".tutorialSelection");
    b = $(b).find(".animationSelection");
    0 < d.length && d.val(c).change(function(b, c) { var d = $(this).val();
      a.tutorialMode = d;
      DataStore.settings.tutorialMode = d;
      DataStore.saveSettings() });
    0 < b.length && b.val(f).change(function(b, c) { var d = $(this).val();
      a.animationMode = d;
      DataStore.settings.animationMode = d;
      DataStore.saveSettings() })
  };
  a.isTextCacheEnabled = function() { return GameFlags.TEXT_CACHING || "performance" == a.getAnimationMode() };
  a.isFrameSkipEnabled = function() { return GameFlags.SKIP_FRAME || "performance" == a.getAnimationMode() }
})();
