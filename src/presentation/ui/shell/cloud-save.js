/**
 * Cloud save sharing — upload save lên Greenheart backend và import bằng share code.
 *
 * Luồng upload đóng gói header/save/backup L1-L4 vào zip mobile-format. Luồng download
 * lấy zip theo mã GDT-xxxx, convert ngược sang desktop save rồi ghi vào slot đã chọn.
 */
(function() {
  if (!PlatformShim.ISWIN8 && PlatformShim.hasNode && PlatformShim.hasNode()) { var bluebirdPromise = require("./libs/bluebird");
    JSZip.external.Promise = bluebirdPromise }
  var getApiUrl = function(endpoint) { return "https://greenback.azurewebsites.net/api/{0}?code=aXxCQxF1HOwaElXscdr9hJ1/hTRfSPJaaQn5cexlXSjLOO71bGlFhQ==".format(endpoint) };
  // Dialog upload save hiện tại lên server để nhận share code.
  UI.uploadToCloud = function(slotId) {
    var dialog = $("#createShareCodeWindow").clone();
    appendLegalLabel(dialog);
    var hasAcceptedPolicy = !1,
      legalCheckbox = dialog.find(".checkbox.legal");
    legalCheckbox.clickExcl(function(event) {
      Sound.click();
      hasAcceptedPolicy = !hasAcceptedPolicy;
      legalCheckbox.toggleClass("icon-check-empty", !hasAcceptedPolicy);
      legalCheckbox.toggleClass("icon-check", hasAcceptedPolicy);
      dialog.find(".uploadToCloudButton").toggleClass("disabled",
        !hasAcceptedPolicy)
    });
    dialog.find(".description").text("Upload your game to our servers and receive a short save-code which you can then use to continue playing on a different device.".localize());
    dialog.find(".page1").show();
    dialog.find(".legalCheck").show();
    dialog.find(".page2").hide();
    dialog.find(".page3").hide();
    dialog.find(".uploadToCloudButton").clickExcl(function() {
      Sound.click();
      $(this).hasClass("disabled") ? legalCheckbox.parent().effect("shake", { times: 2, distance: 5 }, 50) : ($(this).unbind("click"), dialog.find(".page1").hide(), dialog.find(".legalCheck").hide(),
        dialog.find(".uploadToCloudButton").toggleClass("disabled", !0), dialog.find(".page2").show(), dialog.find(".description").text(""), dialog.find(".topPart").height("160px"), uploadSlot(slotId, function(shareCode) {
          shareCode = shareCode.substring(4);
          dialog.find(".page2").hide();
          dialog.find(".page3").show();
          dialog.find(".topPart").height("auto");
          dialog.find(".description").text("Hooray! The servers have generated this beautiful save-code for you.".localize());
          shareCode = "GDT-" + shareCode;
          dialog.find(".sharecodeInput").val(shareCode).focus().select();
          var copied = !1;
          try {
            if (PlatformShim.ISWIN8) {
              var dataPackage = new Windows.ApplicationModel.DataTransfer.DataPackage;
              dataPackage.setText(shareCode);
              Windows.ApplicationModel.DataTransfer.Clipboard.setContent(dataPackage);
              copied = !0
            } else document.execCommand("copy") && (copied = !0)
          } catch (copyError) {} copied ? dialog.find(".copiedNotice").text("The save-code was copied to your clipboard.".localize()) : dialog.find(".copiedNotice").text("Please copy the save-code to your clipboard.".localize());
          dialog.find(".sharecodeInput").width("290px");
          dialog.find(".prefix").hide();
          dialog.find(".uploadToCloudButton").toggleClass("disabled", !1).text("Close".localize()).clickExclOnce(function() {
            Sound.click();
            dialog.dialog("close");
            UI.closeContextMenu()
          })
        }, function(error) { var message = error;
          error.errorStatus && (message = error.errorStatus);
          PlatformShim.alert(message, "Error".localize());
          UI.closeAllLoadSaveViews() }))
    }).addClass("disabled");
    dialog.find(".externalLink").clickExcl(function() { Sound.click(); var href = $(this).attr("href");
      href.startsWith("https://www.greenheartgames.com") && PlatformShim.openUrlExternal(href) });
    var saveContainer = dialog.find(".saveContainer"),
      saveHeader = GameManager.getSaveGames().first(function(saveGame) { return null != saveGame && saveGame.slot == slotId }),
      saveHeader = UI._getElementForSaveGame(saveHeader, new Company("X"));
    saveHeader.find(".saveSlotOptions").hide();
    saveHeader.addClass("disabled");
    saveContainer.append(saveHeader);
    dialog.gdDialog({ zIndex: 3E4, disableOverlayFix: !0, close: !0, popout: !0 })
  };
  var loadBackupSaves = function(slotId, companyUid, mismatchStrategy, onSuccess, onError) {
      var backups = {};
      if ("auto" == slotId) DataStore.loadSlotAsync(slotId, function(saveData) { saveData = JSON.parse(saveData).slot; "auto" == saveData ? onError("not supported") : loadBackupSaves(saveData, companyUid, mismatchStrategy, onSuccess, onError) }, onError);
      else {
        var strategy = mismatchStrategy;
        strategy || (strategy = SaveMismatchStrategy.UseLocal);
        var loadNextBackup = function(backupIndex) { 5 <= backupIndex ? onSuccess(backups) : loadBackup(slotId + "L" + backupIndex, backupIndex, strategy) },
          loadBackup = function(backupSlotId, backupIndex, strategy) {
            DataStore.loadSlotAsync(backupSlotId, function(saveData) {
              if (saveData) { var parsedSave = JSON.parse(saveData); if (!parsedSave || !parsedSave.company || parsedSave.company.uid != companyUid) { loadNextBackup(++backupIndex); return } } saveData && "" != saveData && (backups["L" + backupIndex.toString()] =
                saveData);
              loadNextBackup(++backupIndex)
            }, function() { loadNextBackup(++backupIndex) }, { mismatchStrategy: strategy })
          };
        loadNextBackup(1)
      }
    },
    uploadSlot = function(slotId, onSuccess, onError) {
      var loadOptions = {};
      DataStore.loadSlotAsync(slotId, function(saveData) {
        var parsedSave = JSON.parse(saveData),
          companyUid = null;
        parsedSave ? (parsedSave.company && parsedSave.company.uid && (companyUid = parsedSave.company.uid), loadBackupSaves(slotId, companyUid, loadOptions.chosenMismatchStrategy, function(backups) {
          var zip = new JSZip,
            headerJson = toCloudHeaderJson(DataStore.getValue(slotId), saveData);
          zip.file("saveHeader", headerJson);
          zip.file("saveFile", toMobileSaveJson(saveData));
          for (var backupKey in backups) zip.file(backupKey, toMobileSaveJson(backups[backupKey]));
          zip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 9 } }).then(function(zipBytes) {
            zipBytes = new Blob([zipBytes], { type: "application/octet-stream" });
            var formData = new FormData;
            formData.append("saveFile", zipBytes);
            $.ajax({ type: "POST", url: getApiUrl("saves/share/gdt"), data: formData, processData: !1, contentType: !1, success: onSuccess, error: onError })
          }, onError)
        }, onError)) : onError("save not found")
      }, function(error) { onError("failed to load save file:\n" + error) }, loadOptions)
    };
  UI.showSaveSlotContextMenu = function(event, slotId, saveHeader) {
    var items = [];
    saveHeader && items.push({ label: "Upload".localize("menu item"), icon: "./images/context menu icons/icon_cloud_up.svg", action: function() { Sound.click();
        UI.uploadToCloud(slotId) } });
    "auto" != slotId && items.push({
      label: "Download".localize("menu item"),
      icon: "./images/context menu icons/icon_cloud_down.svg",
      action: function() { Sound.click();
        UI.downloadFromCloud(slotId) }
    });
    saveHeader && "auto" != slotId && items.push({ label: "Delete".localize("menu item"), icon: "./images/context menu icons/icon_save_delete.svg", action: function() { Sound.click();
        UI.deleteSaveSlot(slotId) } });
    UI.showContextMenu(items, { x: event.clientX, y: event.clientY }, { position: "rightStack" })
  };
  var appendLegalLabel = function(dialog) {
    var labelHtml = "<span>I agree to the {0}</span>".localize("where parameter is save sharing policy").format('<a class="externalLink" href="https://www.greenheartgames.com/legal/game-data-policy">Game Data Policy</a>');
    dialog.find(".legal.label").append($(labelHtml))
  };
  // Dialog nhập share code và import save vào slot đã chọn.
  UI.downloadFromCloud = function(slotId, onImported) {
    var dialog = $("#createShareCodeWindow").clone();
    appendLegalLabel(dialog);
    var codeInput = dialog.find(".sharecodeInput");
    codeInput.attr("maxlength", 12);
    var hasValidCode, updateDownloadButton = function() { var canDownload = hasAcceptedPolicy && hasValidCode;
      dialog.find(".uploadToCloudButton").toggleClass("disabled", !canDownload) };
    codeInput.on("input", function() { var value = codeInput.val().trim();
      value ? (value.startsWith("GDT-") && (value = value.substring(4), codeInput.val(value)), hasValidCode = 8 == value.length ? !0 : !1) : hasValidCode = !1;
      updateDownloadButton() });
    var hasAcceptedPolicy = !1,
      legalCheckbox = dialog.find(".checkbox");
    legalCheckbox.clickExcl(function(event) {
      Sound.click();
      hasAcceptedPolicy = !hasAcceptedPolicy;
      legalCheckbox.toggleClass("icon-check-empty", !hasAcceptedPolicy);
      legalCheckbox.toggleClass("icon-check", hasAcceptedPolicy);
      updateDownloadButton()
    });
    dialog.find(".description").text("Enter a save-code to download the corresponding game into the selected save slot.".localize());
    dialog.find(".page1").hide();
    dialog.find(".legalCheck").show();
    dialog.find(".page2").hide();
    dialog.find(".page3").show();
    dialog.find(".copiedNotice").hide();
    dialog.find(".uploadToCloudButton").text("Download".localize());
    dialog.find(".windowTitle").text("Download".localize());
    var showError = function(error) {
      error && error.responseText && (error = error.responseText);
      PlatformShim.alert(error.toString(), "Error".localize());
      dialog.dialog("close");
      UI.closeContextMenu()
    };
    dialog.find(".uploadToCloudButton").clickExcl(function() {
      Sound.click();
      if ($(this).hasClass("disabled")) hasAcceptedPolicy ? codeInput.parent().effect("shake", { times: 2, distance: 5 }, 50) : legalCheckbox.parent().effect("shake", { times: 2, distance: 5 }, 50);
      else {
        $(this).unbind("click");
        dialog.find(".page3").hide();
        dialog.find(".page2").show();
        dialog.find(".legalCheck").hide();
        dialog.find(".description").text("");
        dialog.find(".uploadToCloudButton").toggleClass("disabled", !0);
        var shareCode = "GDT-" + codeInput.val().trim(),
          achievementCheckbox = dialog.find(".checkbox.achievement"),
          keepAchievements = !0;
        achievementCheckbox.clickExcl(function() { keepAchievements = !keepAchievements;
          legalCheckbox.toggleClass("icon-check-empty", !keepAchievements);
          legalCheckbox.toggleClass("icon-check", keepAchievements) });
        downloadShareCode(shareCode, function(saveJson, headerJson, backups) {
          try {
            headerJson = fromCloudHeaderJson(headerJson);
            dialog.find(".page2").hide();
            dialog.find(".legalCheck").hide();
            dialog.find(".topPart").height("50px");
            achievementCheckbox.parent().show();
            dialog.find(".uploadToCloudButton").removeClass("disabled").text("Import and load game".localize()).clickExclOnce(function() { Sound.click();
              importDownloadedSave(slotId, saveJson, headerJson, backups, !keepAchievements, function() { GameManager.reload(slotId, function() { Sound.playBackgroundMusic() }) }, showError) });
            var saveContainer = dialog.find(".saveContainer");
            dialog.find(".flipContainer").height("130px");
            var existingHeader = DataStore.getValue(slotId);
            null != existingHeader && (existingHeader = SaveGameData.parseFromHeaderData(slotId, existingHeader), null != existingHeader && (dialog.find(".uploadToCloudButton").text("Replace and load game".localize()), saveContainer.append('<div class="saveReplaceLabel">{0}</div>'.format("Existing".localize())), s = UI._getElementForSaveGame(existingHeader, new Company("X")), s.addClass("disabled"), s.find(".saveSlotOptions").hide(), saveContainer.append(s), dialog.find(".flipContainer").height("300px"), saveContainer.append('<div class="saveReplaceLabel">{0}</div>'.format("New".localize()))));
            var newHeader = SaveGameData.parseFromHeaderData(slotId,
                headerJson),
              s = UI._getElementForSaveGame(newHeader, new Company("X"));
            s.addClass("disabled");
            s.find(".saveSlotOptions").hide();
            saveContainer.append(s);
            dialog.find(".page1").show()
          } catch (error) { showError(error) }
        }, showError)
      }
    }).addClass("disabled");
    dialog.find(".externalLink").clickExcl(function() { Sound.click(); var href = $(this).attr("href");
      href.startsWith("https://www.greenheartgames.com") && PlatformShim.openUrlExternal(href) });
    dialog.gdDialog({ zIndex: 3E4, disableOverlayFix: !0, close: !0, popout: !0 })
  };
  var downloadShareCode = function(shareCode, onSuccess, onError) {
      var formData = new FormData;
      formData.append("id", shareCode);
      $.ajax({
        type: "POST",
        url: getApiUrl("saves/load/gdt"),
        data: formData,
        processData: !1,
        contentType: !1,
        success: function(downloadUrl) {
          PlatformShim.ISWIN8 || (downloadUrl = downloadUrl.replace("https://", "http://"));
          var xhr = new XMLHttpRequest;
          xhr.open("GET", downloadUrl, !0);
          xhr.responseType = "arraybuffer";
          xhr.onload = function(event) {
            event = new Uint8Array(xhr.response);
            (new JSZip).loadAsync(event).then(function(zip) {
              zip.file("saveFile").async("string").then(function(saveJson) {
                zip.file("saveHeader").async("string").then(function(headerJson) {
                  var backups = {},
                    readBackup = function(backupIndex) {
                      if (5 == backupIndex) onSuccess(saveJson, headerJson, backups);
                      else {
                        var backupKey = "L" + backupIndex.toString(),
                          backupFile = zip.file(backupKey);
                        backupFile ? backupFile.async("string").then(function(backupJson) {
                          backups[backupKey] =
                            backupJson;
                          readBackup(++backupIndex)
                        }, function() { readBackup(++backupIndex) }) : readBackup(++backupIndex)
                      }
                    };
                  readBackup(1)
                }, onError)
              })
            }, onError)
          };
          xhr.onerror = function(event) { onError(event) };
          xhr.send()
        },
        error: onError
      })
    },
    importDownloadedSave = function(slotId, saveJson, headerJson, backups, disableAchievements, onSuccess, onError) { try { var header = JSON.parse(headerJson);
        header.slot = slotId;
        saveJson = fromMobileSaveJson(saveJson, slotId, disableAchievements); for (var backupKey in backups) backups[backupKey] = fromMobileSaveJson(backups[backupKey], slotId, disableAchievements); var saveBackup = function(backupIndex) { if (5 == backupIndex) DataStore.commit && DataStore.commit(), onSuccess();
          else { var backupKey = "L" + backupIndex.toString(),
              backupJson = "";
            backups[backupKey] && (backupJson = backups[backupKey]);
            DataStore.saveToSlotAsync(slotId + backupKey, backupJson, function() { saveBackup(++backupIndex) }, onError) } };
        DataStore.setValue(slotId, JSON.stringify(header));
        DataStore.saveToSlotAsync(slotId, saveJson, function() { saveBackup(1) }, onError) } catch (error) { onError(error) } },
    toCloudHeaderJson = function(headerJson, saveJson) {
      var header =
        JSON.parse(headerJson);
      header.companyName = header.name;
      delete header.name;
      header.saveTime = header.date;
      header.saveTimeIso = header.date;
      delete header.date;
      var save = JSON.parse(saveJson);
      header.level = save.company.currentLevel;
      return JSON.stringify(header)
    },
    fromCloudHeaderJson = function(headerJson) { headerJson = JSON.parse(headerJson);
      headerJson.name = headerJson.companyName;
      delete headerJson.companyName;
      headerJson.date = headerJson.saveTimeIso;
      delete headerJson.saveTime;
      delete headerJson.saveTimeIso;
      delete headerJson.level; return JSON.stringify(headerJson) },
    fromMobileSaveJson = function(saveJson, slotId, disableAchievements) {
      saveJson = JSON.parse(saveJson);
      SavegameConverter.fromMobileFormat(saveJson);
      saveJson.slot = slotId;
      saveJson.company.slot = slotId;
      saveJson.flags || (saveJson.flags = {});
      saveJson.flags.achievementsDisabled =
        disableAchievements;
      return JSON.stringify(saveJson)
    },
    toMobileSaveJson = function(saveJson) { saveJson = JSON.parse(saveJson);
      saveJson = SavegameConverter.toMobileFormat(saveJson); return JSON.stringify(saveJson) }
})();
