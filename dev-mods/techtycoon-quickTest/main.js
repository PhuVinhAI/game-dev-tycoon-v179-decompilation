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

  function getChassisSlotCount(chassis, category) {
    return chassis && chassis.slots && 0 < chassis.slots[category] ? chassis.slots[category] : 1;
  }

  function getBestWorkstationChassis() {
    var chassisList = typeof WorkstationService !== "undefined" && WorkstationService.getAllChassis ? WorkstationService.getAllChassis() : [];
    var best = null;
    for (var i = 0; i < chassisList.length; i++) {
      var chassis = chassisList[i];
      if (!chassis) continue;
      var totalSlots = 0;
      var categories = WorkstationService.getPartCategories();
      for (var c = 0; c < categories.length; c++) totalSlots += getChassisSlotCount(chassis, categories[c]);
      if (!best) {
        best = chassis;
        continue;
      }
      var bestSlots = 0;
      for (var b = 0; b < categories.length; b++) bestSlots += getChassisSlotCount(best, categories[b]);
      if (chassis.tierMax > best.tierMax || chassis.tierMax === best.tierMax && totalSlots > bestSlots || chassis.tierMax === best.tierMax && totalSlots === bestSlots && (chassis.cost || 0) > (best.cost || 0)) best = chassis;
    }
    return best;
  }

  function getBestPartForCategory(category, tierMax) {
    var parts = typeof WorkstationService !== "undefined" && WorkstationService.getAllParts ? WorkstationService.getAllParts() : [];
    var best = null;
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];
      if (!part || part.category !== category) continue;
      if (part.tier > tierMax) continue;
      if (!best) {
        best = part;
        continue;
      }
      if (part.tier > best.tier || part.tier === best.tier && (part.cost || 0) > (best.cost || 0) || part.tier === best.tier && (part.cost || 0) === (best.cost || 0) && part.name < best.name) best = part;
    }
    return best;
  }

  function getBestPartsForChassis(chassis, category) {
    var count = getChassisSlotCount(chassis, category),
      best = getBestPartForCategory(category, chassis.tierMax),
      ids = [],
      costs = [];
    for (var i = 0; i < count; i++) {
      ids.push(best ? best.id : null);
      costs.push(best ? best.cost || 0 : 0);
    }
    return { ids: ids, costs: costs };
  }

  function replaceAllWorkstationsWithBest() {
    var company = getCompany();
    if (!company) {
      showToast("Chưa có công ty đang chạy. Hãy bắt đầu hoặc load game trước.");
      return;
    }
    if (typeof WorkstationService === "undefined" || !WorkstationService.getAllChassis || !WorkstationService.getAllParts) {
      showToast("WorkstationService chưa sẵn sàng.");
      return;
    }
    var bestChassis = getBestWorkstationChassis();
    if (!bestChassis) {
      showToast("Không tìm thấy chassis khả dụng.");
      return;
    }
    var categories = WorkstationService.getPartCategories();
    company.workstations = WorkstationService.normalizeCompanyWorkstations(company);
    var maxSlot = WorkstationService.getMaxStaffSlot(company);
    var count = 0;
    for (var slot = 0; slot <= maxSlot; slot++) {
      var occupied = slot === 0 || WorkstationService.isSlotOccupied(company, slot);
      var workstation = WorkstationService.createWorkstation(slot, bestChassis.id, null, occupied);
      workstation.parts = {};
      workstation.partCostBasis = {};
      for (var i = 0; i < categories.length; i++) {
        var category = categories[i];
        var partsData = getBestPartsForChassis(bestChassis, category);
        workstation.parts[category] = partsData.ids;
        workstation.partCostBasis[category] = partsData.costs;
      }
      workstation.chassisCostBasis = bestChassis.cost || 0;
      company.workstations[slot] = workstation;
      count++;
    }
    refreshStatusBar();
    if (typeof VisualsManager !== "undefined" && VisualsManager.loadStage) VisualsManager.loadStage(true);
    showToast("Đã thay " + count + " máy trạm thành " + bestChassis.name.localize() + " với linh kiện tối đa.");
  }

  function seedReleasedGamesIfNeeded(company, desiredCount) {
    desiredCount = desiredCount || 3;
    var existing = (company.gameLog || []).length;
    if (existing >= desiredCount) return 0;
    var toCreate = desiredCount - existing;
    var created = 0;
    var topics = company.topics && company.topics.length ? company.topics : (typeof Topics !== "undefined" && Topics.topics ? Topics.topics : []);
    var genres = typeof GameGenre !== "undefined" && GameGenre.getAll ? GameGenre.getAll() : [];
    var platforms = company.licencedPlatforms && company.licencedPlatforms.length ? company.licencedPlatforms : (typeof Platforms !== "undefined" && Platforms.allPlatforms ? Platforms.allPlatforms : []);
    var engines = company.engines || [];
    var savedConferenceHype = company.conferenceHype;
    for (var i = 0; i < toCreate; i++) {
      var game = new Game(company);
      game.title = "Dev Game " + (existing + i + 1);
      game.state = GameState.released;
      game.releaseWeek = Math.max(0, Math.floor(company.currentWeek || 0) - 10 * (i + 1));
      game.score = Math.floor(7 + Math.random() * 4);
      game.reviews = [{ score: game.score, text: "Good".localize() }];
      game.gameSize = "small";
      game.targetAudience = "everyone";
      game.topic = topics.length ? topics[Math.floor(Math.random() * topics.length)] : void 0;
      game.genre = genres.length ? genres[Math.floor(Math.random() * genres.length)] : void 0;
      game.platforms = platforms.length ? [platforms[Math.floor(Math.random() * platforms.length)]] : [];
      game.engine = engines.length ? engines[Math.floor(Math.random() * engines.length)] : void 0;
      game.totalSalesCash = 1e6;
      game.currentSalesCash = 1e6;
      game.unitsSold = 1e5;
      game.revenue = 1e6;
      game.soldOut = true;
      game.costs = 5e4;
      game.technologyPoints = 100;
      game.designPoints = 100;
      game.bugs = 0;
      game.hypePoints = 0;
      game.flags = {};
      game.features = [];
      game.missionLog = [];
      game.featureLog = [];
      company.gameLog.push(game);
      created++;
    }
    company.conferenceHype = savedConferenceHype;
    return created;
  }

  function unlockAllFeaturesAndCreateEngine() {
    var company = getCompany();
    var researchCount;
    var topicCount;
    var platformCount;
    var engine;
    var seededGames;
    if (!company) {
      showToast("Chưa có công ty đang chạy. Hãy bắt đầu hoặc load game trước.");
      return;
    }
    researchCount = unlockAllResearch();
    topicCount = unlockAllTopics();
    platformCount = unlockAllPlatforms();
    unlockLabs();
    engine = createFullEngine();
    seededGames = seedReleasedGamesIfNeeded(company, 3);
    refreshStatusBar();
    showToast("Đã mở khóa: " + researchCount + " research, " + topicCount + " chủ đề, " + platformCount + " nền tảng" + (engine ? ", engine đầy đủ: " + engine.name : ".") + (seededGames ? " Tạo thêm " + seededGames + " game đã phát hành." : ""));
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
    addButton(dialog, "devModMaxWorkstations", "Thay toàn bộ máy trạm thành xịn nhất", replaceAllWorkstationsWithBest);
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
