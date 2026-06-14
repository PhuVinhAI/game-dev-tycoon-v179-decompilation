/**
 * Dev Mod hỗ trợ kiểm thử core hiện tại.
 * Được copy sang game/mods/techtycoon-quickTest mỗi lần chạy npm run build.
 *
 * Bật trong game: Mod API + Dev Mod (Core) -> restart game.
 */
(function () {
  var TAG = "[techtycoon-devMod]";
  var DIALOG_ID = "techtycoonDevModDialog";

  function log() {
    if (typeof console !== "undefined" && console.log) {
      console.log.apply(console, arguments);
    }
  }

  function pushUnique(list, item) {
    if (list && item && list.indexOf(item) == -1) {
      list.push(item);
      return true;
    }
    return false;
  }

  function removeItem(list, item) {
    var index;
    if (!list || !item) return;
    index = list.indexOf(item);
    if (index != -1) list.splice(index, 1);
  }

  function getCompany() {
    return typeof GameManager !== "undefined" && GameManager.company ? GameManager.company : null;
  }

  function getAllResearchItems() {
    return typeof Research !== "undefined" && Research.getAllItems ? Research.getAllItems() : [];
  }

  function showToast(text) {
    var company = getCompany();
    if (company && company.notifications && typeof Notification !== "undefined") {
      company.notifications.push(new Notification("Dev Mod", text));
    }
    log(TAG, text);
  }

  function refreshStatusBar() {
    if (typeof UI !== "undefined" && UI.updateStatusBar && getCompany()) {
      UI.updateStatusBar(GameManager.company);
    }
    if (typeof VisualsManager !== "undefined" && VisualsManager.updatePoints) {
      VisualsManager.updatePoints();
    }
  }

  function unlockResearchItem(company, item) {
    if (!item || item === Research.ResearchTopicItem) return false;
    removeItem(company.availableResearch, item);
    return pushUnique(company.researchCompleted, item);
  }

  function unlockProgressFlags(company) {
    company.flags || (company.flags = {});
    company.researchEnabled = true;
    company.trainingEnabled = true;
    company.flags.contractsEnabled = true;
    company.flags.mediumContractsEnabled = true;
    company.flags.largeContractsEnabled = true;
    company.flags.publishersEnabled = true;
    company.flags.trainingV2Enabled = true;
    company.flags.trainingV3Enabled = true;
    company.flags.dTSpecialistTrainingEnabled = true;
    company.flags.customHardwareResearched = true;
    company.flags.grid = true;
    company.flags.graphicsV6 = true;
    company.flags.graphicsV7 = true;
    company.flags.multiPlatformOptimizeResearchAvailable = true;
    company.flags.oculusRiftAnnounced = true;
    company.flags.customConference = true;
  }

  function unlockAllResearch() {
    var company = getCompany();
    var items;
    var count = 0;
    if (!company) return 0;
    unlockProgressFlags(company);
    items = getAllResearchItems();
    for (var i = 0; i < items.length; i++) {
      if (unlockResearchItem(company, items[i])) count++;
    }
    company.availableResearch = company.availableResearch.filter(function (item) {
      return item === Research.ResearchTopicItem;
    });
    if (Research.opportunityInternet) count += unlockResearchItem(company, Research.opportunityInternet) ? 1 : 0;
    if (Research.grid) count += unlockResearchItem(company, Research.grid) ? 1 : 0;
    if (Research.sublicenseEngines) count += unlockResearchItem(company, Research.sublicenseEngines) ? 1 : 0;
    if (Research.hardware) count += unlockResearchItem(company, Research.hardware) ? 1 : 0;
    if (Research.MMO) count += unlockResearchItem(company, Research.MMO) ? 1 : 0;
    if (Research.AAA) count += unlockResearchItem(company, Research.AAA) ? 1 : 0;
    if (Research.ProductPlacement1) {
      pushUnique(company.specialItems, Research.ProductPlacement1);
      company.flags.productPlacement1Active = true;
    }
    return count;
  }

  function unlockAllTopics() {
    var company = getCompany();
    var topics = typeof Topics !== "undefined" && Topics.topics ? Topics.topics : [];
    var count = 0;
    if (!company) return 0;
    for (var i = 0; i < topics.length; i++) {
      if (pushUnique(company.topics, topics[i])) count++;
    }
    return count;
  }

  function unlockAllPlatforms() {
    var company = getCompany();
    var platforms = typeof Platforms !== "undefined" && Platforms.allPlatforms ? Platforms.allPlatforms : [];
    var count = 0;
    if (!company) return 0;
    for (var i = 0; i < platforms.length; i++) {
      removeItem(company.availablePlatforms, platforms[i]);
      if (pushUnique(company.licencedPlatforms, platforms[i])) count++;
    }
    return count;
  }

  function unlockLabs() {
    var company = getCompany();
    var previousLevel;
    if (!company) return;
    previousLevel = company.currentLevel;
    company.currentLevel = 4;
    company.maxStaff = Math.max(company.maxStaff || 1, 7);
    company.flags.customHardwareResearched = true;
    company.flags.hwLabUnlocked = true;
    company.flags.rndLabUnlocked = true;
    company.flags.hwBudget = company.flags.hwBudget || 0;
    company.flags.rndBudget = company.flags.rndBudget || 0;
    company.flags.fractionalHwLabCosts = 0;
    company.flags.fractionalRndLabCosts = 0;
    company.flags.currentZone = company.flags.currentZone === 0 || company.flags.currentZone === 2 ? company.flags.currentZone : 1;
    if (typeof VisualsManager !== "undefined") {
      if (previousLevel != 4 && VisualsManager.nextLevel) {
        VisualsManager.nextLevel();
      } else {
        if (VisualsManager.loadStage) VisualsManager.loadStage(true);
        if (VisualsManager.refreshLabCrew) VisualsManager.refreshLabCrew();
        if (VisualsManager.updateProjectStatusCards) VisualsManager.updateProjectStatusCards();
      }
    }
  }

  function getAllEngineParts(company) {
    var parts = [];
    var items = getAllResearchItems();
    if (typeof General !== "undefined" && General.getAvailableEngineParts && company) {
      return General.getAvailableEngineParts(company);
    }
    for (var i = 0; i < items.length; i++) {
      if (items[i] && Research.getEnginePoints(items[i]) != 0 && Research.getEngineCost(items[i]) != 0) {
        parts.push(items[i]);
      }
    }
    return parts;
  }

  function getEngineTechLevel(parts) {
    var total = 0;
    var count = 0;
    for (var i = 0; i < parts.length; i++) {
      if (typeof parts[i].techLevel !== "undefined") {
        total += parts[i].techLevel;
        count++;
      }
    }
    return count ? total / count : 0;
  }

  function getEngineCost(parts) {
    var total = 0;
    for (var i = 0; i < parts.length; i++) {
      total += Research.getEngineCost(parts[i]);
    }
    return total;
  }

  function createFullEngine() {
    var company = getCompany();
    var parts;
    var engine;
    if (!company) return null;
    unlockAllResearch();
    parts = getAllEngineParts(company);
    if (!parts.length) return null;
    engine = {
      id: company.engines.length + 1,
      name: "Dev Engine - Full Features",
      parts: parts,
      techLevel: getEngineTechLevel(parts),
      costs: getEngineCost(parts),
      releaseWeek: company.currentWeek || 0
    };
    company.engines.push(engine);
    for (var i = 0; i < parts.length; i++) {
      if (typeof parts[i].experience === "undefined") parts[i].experience = 0;
      pushUnique(company.engineParts, parts[i]);
    }
    if (typeof TechTycoon !== "undefined" && TechTycoon.fire && TechTycoon.eventKeys && TechTycoon.eventKeys.gameplay) {
      TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.engineFinished, { company: company, engine: engine });
    }
    return engine;
  }

  function unlockAllFeaturesAndCreateEngine() {
    var company = getCompany();
    var researchCount;
    var topicCount;
    var platformCount;
    var engine;
    if (!company) {
      showToast("Chưa có công ty đang chạy. Hãy bắt đầu hoặc load game trước.");
      return;
    }
    researchCount = unlockAllResearch();
    topicCount = unlockAllTopics();
    platformCount = unlockAllPlatforms();
    unlockLabs();
    engine = createFullEngine();
    refreshStatusBar();
    showToast("Đã mở khóa: " + researchCount + " research, " + topicCount + " chủ đề, " + platformCount + " nền tảng" + (engine ? ", engine đầy đủ: " + engine.name : "."));
  }

  function unlockCoreProgression() {
    var company = getCompany();
    if (!company) return;
    unlockProgressFlags(company);
    unlockResearchItem(company, Research.CustomEngine);
    unlockResearchItem(company, Research.MediumSizeGames);
    unlockResearchItem(company, Research.LargeSizeGames);
    unlockResearchItem(company, Research.AAA);
    unlockResearchItem(company, Research.TargetAudience);
    unlockResearchItem(company, Research.Sequels);
    unlockResearchItem(company, Research.CasualGames);
    unlockResearchItem(company, Research.Marketing);
    unlockResearchItem(company, Research.MultiGenre);
    unlockResearchItem(company, Research.MultiPlatform);
    unlockResearchItem(company, Research.MMO);
    refreshStatusBar();
    showToast("Đã mở khóa các mốc gameplay chính.");
  }

  function openResearchList() {
    var company = getCompany();
    if (!company) return;
    company.researchEnabled = true;
    if (Research.checkForNewResearch) Research.checkForNewResearch();
    refreshStatusBar();
    showToast("Đã bật research và quét research khả dụng.");
  }

  function addButton(container, id, text, action) {
    var button = $("<div></div>");
    button.attr("id", id);
    button.addClass("selectorButton whiteButton");
    button.css({
      "margin-left": "50px",
      width: "450px",
      "min-height": "34px",
      "line-height": "26px",
      "padding-top": "6px",
      "padding-bottom": "6px"
    });
    button.text(text);
    button.clickExcl(function () {
      Sound.click();
      action();
    });
    container.append(button);
  }

  function ensureDialog() {
    var dialog = $("#" + DIALOG_ID);
    if (dialog.length) return dialog;
    dialog = $("<div></div>");
    dialog.attr("id", DIALOG_ID);
    dialog.addClass("windowBorder tallWindow");
    dialog.css({ "z-index": "5400", overflow: "auto", display: "none" });
    dialog.append($("<div></div>").addClass("windowTitle smallerWindowTitle").text("Dev Mod"));
    dialog.append($("<div></div>").css({ "margin-left": "50px", width: "450px" }).text("Công cụ dev để mở khóa nhanh state game hiện tại. Không tự cấp tiền và không đổi tốc độ game."));
    addButton(dialog, "devModUnlockAll", "Mở khóa tất cả + tạo engine đầy đủ", unlockAllFeaturesAndCreateEngine);
    addButton(dialog, "devModFullEngine", "Tạo engine đầy đủ", function () {
      var engine = createFullEngine();
      refreshStatusBar();
      showToast(engine ? "Đã tạo engine đầy đủ: " + engine.name : "Không tạo được engine đầy đủ.");
    });
    addButton(dialog, "devModUnlockResearch", "Mở khóa toàn bộ research", function () {
      showToast("Đã mở khóa " + unlockAllResearch() + " research.");
      refreshStatusBar();
    });
    addButton(dialog, "devModUnlockTopics", "Mở khóa toàn bộ chủ đề", function () {
      showToast("Đã mở khóa " + unlockAllTopics() + " chủ đề.");
      refreshStatusBar();
    });
    addButton(dialog, "devModUnlockPlatforms", "Mở khóa toàn bộ nền tảng", function () {
      showToast("Đã mở khóa " + unlockAllPlatforms() + " nền tảng.");
      refreshStatusBar();
    });
    addButton(dialog, "devModUnlockLabs", "Mở khóa level 4 + Hardware/R&D lab", function () {
      unlockLabs();
      showToast("Đã mở khóa level 4, Hardware Lab và R&D Lab.");
    });
    addButton(dialog, "devModCoreProgression", "Mở khóa các mốc gameplay chính", unlockCoreProgression);
    addButton(dialog, "devModRefreshResearch", "Bật research và quét research mới", openResearchList);
    $("body").append(dialog);
    return dialog;
  }

  function showDevDialog() {
    var dialog = ensureDialog();
    GameManager.resume(true);
    dialog.gdDialog({
      popout: true,
      close: true,
      zIndex: 5400,
      onClose: function () {
        GameManager.resume(true);
      }
    });
  }

  function addContextMenuItem(event) {
    if (!event || !event.items) return;
    event.items.push({
      label: "Dev Mod...",
      action: function () {
        Sound.click();
        showDevDialog();
      }
    });
  }

  function onReady() {
    log(TAG, "active - core dev mod");
    if (typeof PlatformShim !== "undefined" && PlatformShim.getFullVersionString) {
      log(TAG, "build:", PlatformShim.getFullVersionString());
    }
    ensureDialog();
    TechTycoon.on(TechTycoon.eventKeys.ui.contextMenuShowing, addContextMenuItem);
    TechTycoon.on(TechTycoon.eventKeys.mod.loadError, function (e) {
      log(TAG, "mod load error", e);
    });
  }

  if (typeof TechTycoon !== "undefined") {
    onReady();
  } else {
    log(TAG, "Thiếu TechTycoon - hãy bật techtycoon-modAPI.");
  }
})();
