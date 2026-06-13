/**
 * New-game/load/save UI — màn tạo nhân vật, chọn slot load/save và context menu slot.
 *
 * Global mở rộng: UI.showNewGameView, UI.showLoadView, UI.showSaveView và các helper
 * preview nhân vật. Tên property trong save header/mod metadata là format save/API mod.
 */
(function() {
  var defaultCompanyName = "Company Name".localize(),
    isMale = void 0,
    maleBodyIndex = void 0,
    maleHeadIndex = void 0,
    femaleBodyIndex = void 0,
    femaleHeadIndex = void 0;
  // Mở màn tạo công ty mới; notification/onClose đi theo flow active notification của game.
  UI.showNewGameView = function(notification, onClose) {
    PlatformShim.execUnsafeLocalFunction(function() { $.modal.impl.o && ($.modal.impl.o.onClose = null);
      $.modal.close() });
    void 0 == isMale && (selectFemaleAppearance(), selectMaleAppearance(), selectRandomAppearance());
    var content = $("#newGameViewContent");
    content.empty();
    var template = $("#newGameViewTemplate").clone();
    template.find("#companyName").attr("value", defaultCompanyName);
    var playerName = PlatformShim.getUserName();
    playerName || (playerName = "Player Name".localize());
    template.find("#playerName").attr("value", playerName);
    template.find(".characterSexSelectionButton").toggleClass("selected",
      !1);
    isMale ? template.find(".characterSexSelectionButton.maleSex").toggleClass("selected", !0) : template.find(".characterSexSelectionButton.femaleSex").toggleClass("selected", !0);
    content.append(template);
    UI.closeAllLoadSaveViews();
    var dialog = $("#newGameView"),
      featurePanel = dialog.find(".featureSelectionPanel");
    dialog.find(".configButton").clickExcl(function() { Sound.click();
      featurePanel.hasClass("featureSelectionPanelHiddenState") ? featurePanel.removeClass("featureSelectionPanelHiddenState").addClass("featureSelectionShowState") : featurePanel.removeClass("featureSelectionShowState").addClass("featureSelectionPanelHiddenState") });
    UI.showModalContent("#newGameView", { disableCheckForNotifications: !0, onClose: function() { GameManager.company.activeNotifications.remove(notification);
        onClose && onClose() }, onOpen: function() { UI._updatePreview(); var canvasWidth = $("#canvasScrollContainer").width(),
          modalContainer = $("#simplemodal-container");
        modalContainer.removeClass("smallScreenPopup");
        1024 >= canvasWidth && modalContainer.addClass("smallScreenPopup");
        UI.maxFont(void 0, modalContainer.find(".featureSelectionPanel").find(".smallerWindowTitle"), 22) } })
  };
  // Vẽ preview nhân vật theo các index body/head đang chọn.
  UI._updatePreview = function() {
    var previewCanvas = $(".simplemodal-data").find(".characterPreviewCanvas")[0];
    previewCanvas.height = 254;
    previewCanvas.width = 360;
    previewCanvas = previewCanvas.getContext("2d");
    previewCanvas.drawImage(GameDev.ResourceManager.resources[ResourceKeys.PreviewDesk], 0, 0, 360, 254);
    previewCanvas.drawImage(UI._getChair(), 122, 22, 200, 200);
    previewCanvas.drawImage(UI._getPants(), 122, 22, 200, 200);
    previewCanvas.drawImage(UI._getHands(), 122, 22, 200, 200);
    previewCanvas.drawImage(UI._getBody(), 122, 22, 200, 200);
    previewCanvas.drawImage(UI._getHead(), 122, 22, 200, 200)
  };
  UI._getChair = function() { return GameDev.ResourceManager.resources[ResourceKeys.PreviewChair] };
  UI._getPants = function() {
    return isMale ? GameDev.ResourceManager.resources[ResourceKeys.PreviewPants1] :
      GameDev.ResourceManager.resources[ResourceKeys.PreviewPants9]
  };
  UI._getHands = function() { return isMale ? 4 === maleHeadIndex || 7 === maleHeadIndex ? GameDev.ResourceManager.resources[ResourceKeys.PreviewHands4] : 5 === maleHeadIndex || 8 === maleHeadIndex ? GameDev.ResourceManager.resources[ResourceKeys.PreviewHands5] : GameDev.ResourceManager.resources[ResourceKeys.PreviewHands1] : 12 === femaleHeadIndex ? GameDev.ResourceManager.resources[ResourceKeys.PreviewHands12] : 10 === femaleHeadIndex ? GameDev.ResourceManager.resources[ResourceKeys.PreviewHands10] : GameDev.ResourceManager.resources[ResourceKeys.PreviewHands9] };
  UI._getBody = function() { return isMale ? GameDev.ResourceManager.resources[ResourceKeys["PreviewBody" + maleBodyIndex]] : GameDev.ResourceManager.resources[ResourceKeys["PreviewBody" + femaleBodyIndex]] };
  UI._getHead = function() { return isMale ? GameDev.ResourceManager.resources[ResourceKeys["PreviewHead" + maleHeadIndex]] : GameDev.ResourceManager.resources[ResourceKeys["PreviewHead" + femaleHeadIndex]] };
  var selectRandomAppearance = function() {
      (isMale = 1 == Math.randomSign()) ? selectMaleAppearance(): selectFemaleAppearance() },
    selectMaleAppearance = function() { isMale = !0;
      maleBodyIndex = [1, 2, 3, 4, 5, 6, 7, 8].pickRandom();
      maleHeadIndex = [1, 4, 7, 5, 8].pickRandom() },
    selectFemaleAppearance = function() {
      isMale = !1;
      femaleBodyIndex = [9, 10, 11, 12].pickRandom();
      femaleHeadIndex = [12, 10, 9].pickRandom()
    };
  UI.selectSexClicked = function(sex) { Sound.click(); "random" == sex ? selectRandomAppearance() : isMale = "male" === sex;
    isMale ? ($(".femaleSex").removeClass("selected"), $(".maleSex").removeClass("selected").addClass("selected")) : ($(".maleSex").removeClass("selected"), $(".femaleSex").removeClass("selected").addClass("selected"));
    UI._updatePreview() };
  UI.nextBody = function() { Sound.click();
    isMale ? (maleBodyIndex += 1, 9 === maleBodyIndex && (maleBodyIndex = 1)) : (femaleBodyIndex += 1, 13 === femaleBodyIndex && (femaleBodyIndex = 9));
    UI._updatePreview() };
  UI.prevBody = function() {
    Sound.click();
    isMale ? (maleBodyIndex -= 1, 0 === maleBodyIndex && (maleBodyIndex = 8)) : (femaleBodyIndex -= 1, 8 === femaleBodyIndex && (femaleBodyIndex =
      12));
    UI._updatePreview()
  };
  UI.nextHead = function() { Sound.click();
    isMale ? (maleHeadIndex += 1, 9 === maleHeadIndex && (maleHeadIndex = 1)) : (femaleHeadIndex += 1, 13 === femaleHeadIndex && (femaleHeadIndex = 9));
    UI._updatePreview() };
  UI.prevHead = function() { Sound.click();
    isMale ? (maleHeadIndex -= 1, 0 === maleHeadIndex && (maleHeadIndex = 8)) : (femaleHeadIndex -= 1, 8 === femaleHeadIndex && (femaleHeadIndex = 12));
    UI._updatePreview() };
  // Chốt form tạo game mới rồi ghi các lựa chọn vào company/staff hiện tại.
  UI.closeNewGameView = function() {
    if (!Knowledge.isPlayerKnowledgeAvailable() || GameManager.useKnowledgeAnswered) {
      GameManager.useKnowledgeAnswered || Sound.click();
      GameManager.state = State.Idle;
      $("#mainBackground").fadeIn();
      $("foregroundCanvas").fadeIn();
      var formData = $(".simplemodal-data"),
        company = GameManager.company;
      company.name = formData.find("#companyName")[0].value;
      company.flags.hasCustomName = company.name != defaultCompanyName;
      company.staff[0].name = formData.find("#playerName")[0].value;
      company.staff[0].sex = isMale ? "male" : "female";
      company.staff[0].flags.body = isMale ? maleBodyIndex : femaleBodyIndex;
      company.staff[0].flags.head = isMale ? maleHeadIndex : femaleHeadIndex;
      GameManager.flags.gameLengthModifier = parseFloat(formData.find("#gameLengthSelection").val());
      company.flags.pirateMode = "on" === formData.find("#pirateModeSelection").val();
      GameManager.openSaveView();
      VisualsManager.resetAllCharacters();
      for (formData = 0; formData < company.staff.length; formData++) company.staff[formData].startAnimations();
      UI.closeModal()
    } else Sound.click(),
      UI.showUseKnowledgeFromPrevGameDialog()
  };
  UI.showUseKnowledgeFromPrevGameDialog = function() {
    var message = "Since you have played the game before you can choose to use all previously gained hints in this new game.".localize(),
      message = message + ("<br/><br/>" + "Would you like to import all previously gained hints into this game?".localize());
    $("#useKnowledgeFromPreviousGameDialog").find(".useKnowledgeFromPreviousGameMessage").html(PlatformShim.toStaticHtml(message));
    $("#useKnowledgeFromPreviousGameDialog").dialog({
      draggable: !1,
      modal: !0,
      resizable: !1,
      show: "fade",
      zIndex: 5E3,
      open: function() {
        $(this).siblings(".ui-dialog-titlebar").remove();
        $(this).find(".cancelActionButton").clickExclOnce(function() { Sound.click();
          $("#useKnowledgeFromPreviousGameDialog").dialog("close");
          GameManager.useKnowledgeAnswered = !0;
          UI.closeNewGameView() });
        $(this).find(".confirmActionButton").clickExclOnce(function() {
          Sound.click();
          $("#useKnowledgeFromPreviousGameDialog").dialog("close");
          Knowledge.usePlayerKnowledge(GameManager.company);
          GameManager.useKnowledgeAnswered = !0;
          UI.closeNewGameView()
        });
        UI.maxFont("bolder", $(this).find(".windowTitle"), 34)
      }
    })
  };
  // Tạo một thẻ slot load/save từ save header đã parse.
  UI._getElementForSaveGame = function(saveHeader, calendarCompany) {
    var saveButton = $("#loadSaveButtonTemplate").clone();
    saveButton.addClass("load");
    if (!saveHeader) return saveButton;
    if (void 0 != saveHeader.currentWeek) { var date = calendarCompany.getDate(saveHeader.currentWeek); if (saveHeader.saveTime) { var saveTimeText = $.timeago(saveHeader.saveTime);
        saveButton.find(".saveTime").text(saveTimeText).css("font-size", UI._getMaxFontSizeSimple(saveTimeText, 12, 182, 33)) } }
    "auto" == saveHeader.slot ? saveButton.find(".slot").text("Auto".localize()) : saveButton.find(".slot").text("Slot ".localize() + saveHeader.slot);
    saveButton.find(".name").text(saveHeader.companyName);
    saveHeader.pirateMode && saveButton.find(".pirateModeImage").show();
    saveTimeText = saveButton.find(".cash").text(UI.getShortNumberString(saveHeader.cash));
    0 > saveHeader.cash ? saveTimeText.addClass("red") : saveTimeText.addClass("green");
    void 0 != saveHeader.fans && saveButton.find(".fans").text(UI.getShortNumberString(saveHeader.fans) + " fans".localize());
    void 0 != date && saveButton.find(".week").text("Y{0} M{1} W{2}".localize("date display").format(date.year, date.month, date.week));
    if (!PlatformShim.ISWIN8)
      if (saveHeader.mods && 0 < saveHeader.mods.length) {
        var currentMods = ModSupport.currentMods,
          remainingModCount = saveHeader.mods.length,
          modsContainer = saveButton.find(".mods");
        modsContainer.find(".listTitle").html("Mods: ".localize());
        saveHeader.mods.forEach(function(modInfo, modIndex) { if ("techtycoon-modAPI" != modInfo.id) { var modBadge = $("<span>").clone(),
              tooltip = "{0} - {1}({2}) {3}".format(modInfo.name, modInfo.author, modInfo.id, "Version: ".localize() + modInfo.version),
              statusClass = currentMods.first(function(activeModId) { return activeModId === modInfo.id }) ? "green" : "red";
            modBadge.addClass(statusClass);
            modBadge.append(modInfo.name);
            modBadge.attr("title", tooltip);
            modsContainer.append(modBadge);
            remainingModCount == modIndex + 1 ? modsContainer.append(".") : modsContainer.append(", ") } })
      } else saveButton.find(".mods").hide();
    return saveButton
  };
  UI.closeAllLoadSaveViews = function() {
    $("#loadView").dialog("close");
    $("#saveView").dialog("close");
    $("#newGameView").dialog("close");
    $("#overwriteGameDialog").dialog("close");
    UI.closeContextMenu()
  };
  // Danh sách save hiện có; mỗi thẻ có thể load hoặc mở context menu upload/download/delete.
  UI.showLoadView = function(saveGames) {
    var content = $("#loadViewContent");
    content.empty();
    for (var calendarCompany = new Company("x"), saveIndex = 0; saveIndex < saveGames.length; saveIndex++) {
      var saveGame = saveGames[saveIndex],
        saveElement = UI._getElementForSaveGame(saveGame, calendarCompany);
      content.append(saveElement);
      var saveElementNode = saveElement.get(0);
      saveElementNode.saveGame = saveGame;
      saveElementNode.onclick = function() { Sound.click();
        this.saveGame && GameManager.reload(this.saveGame.slot, function() { Sound.playBackgroundMusic() }) };
      saveElementNode.saveGame ? saveGame = saveElementNode.saveGame.slot : (saveGame = saveIndex) && "auto" != saveGames[0].slot && saveGame++;
      (function(slotId, saveHeader) {
        saveElement.find(".saveSlotOptions").clickExcl(function(event) {
          Sound.click();
          event.stopPropagation();
          UI.showContextMenu([{ label: "Delete".localize("menu item"), icon: "./images/context menu icons/icon_save_delete.svg", action: function() { Sound.click();
              UI.deleteSaveSlot(slotId) } }], { x: event.screenX, y: event.screenY })
        })
      })(saveGame, saveElementNode.saveGame)
    }
    UI.closeAllLoadSaveViews();
    GameManager.pause(!0);
    GameManager.loadScreenOpened = !0;
    $("#loadView").dialog({
      width: 670,
      draggable: !1,
      modal: !0,
      resizable: !1,
      show: "fade",
      zIndex: 6800,
      open: function() {
        var closeButton = $(UI.closeButtonTemplate);
        closeButton.zIndex = 6900;
        closeButton.clickExclOnce(function() { Sound.click();
          $("#loadView").dialog("close");
          UI.closeContextMenu();
          GameManager.resume(!0) });
        $(this).find(".windowTitle").css({ margin: "5px 50px 5px 65px" });
        $(this).parents(".ui-dialog:first").append(closeButton);
        $(this).siblings(".ui-dialog-titlebar").remove();
        $(this).parents(".ui-dialog:first").addClass("tallWindow");
        $(this).parents(".ui-dialog:first").addClass("windowBorder");
        $(this).parents(".ui-dialog:first").removeClass("ui-widget-content")
      },
      close: function() { $(this).dialog("destroy");
        this.style.cssText = "display:none;";
        GameManager.resume(!0) }
    })
  };
  UI.deleteSaveSlot = function(slotId) {
    $("#deleteGameDialog").dialog({
      draggable: !1,
      modal: !0,
      resizable: !1,
      show: "fade",
      zIndex: 7E3,
      title: "Attention",
      open: function() {
        $(this).siblings(".ui-dialog-titlebar").remove();
        $(this).find(".cancelActionButton").clickExclOnce(function() { Sound.click();
          $("#deleteGameDialog").dialog("close") });
        $(this).find(".confirmActionButton").clickExclOnce(function() { Sound.click();
          $("#deleteGameDialog").dialog("close");
          DataStore.setValue(slotId, null);
          DataStore.saveToSlotAsync(slotId, ""); for (var backupIndex = 1; 4 >= backupIndex; backupIndex++) DataStore.saveToSlotAsync(slotId + "L" + backupIndex.toString(), "");
          DataStore.commit && DataStore.commit();
          UI.closeAllLoadSaveViews() })
      },
      close: function() { $(this).dialog("destroy");
        this.style.cssText = "display:none;" }
    })
  };
  var selectedOverwriteSlot = 0;
  // Mở danh sách slot để lưu; nếu gặp slot trống thì auto-save ngay vào slot đó.
  UI.showSaveView = function(saveGames) {
    var content = $("#saveViewContent");
    content.empty();
    $("#loadSaveButtonTemplate").get(0);
    for (var calendarCompany = new Company("x"), slotId = 1; 5 >= slotId; slotId++) {
      for (var existingSave = null, saveIndex = 0; saveIndex < saveGames.length; saveIndex++) { var candidateSave = saveGames[saveIndex]; if (candidateSave && candidateSave.slot == slotId) { existingSave = saveGames[saveIndex]; break } } saveIndex = null;
      if (existingSave) saveIndex = UI._getElementForSaveGame(existingSave, calendarCompany), saveIndex.find(".saveSlotOptions").hide();
      else { GameManager.company.slot = slotId;
        GameManager.save(GameManager.company.slot);
        GameManager.save(GameManager.company.slot + "L1"); return } content.append(saveIndex);
      saveIndex = saveIndex.get(0);
      saveIndex.saveGame = existingSave;
      saveIndex.onclick = function() {
        Sound.click();
        selectedOverwriteSlot = this.saveGame.slot;
        UI.showOverwriteView()
      }
    }
    UI.closeAllLoadSaveViews();
    $("#saveView").dialog({
      width: 630,
      draggable: !1,
      modal: !0,
      resizable: !1,
      show: "fade",
      zIndex: 6E3,
      open: function() {
        var title = $(this).find(".windowTitle");
        UI.maxFont("bolder", title, 35);
        title = $(UI.closeButtonTemplate);
        title.zIndex = 6200;
        title.clickExclOnce(function() { Sound.click();
          $("#saveView").dialog("close") });
        $(this).parents(".ui-dialog").append(title);
        $(this).siblings(".ui-dialog-titlebar").remove();
        $(this).parents(".ui-dialog:first").addClass("tallWindow");
        $(this).parents(".ui-dialog:first").addClass("windowBorder");
        $(this).parents(".ui-dialog:first").removeClass("ui-widget-content")
      },
      close: function() { $(this).dialog("destroy");
        this.style.cssText = "display:none;";
        GameManager.company.slot ? GameManager.resume(!0) : GameManager.startNewGame() }
    })
  };
  UI.showOverwriteView = function() {
    $("#overwriteGameDialog").dialog({
      draggable: !1,
      modal: !0,
      resizable: !1,
      show: "fade",
      zIndex: 7E3,
      title: "Attention",
      open: function() {
        $(this).siblings(".ui-dialog-titlebar").remove();
        $(this).find(".cancelActionButton").clickExclOnce(function() {
          Sound.click();
          $("#overwriteGameDialog").dialog("close")
        });
        $(this).find(".confirmActionButton").clickExclOnce(function() { Sound.click();
          GameManager.company.slot = selectedOverwriteSlot;
          $("#overwriteGameDialog").dialog("close");
          $("#saveView").dialog("close");
          $("#splashProgress").fadeOut();
          GameManager.save(GameManager.company.slot);
          GameManager.save(GameManager.company.slot + "L1");
          GameManager.resume(!0) })
      },
      close: function() { $(this).dialog("destroy");
        this.style.cssText = "display:none;" }
    })
  }
})();
