/**
 * DataStore — lưu key/value và save slot local cho bản chạy độc lập.
 * Các key storage local ("settings", "general", "slot_*", "language"...)
 * vẫn giữ nguyên để save cũ tiếp tục đọc được.
 */

import { Logger } from "../core/logger.js";
import { GameManager } from "../core/game-manager.js";
import { publishRuntime } from "../runtime/compatibility.js";

let DataStore = {};
(function () {
  const nullStore = {};
  nullStore.setValue = function (key, value) {};
  nullStore.getValue = function (key) {
    return null;
  };
  nullStore.saveToSlotAsync = function (slot, content, onSuccess, onError) {
    onSuccess && onSuccess();
  };
  nullStore.loadSlotAsync = function (slot, onSuccess, onError) {
    onError && onError();
  };
  nullStore.saveCanvasToFile = function (canvas, filename, onSuccess, onError) {
    onError && onError();
  };

  let localStore = null;
  try {
    if ("localStorage" in window && null !== window.localStorage) {
      localStore = {};
      localStore.setValue = function (key, value) {
        window.localStorage.setItem(key, value);
      };
      localStore.getValue = function (key) {
        return window.localStorage.getItem(key);
      };
      localStore.saveToSlotAsync = function (slot, content, onSuccess, onError) {
        try {
          localStore.setValue("slot_" + slot, content);
        } catch (error) {
          Logger.LogWarning("Save failed", error, "Save failed".localize());
          onError && onError(error);
          return;
        }
        onSuccess && onSuccess();
      };
      localStore.loadSlotAsync = function (slot, onSuccess, onError) {
        try {
          onSuccess(localStore.getValue("slot_" + slot));
        } catch (error) {
          Logger.LogWarning("Load failed", error, "Load failed".localize());
          onError && onError(error);
        }
      };
      localStore.saveCanvasToFile = function (canvas, filename, onSuccess, onError) {
        onError && onError();
      };
    }
  } catch (error) {
    Logger.LogInfo("local storage check failed", error);
  }

  DataStore = localStore || nullStore;

  DataStore.initSettings = function () {
    let settings;
    ((settings = DataStore.getValue("settings")), (settings = settings ? JSON.parse(settings) : {}));
    DataStore.settings = settings;
  };
  DataStore.initSettings();
  DataStore.getAchievements = function () {
    DataStore.settings.achievements || (DataStore.settings.achievements = {});
    const achievements = DataStore.settings.achievements;
    achievements.achieved || (achievements.achieved = []);
    return achievements;
  };
  DataStore.getTutorialSettings = function () {
    let tutorialSettings = DataStore.settings.tutorialSettings;
    tutorialSettings ||
      ((tutorialSettings = { "tutorials-shown": [] }),
      (DataStore.settings.tutorialSettings = tutorialSettings));
    return tutorialSettings;
  };
  DataStore.getMessageSettings = function () {
    let messageSettings = DataStore.settings.messageSettings;
    messageSettings || ((messageSettings = {}), (DataStore.settings.messageSettings = messageSettings));
    return messageSettings;
  };
  DataStore.saveSettings = function () {
    try {
      DataStore.setValue("settings", JSON.stringify(DataStore.settings));
    } catch (error) {
      Logger.LogWarning("Could not save settings", error, "Could not save settings".localize());
    }
  };
  DataStore.commit = function (onSuccess, onError) {
    DataStore.saveSettings();
    onSuccess && onSuccess();
  };
  DataStore.setScore = function (slot, name, score) {
    const settings = DataStore.settings;
    settings.highScore || (settings.highScore = {});
    if (!(settings.highScore.hasOwnProperty(slot) && settings.highScore[slot].score > score)) {
      settings.highScore[slot] = { name: name, score: score };
      DataStore.saveSettings();
      try {
        GameManager.save(slot, null);
      } catch (error) {
        Logger.LogWarning("Could not save game", error, "Could not save game".localize());
      }
    }
  };
  DataStore.getHighScoreList = function () {
    let settings = DataStore.settings,
      scores = [],
      key;
    for (key in settings.highScore)
      settings.highScore.hasOwnProperty(key) && scores.push(settings.highScore[key]);
    return scores;
  };
})();

publishRuntime({
  get DataStore() {
    return DataStore;
  },
  set DataStore(value) {
    DataStore = value;
  },
});

export { DataStore };
