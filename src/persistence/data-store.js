/**
 * DataStore — tầng lưu trữ key/value + save slot, chọn backend theo platform:
 *   - nullStore: môi trường không có storage (no-op, getValue trả null).
 *   - win8Store: Windows 8 roaming (settings + file, có hash SHA256 chống sửa).
 *   - localStore: trình duyệt/desktop dùng window.localStorage.
 *   - steamStore: bọc localStore + đồng bộ Steam Cloud (merge, xử lý lệch save).
 *
 * Global: `DataStore` (bị GÁN ĐÈ bằng backend được chọn, sau đó gắn thêm các
 * hàm chung initSettings/saveSettings/…), `SaveMismatchStrategy` (implicit
 * global — không có `var`, cố ý để file khác dùng).
 *
 * CẢNH BÁO: mọi KEY storage ("settings", "general", "slot_*", "hash*",
 * "remote-settings", "language", "hintsEnabled"…) là format dữ liệu người chơi
 * đã có — KHÔNG được đổi chuỗi key.
 */
var DataStore = {};
SaveMismatchStrategy = { AskPlayer: "AskPlayer", UseLocal: "UseLocal", UseCloud: "UseCloud" };
(function() {
  // Backend rỗng — dùng khi không có bất kỳ storage nào khả dụng.
  var nullStore = {};
  (function() { nullStore.setValue = function(key, value) {};
    nullStore.getValue = function(key) { return null };
    nullStore.saveToSlotAsync = function(slot, content, onSuccess, onError) { onSuccess() };
    nullStore.loadSlotAsync = function(slot, onSuccess, onError) {};
    nullStore.saveCanvasToFile = function(canvas, filename, onSuccess, onError) {} })();
  if (PlatformShim.ISWIN8) {
    var win8Store = {};
    (function() {
      var roamingSettings = Windows.Storage.ApplicationData.current.roamingSettings,
        roamingFolder = Windows.Storage.ApplicationData.current.roamingFolder;
      win8Store.setValue = function(key, value) { roamingSettings.values[key] = value };
      win8Store.getValue = function(key) { return roamingSettings.values[key] };
      // Ghi save vào file roaming + lưu hash SHA256 ("hash" + slot) để phát hiện hỏng/sửa file.
      win8Store.saveToSlotAsync = function(slot, content, onSuccess, onError) {
        roamingFolder.createFileAsync(slot,
          Windows.Storage.CreationCollisionOption.replaceExisting).then(function(file) { Windows.Storage.FileIO.writeTextAsync(file, content).then(function() { try { var hash = computeHash(content);
              DataStore.setValue("hash" + slot, hash) } catch (error) { Logger.LogInfo("hash save failed", error) } DataStore.saveSettings();
            onSuccess && onSuccess() }, function(error) { ghg4.ghg5("save-error", { method: "writeTextAsync", "error-nr": error ? error.number : null });
            onError && onError(error) }) }, function(error) { ghg4.ghg5("save-error", { method: "createFileAsync", "error-nr": error ? error.number : null });
          onError && onError(error) })
      };
      // SHA256 hex của chuỗi. QUIRK gốc: tham số text bị tái sử dụng làm buffer,
      // biến provider bị tái sử dụng làm kết quả hash.
      var computeHash = function(text) {
        var provider = Windows.Security.Cryptography.Core.HashAlgorithmProvider.openAlgorithm("SHA256");
        text = Windows.Security.Cryptography.CryptographicBuffer.convertStringToBinary(text, Windows.Security.Cryptography.BinaryStringEncoding.utf8);
        provider = provider.hashData(text);
        return Windows.Security.Cryptography.CryptographicBuffer.encodeToHexString(provider)
      };
      // Đọc save + so hash đã lưu; lệch hash -> lỗi "save file corrupt"
      // (trừ khi remoteSettings.ignoreHashMismatch cho phép bỏ qua).
      win8Store.loadSlotAsync = function(slot, onSuccess, onError) {
        roamingFolder.getFileAsync(slot).then(function(file) {
          file || onError();
          Windows.Storage.FileIO.readTextAsync(file).then(function(content) {
            var storedHash, actualHash;
            try {
              (storedHash = DataStore.getValue("hash" + slot)) && (actualHash = computeHash(content)) } catch (error) { Logger.LogInfo("hash load failed", error) } storedHash == actualHash || DataStore.remoteSettings.ignoreHashMismatch ?
              onSuccess(content) : (ghg4.ghg5("load game error", { reason: "hash mismatch" }), onError("save file corrupt"))
          }, onError)
        }, onError)
      };
      win8Store.saveCanvasToFile = function(canvas, filename, onSuccess, onError) { Windows.Storage.ApplicationData.current.localFolder.createFileAsync(filename, Windows.Storage.CreationCollisionOption.replaceExisting).then(function(file) { writeCanvasToFile(canvas, file, onSuccess, onError) }) };
      // Chép blob của canvas vào file (stream copy + flush + đóng tài nguyên).
      var writeCanvasToFile = function(canvas, file, onSuccess, onError) {
        var blob = canvas.msToBlob(),
          inputStream = blob.msDetachStream().getInputStreamAt(0);
        file.openAsync(Windows.Storage.FileAccessMode.readWrite).then(function(outputStream) {
          return Windows.Storage.Streams.RandomAccessStream.copyAsync(inputStream,
            outputStream).then(function() { outputStream.flushAsync().then(function() { outputStream.close();
              inputStream.close();
              blob.msClose();
              onSuccess && onSuccess() }, onError) }, onError)
        }, onError)
      }
    })();
    DataStore = win8Store
  } else {
    var hasLocalStorage;
    try { hasLocalStorage = "localStorage" in window && null !== window.localStorage } catch (error) { Logger.LogInfo("local storage check failed", error), hasLocalStorage = !1 }
    if (hasLocalStorage) {
      var localStore = {};
      (function() {
        localStore.setValue = function(key, value) { window.localStorage.setItem(key, value) };
        localStore.getValue = function(key) { return window.localStorage.getItem(key) };
        localStore.saveToSlotAsync = function(slot, content, onSuccess, onError) {
          try { localStore.setValue("slot_" + slot, content) } catch (error) {
            Logger.LogWarning("Save failed",
              error, "Save failed".localize());
            onError(error);
            return
          }
          onSuccess && onSuccess()
        };
        localStore.loadSlotAsync = function(slot, onSuccess, onError) { try { onSuccess(localStore.getValue("slot_" + slot)) } catch (error) { Logger.LogWarning("Load failed", error, "Load failed".localize()), onError(error) } };
        // QUIRK gốc: bản web không hỗ trợ lưu canvas — gọi thẳng callback LỖI.
        localStore.saveCanvasToFile = function(canvas, filename, onSuccess, onError) { onError() }
      })();
      DataStore = localStore;
      if (Steam && Steam.isAvailable && Steam.isAvailable()) {
        var steamStore = {};
        (function() {
          // Slot "knowledge": hợp nhất dữ liệu local + cloud (không chọn 1 trong 2).
          function loadMergedKnowledge(slot, cloudFile, onSuccess, onError) { localStore.loadSlotAsync(slot, function(localData) { Steam.readTextFromFile(cloudFile, function(cloudData) { onSuccess(Knowledge.merge(localData, cloudData)) }, function(error) { onSuccess(localData) }) }, function(error) { Steam.readTextFromFile(cloudFile, onSuccess, onError) }) }
          // generalSettings: object key/value tổng (local), có version tăng dần để so với cloud.
          var generalSettings = localStore.getValue("general");
          generalSettings ? generalSettings = JSON.parse(generalSettings) : (generalSettings = { version: 1 }, localStore.setValue("general", JSON.stringify(generalSettings)));
          var isDirty = !1,
            cloudSettings;
          steamStore.setValue = function(key, value) { generalSettings[key] = value;
            generalSettings.version++;
            cloudSettings && (cloudSettings[key] = value, cloudSettings.version++);
            localStore && localStore.setValue(key, value);
            isDirty = !0 };
          // Ưu tiên cloud khi cloud mới hơn (version lớn hơn) và có key; QUIRK: tham số thứ 2 không dùng.
          steamStore.getValue = function(key, unusedArg) { return cloudSettings && cloudSettings.version && cloudSettings.version > generalSettings.version && cloudSettings[key] ? cloudSettings[key] : generalSettings[key] ? generalSettings[key] : localStore.getValue(key) };
          // Bù header save thiếu ở local bằng bản cloud (key gốc + biến thể L1..L5).
          var mergeSlotHeaders = function(slotKey) {
            !generalSettings[slotKey] && cloudSettings[slotKey] && (generalSettings[slotKey] = cloudSettings[slotKey]);
            !generalSettings[slotKey + "L1"] && cloudSettings[slotKey + "L1"] && (generalSettings[slotKey + "L1"] = cloudSettings[slotKey + "L1"]);
            !generalSettings[slotKey + "L2"] && cloudSettings[slotKey + "L2"] && (generalSettings[slotKey + "L2"] = cloudSettings[slotKey + "L2"]);
            !generalSettings[slotKey + "L3"] && cloudSettings[slotKey + "L3"] && (generalSettings[slotKey + "L3"] = cloudSettings[slotKey + "L3"]);
            !generalSettings[slotKey + "L4"] && cloudSettings[slotKey + "L4"] && (generalSettings[slotKey + "L4"] = cloudSettings[slotKey + "L4"]);
            !generalSettings[slotKey + "L5"] && cloudSettings[slotKey + "L5"] && (generalSettings[slotKey + "L5"] = cloudSettings[slotKey + "L5"])
          };
          // Đọc "general" từ Steam Cloud; version lệch -> nạp lại settings và bù header các slot.
          steamStore.init = function(callback) { Steam.readTextFromFile("general", function(content) { try {
                (cloudSettings = JSON.parse(content)) && cloudSettings.version && cloudSettings.version != generalSettings.version && (DataStore.initSettings(), DataStore.initRemoteSettings(), isDirty = !1), cloudSettings && (mergeSlotHeaders("auto"), mergeSlotHeaders("1"), mergeSlotHeaders("2"), mergeSlotHeaders("3"), mergeSlotHeaders("4"), mergeSlotHeaders("5")) } catch (error) { Logger.LogWarning("Could not load settings from steam cloud", error, "Could not load settings from steam cloud".localize()) } callback && callback() }, function(error) { callback && callback();
              Logger.LogWarning("Could not load settings from steam cloud", error, "Could not load settings from steam cloud".localize()) }) };
          // Đẩy generalSettings lên cloud nếu có thay đổi (isDirty).
          steamStore.commit = function(onSuccess, onError) { if (isDirty) try { var json = JSON.stringify(generalSettings);
              localStore.setValue("general", json);
              Steam.saveTextToFile("general", json, function() { isDirty = !1;
                onSuccess && onSuccess() }, function(error) { Logger.LogWarning("Could not save settings to steam cloud", error, "Could not save settings to steam cloud".localize()) }) } catch (error) { Logger.LogWarning("Could not save settings to steam cloud", error, "Could not save settings to steam cloud".localize()), onError && onError(error) } else onSuccess && onSuccess() };
          // Ghi save local + cloud. QUIRK gốc: tham số onError bị GHI ĐÈ làm tên
          // file cloud ("slot_" + slot) — lỗi cloud chỉ log rồi vẫn gọi onSuccess.
          steamStore.saveToSlotAsync = function(slot, content, onSuccess, onError) {
            onError = "slot_" + slot;
            localStore.saveToSlotAsync(slot, content);
            "" == content ? onSuccess && onSuccess() : Steam.saveTextToFile(onError,
              content, onSuccess,
              function(error) { Logger.LogWarning("Could not save to steam cloud", error, "Could not save to steam cloud".localize());
                onSuccess && onSuccess() })
          };
          // Dialog "save local khác save cloud — chọn bản nào?": render 2 dòng save
          // (cloud + local) bằng UI._getElementForSaveGame với company giả.
          // QUIRK: cloudHeader/localHeader bị tái sử dụng làm phần tử DOM sau khi render.
          var showMismatchDialog = function(slot, onSuccess, onError, cloudFile, cloudHeader, localHeader, options) {
            var container = $("#loadViewContent");
            container.empty();
            container.append($("<small></small>").text("Your local save game seems to be different from the one stored in the Steam Cloud. Which one would you like to load?".localize()));
            var dummyCompany = new Company("x");
            cloudHeader.date && (cloudHeader.saveTime = cloudHeader.date);
            cloudHeader.name && (cloudHeader.companyName = cloudHeader.name);
            cloudHeader.slot = slot;
            cloudHeader = UI._getElementForSaveGame(cloudHeader, dummyCompany);
            cloudHeader.find(".saveGameLocation").text("Cloud".localize("savegame"));
            cloudHeader.find(".saveSlotOptions").remove();
            container.append(cloudHeader);
            cloudHeader.get(0).onclick = function() { Sound.click();
              options && (options.chosenMismatchStrategy = SaveMismatchStrategy.UseCloud);
              Steam.readTextFromFile(cloudFile, onSuccess, function(error) { Logger.LogWarning("Could not load from steam cloud", error, "Could not load from steam cloud".localize());
                localStore.loadSlotAsync(slot, onSuccess, onError) });
              UI.closeAllLoadSaveViews() };
            localHeader.date && (localHeader.saveTime = localHeader.date);
            localHeader.name && (localHeader.companyName = localHeader.name);
            localHeader.slot = slot;
            localHeader = UI._getElementForSaveGame(localHeader, dummyCompany);
            localHeader.find(".saveGameLocation").text("Local".localize("savegame"));
            localHeader.find(".saveSlotOptions").remove();
            container.append(localHeader);
            localHeader.get(0).onclick = function() { Sound.click();
              options && (options.chosenMismatchStrategy = SaveMismatchStrategy.UseLocal);
              localStore.loadSlotAsync(slot, onSuccess, onError);
              UI.closeAllLoadSaveViews() };
            container.append($("<small></small>").text("Note: Once you save the game, the new save file will be stored both locally and on the Cloud unless you disable the Steam Cloud through Steam.".localize()));
            UI.closeAllLoadSaveViews();
            GameManager.pause(!0);
            GameManager.loadScreenOpened = !0;
            $("#loadView").dialog({
              width: 630,
              draggable: !1,
              modal: !0,
              resizable: !1,
              show: "fade",
              zIndex: 6800,
              open: function() { var closeButton = $(UI.closeButtonTemplate);
                closeButton.zIndex = 6900;
                closeButton.clickExclOnce(function() { Sound.click();
                  $("#loadView").dialog("close");
                  GameManager.resume(!0) });
                $(this).siblings(".ui-dialog-titlebar").remove();
                $(this).parents(".ui-dialog:first").addClass("tallWindow");
                $(this).parents(".ui-dialog:first").addClass("windowBorder");
                $(this).parents(".ui-dialog:first").removeClass("ui-widget-content") },
              close: function() {
                $(this).dialog("destroy");
                this.style.cssText =
                  "display:none;";
                GameManager.resume(!0)
              }
            })
          };
          // Đọc save: "knowledge" -> merge; cả 2 nơi có save mà NGÀY khác nhau ->
          // theo mismatchStrategy (mặc định hỏi người chơi); còn lại ưu tiên cloud,
          // lỗi cloud thì rơi về local.
          steamStore.loadSlotAsync = function(slot, onSuccess, onError, options) {
            var cloudFile = "slot_" + slot;
            try {
              if ("knowledge" == slot) loadMergedKnowledge(slot, cloudFile, onSuccess, onError);
              else if (generalSettings[slot] || cloudSettings && cloudSettings[slot])
                if (generalSettings && cloudSettings && generalSettings[slot] && cloudSettings[slot] && Date.parse(JSON.parse(generalSettings[slot]).date) != Date.parse(JSON.parse(cloudSettings[slot]).date)) {
                  var strategy = SaveMismatchStrategy.AskPlayer;
                  options && options.mismatchStrategy && (strategy = options.mismatchStrategy);
                  if (strategy == SaveMismatchStrategy.UseLocal) localStore.loadSlotAsync(slot, onSuccess, onError);
                  else if (strategy == SaveMismatchStrategy.UseCloud) Steam.readTextFromFile(cloudFile, onSuccess, function(error) {
                    Logger.LogWarning("Could not load from steam cloud",
                      error, "Could not load from steam cloud".localize());
                    localStore.loadSlotAsync(slot, onSuccess, onError)
                  });
                  else { var cloudHeader = JSON.parse(cloudSettings[slot]),
                      localHeader = JSON.parse(generalSettings[slot]);
                    showMismatchDialog(slot, onSuccess, onError, cloudFile, cloudHeader, localHeader, options) }
                } else Steam.readTextFromFile(cloudFile, onSuccess, function(error) { Logger.LogWarning("Could not load from steam cloud", error, "Could not load from steam cloud".localize());
                  localStore.loadSlotAsync(slot, onSuccess, onError) });
              else localStore.loadSlotAsync(slot, onSuccess, onError)
            } catch (error) {
              Steam.readTextFromFile(cloudFile, onSuccess, function(error) {
                Logger.LogWarning("Could not load from steam cloud", error, "Could not load from steam cloud".localize());
                localStore.loadSlotAsync(slot,
                  onSuccess, onError)
              })
            }
          };
          // QUIRK gốc: giống bản web — "lưu canvas" gọi thẳng callback LỖI.
          steamStore.saveCanvasToFile = function(canvas, filename, onSuccess, onError) { onError() }
        })();
        DataStore = steamStore
      }
    } else DataStore = nullStore
  }
  // ----- Các hàm chung gắn lên backend đã chọn -----
  // settings: object cấu hình máy (achievements, tutorial, high score…) dưới key "settings".
  DataStore.initSettings = function() { var settings = DataStore.getValue("settings"),
      settings = settings ? JSON.parse(settings) : {};
    DataStore.settings = settings };
  DataStore.initSettings();
  DataStore.getAchievements = function() { DataStore.settings.achievements || (DataStore.settings.achievements = {}); var achievements = DataStore.settings.achievements;
    achievements.achieved || (achievements.achieved = []); return achievements };
  DataStore.getTutorialSettings = function() {
    var tutorialSettings = DataStore.settings.tutorialSettings;
    tutorialSettings || (tutorialSettings = { "tutorials-shown": [] },
      DataStore.settings.tutorialSettings = tutorialSettings);
    return tutorialSettings
  };
  DataStore.getMessageSettings = function() { var messageSettings = DataStore.settings.messageSettings;
    messageSettings || (messageSettings = {}, DataStore.settings.messageSettings = messageSettings); return messageSettings };
  DataStore.saveSettings = function() { try { DataStore.setValue("settings", JSON.stringify(DataStore.settings)) } catch (error) { Logger.LogWarning("Could not save settings", error, "Could not save settings".localize()) } };
  // remote-settings: cấu hình điều khiển từ xa của Greenheart (id tăng dần).
  DataStore.initRemoteSettings = function() {
    var remoteSettings = DataStore.getValue("remote-settings");
    if (remoteSettings) try { remoteSettings = JSON.parse(remoteSettings) } catch (error) {
      remoteSettings =
        null
    }
    remoteSettings || (remoteSettings = { id: 3, supporterPacksEnabled: !1, ignoreHashMismatch: !0, enableSteamKey: !0 });
    void 0 === remoteSettings.enableSteamKey && (remoteSettings.enableSteamKey = !0);
    DataStore.remoteSettings = remoteSettings
  };
  DataStore.initRemoteSettings();
  // Hỏi server xem có remote settings mới hơn không (so id) — có thì tải về thay thế.
  (function() {
    try {
      PlatformShim.xhr({ url: "http://www.greenheartgames.com/utils/remoteSettingsId" }, function(response) {
        if (response && response.responseText) {
          response = response.responseText;
          try {
            parseInt(response) > DataStore.remoteSettings.id && PlatformShim.xhr({ url: "http://www.greenheartgames.com/utils/remoteSettings" }, function(response) {
              if (response && response.responseText) {
                response = response.responseText;
                try { var parsed = JSON.parse(response);
                  DataStore.setValue("remote-settings", response);
                  DataStore.remoteSettings = parsed } catch (error) { Logger.LogWarning("Could not load remote settings", error, "Could not load remote settings".localize()) }
              }
            })
          } catch (error) { Logger.LogWarning("Could not load remote settings", error, "Could not load remote settings".localize()) }
        }
      })
    } catch (error) { Logger.LogWarning("Could not load remote settings", error, "Could not load remote settings".localize()) }
  })();
  // Lưu high score cho slot (chỉ khi cao hơn điểm cũ) + save game vào slot đó.
  DataStore.setScore = function(slot, name, score) {
    var settings = DataStore.settings;
    settings.highScore || (settings.highScore = {});
    if (!(settings.highScore.hasOwnProperty(slot) && settings.highScore[slot].score > score)) { settings.highScore[slot] = { name: name, score: score };
      DataStore.saveSettings(); try { GameManager.save(slot, null) } catch (error) { Logger.LogWarning("Could not save game", error, "Could not save game".localize()) } }
  };
  DataStore.getHighScoreList = function() { var settings = DataStore.settings,
      scores = [],
      key; for (key in settings.highScore) settings.highScore.hasOwnProperty(key) && scores.push(settings.highScore[key]); return scores }
})();
