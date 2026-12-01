tagMod.loadTranslations = function() {
  return new Promise(function(resolve, reject) {
    $.ajax({
      url: MOD_DIR + "translations/tagmod-translations.json",
      dataType: "json",
      success: function(packs) {
        try {
          mergeTranslationPacks(packs);
          resolve()
        } catch (error) {
          reject(error)
        }
      },
      error: function() { reject(new Error("tagmod-translations.json")) }
    })
  })
};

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
