/**
 * Steam Workshop panel — upload mod mới hoặc update item đã publish từ Mods dialog.
 *
 * File chỉ nối UI form với Greenworks API; mọi tên field/package.json giữ nguyên vì là
 * hợp đồng với mod package và Steam Workshop metadata.
 */
(function() {
  UI._prepareGreenworks = function() {
    if (GameFlags.IS_STEAM && "undefined" != typeof Greenworks && Greenworks && Greenworks.available) {
      var modsPanel = $("#modsPanel");
      modsPanel.find("#modsPanelActions").show();
      var modsTabButton = modsPanel.find("#modsPanelButtonMods"),
        workshopButton = modsPanel.find("#modsPanelButtonWorkshop"),
        uploadTabButton = modsPanel.find("#modsPanelButtonUpload"),
        publishButton = modsPanel.find("#modsPanelButtonPublishNow"),
        updateTabButton = modsPanel.find("#modsPanelButtonUpdate"),
        updateButton = modsPanel.find("#modsPanelButtonUpdateNow"),
        uploadFolderInput = modsPanel.find("#ugcModFolder"),
        uploadFolderNameInput = modsPanel.find("#ugcModFolderName"),
        uploadTitleInput = modsPanel.find("#ugcModTitle"),
        uploadDescInput = modsPanel.find("#ugcModDesc"),
        uploadImageNameInput = modsPanel.find("#ugcModImageName"),
        uploadImageInput = modsPanel.find("#ugcModImage"),
        uploadImagePreview = modsPanel.find("#ugcModImagePreview"),
        updateFolderInput = modsPanel.find("#ugcModFolderUpd"),
        updateFolderNameInput = modsPanel.find("#ugcModFolderNameUpd"),
        updateTitleInput = modsPanel.find("#ugcModTitleUpd"),
        updateDescInput = modsPanel.find("#ugcModDescUpd"),
        updateImageNameInput = modsPanel.find("#ugcModImageNameUpd"),
        updateImageInput = modsPanel.find("#ugcModImageUpd"),
        updateImagePreview = modsPanel.find("#ugcModImagePreviewUpd"),
        updateInputFields = modsPanel.find("#modsPanelWorkshopUpdateInputFields"),
        workshopList = modsPanel.find("#ugcMods"),
        browseFolderUploadButton = modsPanel.find("#browseForButtonUpload"),
        browseImageUploadButton = modsPanel.find("#browseForImageButtonUpload"),
        browseFolderUpdateButton = modsPanel.find("#browseForButtonUpdate"),
        browseImageUpdateButton = modsPanel.find("#browseForImageButtonUpdate"),
        uploadRequiredInputs = modsPanel.find(".ugcModUploadInputFieldR"),
        updateRequiredInputs = modsPanel.find(".ugcModUpdateInputFieldR"),
        uploadStatus = modsPanel.find("#modsPanelUploadStatus"),
        updateStatus = modsPanel.find("#modsPanelUploadStatusUpd"),
        panelItems = modsPanel.find(".modsPanelItem"),
        modsPanelPage = modsPanel.find("#modsPanelMods"),
        uploadPanelPage = modsPanel.find("#modsPanelUpload"),
        updatePanelPage = modsPanel.find("#modsPanelUpdate"),
        workshopAgreementLink = modsPanel.find(".workshoplegalagreement"),
        moddingAgreementLink = modsPanel.find(".moddinglegalagreement"),
        uploadPackageValid = !1,
        updatePackageValid = !1;
      modsTabButton.clickExcl(function() { Sound.click();
        panelItems.hide();
        modsPanelPage.show() });
      workshopButton.clickExcl(function() { Sound.click();
        Greenworks.showOverlay() });
      uploadTabButton.clickExcl(function() { Sound.click();
        panelItems.hide();
        uploadPanelPage.show() });
      updateTabButton.clickExcl(function() {
        Sound.click();
        panelItems.hide();
        updatePanelPage.show();
        clearChildren(workshopList);
        resetForm(!1);
        resetForm(!0);
        workshopList.append($(document.createElement("li")).text("Please wait...".localize()));
        loadPublishedItems()
      });
      browseFolderUploadButton.clickExcl(function() { Sound.click();
        uploadFolderInput.click() });
      browseImageUploadButton.clickExcl(function() { Sound.click();
        uploadImageInput.click() });
      browseFolderUpdateButton.clickExcl(function() { Sound.click();
        updateFolderInput.click() });
      browseImageUpdateButton.clickExcl(function() { Sound.click();
        updateImageInput.click() });
      uploadRequiredInputs.bind("change focus input click", function(event) { updateSubmitAvailability(!1) });
      updateRequiredInputs.bind("change focus input click", function(event) { updateSubmitAvailability(!0) });
      workshopAgreementLink.clickExcl(function() { PlatformShim.openUrlExternal("http://steamcommunity.com/sharedfiles/workshoplegalagreement") });
      moddingAgreementLink.clickExcl(function() { PlatformShim.openUrlExternal("http://www.greenheartgames.com/legal/game-dev-tycoon-modding-agreement/") });
      uploadFolderInput.bind("change focus input click", function(event) { var folderPath = $(this).val();
        uploadFolderNameInput.val(folderPath); "change" === event.type && (uploadStatus.text("Reading package.json...".localize()), (event = Greenworks.readPackageJsonAsObject(folderPath)) ? (uploadPackageValid = !0, uploadTitleInput.val(event.name), uploadDescInput.val(event.description), uploadStatus.text("Idle".localize())) : (uploadPackageValid = !1, uploadStatus.text("Error. Invalid Game Dev Tycoon Mod!".localize())), updateSubmitAvailability(!1)) });
      updateFolderInput.bind("change input focus click", function(event) {
        var folderPath =
          $(this).val();
        updateFolderNameInput.val(folderPath);
        "change" === event.type && (updateStatus.text("Reading package.json...".localize()), Greenworks.readPackageJsonAsObject(folderPath) ? (updatePackageValid = !0, updateStatus.text("Idle".localize())) : (updatePackageValid = !1, updateStatus.text("Error. Invalid Game Dev Tycoon Mod!".localize())), updateSubmitAvailability(!0))
      });
      uploadImageInput.bind("change input focus click", function() { uploadImageNameInput.val($(this).val());
        uploadImagePreview.attr("src", $(this).val()) });
      updateImageInput.bind("change input focus click", function() { updateImageNameInput.val($(this).val());
        updateImagePreview.attr("src", $(this).val()) });
      var clearChildren = function(element) { element.children().each(function(index) { 0 <= index && $(this).remove() }) },
        clearSelection = function(element) {
          element.children().each(function(index) {
            0 <=
              index && $(this).removeClass("selected")
          })
        },
        resetForm = function(isUpdate) { isUpdate ? (updateTitleInput.val(""), updateDescInput.val(""), updateFolderInput.val(""), updateFolderNameInput.val(""), updateImageInput.val(""), updateImageNameInput.val(""), updateImagePreview.attr("src", ""), updatePackageValid = !1, updateSubmitAvailability(!0)) : (uploadTitleInput.val(""), uploadDescInput.val(""), uploadFolderInput.val(""), uploadFolderNameInput.val(""), uploadImageInput.val(""), uploadImageNameInput.val(""), uploadImagePreview.attr("src", ""), uploadPackageValid = !1, updateSubmitAvailability(!1)) },
        setSubmitEnabled = function(enabled, isUpdate) {
          enabled ? !0 === isUpdate ? updateButton.hasClass("modsPanelWorkshopButtoDisabled") && updateButton.removeClass("modsPanelWorkshopButtoDisabled").addClass("modsPanelWorkshopButton") : publishButton.hasClass("modsPanelWorkshopButtoDisabled") && publishButton.removeClass("modsPanelWorkshopButtoDisabled").addClass("modsPanelWorkshopButton") :
            !0 === isUpdate ? updateButton.hasClass("modsPanelWorkshopButton") && updateButton.removeClass("modsPanelWorkshopButton").addClass("modsPanelWorkshopButtoDisabled") : publishButton.hasClass("modsPanelWorkshopButton") && publishButton.removeClass("modsPanelWorkshopButton").addClass("modsPanelWorkshopButtoDisabled")
        },
        setFieldsEnabled = function(enabled, isUpdate) {
          isUpdate ? enabled ? (updateTitleInput.is(":disabled") && updateTitleInput.removeAttr("disabled"), updateDescInput.is(":disabled") && updateDescInput.removeAttr("disabled"), updateImageInput.is(":disabled") && updateImageInput.removeAttr("disabled"), updateFolderInput.is(":disabled") && updateFolderInput.removeAttr("disabled"), workshopList.find("li").each(function() { $(this).text($(this).attr("wstitle")) }),
            workshopList.find("#wsModPleaseWait").remove()) : (updateTitleInput.attr("disabled", !0), updateDescInput.attr("disabled", !0), updateImageInput.attr("disabled", !0), updateFolderInput.attr("disabled", !0), workshopList.find("li").each(function() { $(this).text("") }), workshopList.append($(document.createElement("li")).text("Please wait...".localize()).attr("id", "wsModPleaseWait"))) : enabled ? (uploadTitleInput.is(":disabled") && uploadTitleInput.removeAttr("disabled"), uploadDescInput.is(":disabled") && uploadDescInput.removeAttr("disabled"), uploadImageInput.is(":disabled") && uploadImageInput.removeAttr("disabled"), uploadFolderInput.is(":disabled") && uploadFolderInput.removeAttr("disabled")) : (uploadTitleInput.attr("disabled", !0), uploadDescInput.attr("disabled",
            !0), uploadImageInput.attr("disabled", !0), uploadFolderInput.attr("disabled", !0))
        },
        updateSubmitAvailability = function(isUpdate) { var canSubmit = !1;
          isUpdate ? canSubmit = updatePackageValid : (canSubmit = "" != uploadTitleInput.val().trim() && uploadPackageValid, canSubmit &= "" != uploadFolderInput.val().trim());
          setSubmitEnabled(canSubmit, isUpdate) };
      clearChildren(workshopList);
      resetForm(!1);
      resetForm(!0);
      workshopList.append($(document.createElement("li")).text("Please wait...".localize()));
      updateInputFields.css("opacity", "0");
      var loadPublishedItems = function() {
          setSubmitEnabled(!1, !0);
          Greenworks.getPublishedItems(function(items) {
            if (items) {
              clearChildren(workshopList);
              for (var itemIndex = 0; itemIndex < items.length; itemIndex++) {
                var item = items[itemIndex],
                  item = $(document.createElement("li")).text(item.title).attr({
                    wsTitle: item.title,
                    wsDesc: item.description,
                    wsId: item.publishedFileId,
                    wsFile: Greenworks.extractFilename(item.fileName,
                      !1)
                  }).addClass("workshopItem active").css({ display: "block" });
                item.clickExcl(function() { resetForm(!0); var publishedFileId = $(this).attr("wsId"),
                    title = $(this).attr("wsTitle"),
                    description = $(this).attr("wsDesc");
                  $(this).attr("wsFile");
                  clearSelection(workshopList);
                  $(this).addClass("selected");
                  updateTitleInput.val(title);
                  updateDescInput.val(description);
                  updateInputFields.css("opacity", 0 < publishedFileId.length ? "1" : "0") });
                workshopList.append(item)
              }
              1 > items.length ? workshopList.append($(document.createElement("li")).text("No Mods found.".localize())) : workshopList.children().first().click()
            }
            updateSubmitAvailability(!0)
          })
        },
        publishOrUpdate = function(trigger, isUpdate) {
          if (!0 !== publishInProgress) {
            publishInProgress = !0;
            setSubmitEnabled(!1, isUpdate);
            setFieldsEnabled(!1, isUpdate);
            var missingFields = [],
              statusText = "";
            isUpdate || ("" == uploadFolderInput.val().trim() &&
              missingFields.push("Folder".localize()), "" == uploadTitleInput.val().trim() && missingFields.push("Title".localize()));
            var statusElement = isUpdate ? updateStatus : uploadStatus;
            if (0 >= missingFields.length)
              if (statusText = isUpdate ? "Updating...".localize() : "Publishing...".localize(), statusElement.text(statusText), isUpdate) { var publishedFileId = workshopList.find("li.selected").attr("wsId");
                Greenworks.createArchiveAndPublishUpdate({ name: updateTitleInput.val(), desc: updateDescInput.val(), image: updateImageInput.val(), folder: updateFolderInput.val(), pid: publishedFileId, createImage: !0, updateJson: !0 }, function(message) { statusElement.text(message) }, function() { statusElement.text("Update done".localize());
                  updateSubmitAvailability(!0);
                  setFieldsEnabled(!0, !0);
                  publishInProgress = !1;
                  setTimeout(function() { statusElement.text("Idle".localize()) }, 2500);
                  Greenworks.showOverlay(publishedFileId) }) } else Greenworks.createArchiveAndPublish({
                name: uploadTitleInput.val(),
                desc: uploadDescInput.val(),
                image: uploadImageInput.val(),
                folder: uploadFolderInput.val(),
                createImage: !0,
                updateJson: !0
              }, function(message) { statusElement.text(message) }, function(result) { statusElement.text("Publish done".localize());
                updateSubmitAvailability(!1);
                setFieldsEnabled(!0, !1);
                publishInProgress = !1;
                resetForm(!1);
                setTimeout(function() { statusElement.text("Idle".localize()) }, 2500);
                Greenworks.showOverlay(result.id) });
            else statusText = "Error. Missing {0}".localize().format(missingFields.join(", ")), statusElement.text(statusText), updateSubmitAvailability(isUpdate), setFieldsEnabled(!0, isUpdate), publishInProgress = !1, setTimeout(function() { statusElement.text("Idle".localize()) }, 2500)
          }
        },
        publishInProgress = !1;
      publishButton.clickExcl(function() {
        $(this).hasClass("modsPanelWorkshopButtoDisabled") || (Sound.click(), publishOrUpdate(this,
          !1))
      });
      updateButton.clickExcl(function() { $(this).hasClass("modsPanelWorkshopButtoDisabled") || (Sound.click(), publishOrUpdate(this, !0)) });
      panelItems.hide();
      modsPanelPage.show();
      updateSubmitAvailability(!1);
      updateSubmitAvailability(!0)
    }
  }
})();
