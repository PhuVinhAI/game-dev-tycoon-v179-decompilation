$(function() {
  TechTycoon.on(TechTycoon.eventKeys.mod.loaded, function() {
    var settingsConfig = [
      { name: "dark-mode", label: "Dark Mode".localize(), defaultValue: false, group: "display" },
      { name: "insta-reviews", label: "Insta Reviews".localize(), defaultValue: false, group: "instant" },
      { name: "insta-convention", label: "Insta Convention".localize(), defaultValue: false, group: "instant" },
      { name: "insta-typewriter", label: "Insta Typewriter".localize(), defaultValue: false, group: "instant" }
    ];
    var storedSettings = TechTycoon.getDataStore("TAGMod").settings;
    var settingsPanel = $('<div class="tm-settings-tab"></div>');

    for (var settingIndex = 0; settingIndex < settingsConfig.length; settingIndex++) {
      var setting = settingsConfig[settingIndex];
      appendSettingsHeading(settingsPanel, settingIndex);
      appendSettingsSelect(settingsPanel, setting, storedSettings);
    }

    TechTycoon.addSettingsTab("TAG Mod".localize(), settingsPanel);
  });
});

function appendSettingsHeading(settingsPanel, settingIndex) {
  if (settingIndex == 0) {
    settingsPanel.append("<h2>{0}</h2>".format("TAG Dark Mode".localize()));
  } else if (settingIndex == 1) {
    settingsPanel.append("<br/><br/><h2>{0}</h2>".format("TAG InstaMod".localize()));
  }
}

function appendSettingsSelect(settingsPanel, setting, storedSettings) {
  settingsPanel.append("<h3>{0}</h3>".format(setting.label));
  var selectHtml = (
    '<select class="tm-settings-' + setting.name + '">' +
    '<option value="on">{0}</option>' +
    '<option value="off">{1}</option>' +
    "</select>"
  ).format("On".localize(), "Off".localize());
  settingsPanel.append(selectHtml);

  var select = settingsPanel.find(".tm-settings-" + setting.name);
  var currentValue = (null != storedSettings[setting.name] ? storedSettings[setting.name] : setting.defaultValue)
    ? "on"
    : "off";

  select.val(currentValue).change(function() {
    storedSettings[setting.name] = $(this).val() == "on";
    DataStore.saveSettings();

    if (setting.name == "dark-mode") {
      applyDarkModeSetting();
    }
  });
}

function applyDarkModeSetting() {
  $("body").toggleClass("dark-mode", TechTycoon.getDataStore("TAGMod").settings["dark-mode"]);

  if (VisualsManager.gameStatusBar) {
    VisualsManager.gameStatusBar.redraw();
    VisualsManager.gameStatusBar.designPoints.drawMainShape();
    VisualsManager.gameStatusBar.bugs.drawMainShape();
    VisualsManager.gameStatusBar.technologyPoints.drawMainShape();
    VisualsManager.researchPoints.drawMainShape();
  }
}
