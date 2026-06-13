window.TM_LANGS_LOADED = new Promise(function(resolve) {
  var fs = require("fs");
  var translationPath = mod.folder + "/translations/tagmod-translations.json";

  fs.readFile(translationPath, { encoding: "utf-8" }, function(error, rawJson) {
    if (error) {
      console.error("Failed to load TAG Mod translation file. Error = " + error.message);
      resolve();
      return;
    }

    var translationPacks = JSON.parse(rawJson);
    mergeTranslationPacks(translationPacks);
    resolve();
  });
});

function mergeTranslationPacks(translationPacks) {
  for (var languageId in translationPacks) {
    if (null == Languages[languageId]) {
      console.error("Language '" + languageId + "' does not exist in the core Languages object.");
      continue;
    }

    mergeLanguagePack(languageId, translationPacks[languageId].values);
    if (languageId == GameManager.getPreferredLanguage()) {
      Localization.invalidateLanguage(languageId);
    }
  }
}

function mergeLanguagePack(languageId, entries) {
  var targetValues = Languages[languageId].values;
  for (var entryIndex = 0; entryIndex < entries.length; entryIndex++) {
    var incomingEntry = entries[entryIndex];
    var existingEntry = targetValues.first(function(existingEntry) {
      return existingEntry.value == incomingEntry.value && existingEntry.comment == incomingEntry.comment;
    });

    // TAG Mod được quyền ghi đè các khóa core trùng như "Units: ".
    if (existingEntry) existingEntry.translation = incomingEntry.translation;
    else targetValues.push(incomingEntry);
  }
}
