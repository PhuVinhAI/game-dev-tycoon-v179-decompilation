/**
 * Dev Mod hỗ trợ kiểm thử core hiện tại.
 * Sửa trực tiếp tệp này. Desktop và web QuickTest dùng cùng mã nguồn.
 *
 * Bật Mod API và Dev Mod (Core) trên desktop, hoặc chạy npm run web -- --quick-test.
 */
{
  const TAG = "[techtycoon-devMod]";
  const DIALOG_ID = "techtycoonDevModDialog";

  const log = function () {
    if (typeof console !== "undefined" && console.log) {
      console.log.apply(console, arguments);
    }
  };

  const pushUnique = function (list, item) {
    if (list && item && list.indexOf(item) == -1) {
      list.push(item);
      return true;
    }
    return false;
  };

  const removeItem = function (list, item) {
    let index;
    if (!list || !item) return;
    index = list.indexOf(item);
    if (index != -1) list.splice(index, 1);
  };

  const getCompany = function () {
    return typeof GameManager !== "undefined" && GameManager.company ? GameManager.company : null;
  };

  const getAllResearchItems = function () {
    return typeof Research !== "undefined" && Research.getAllItems ? Research.getAllItems() : [];
  };

  const showToast = function (text) {
    $("#" + DIALOG_ID + " .quickTestStatus").text(text);
    log(TAG, text);
  };

  const refreshStatusBar = function () {
    if (typeof UI !== "undefined" && UI.updateStatusBar && getCompany()) {
      UI.updateStatusBar(GameManager.company);
    }
    if (typeof VisualsManager !== "undefined" && VisualsManager.updatePoints) {
      VisualsManager.updatePoints();
    }
  };

  const unlockResearchItem = function (company, item) {
    if (!item || item === Research.ResearchTopicItem) return false;
    removeItem(company.availableResearch, item);
    return pushUnique(company.researchCompleted, item);
  };

  const unlockProgressFlags = function (company) {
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
  };

  const unlockAllResearch = function () {
    const company = getCompany();
    let items;
    let count = 0;
    if (!company) return 0;
    unlockProgressFlags(company);
    items = getAllResearchItems();
    for (let i = 0; i < items.length; i++) {
      if (unlockResearchItem(company, items[i])) count++;
    }
    company.availableResearch = company.availableResearch.filter((item) => {
      return item === Research.ResearchTopicItem;
    });
    if (Research.opportunityInternet)
      count += unlockResearchItem(company, Research.opportunityInternet) ? 1 : 0;
    if (Research.grid) count += unlockResearchItem(company, Research.grid) ? 1 : 0;
    if (Research.sublicenseEngines)
      count += unlockResearchItem(company, Research.sublicenseEngines) ? 1 : 0;
    if (Research.hardware) count += unlockResearchItem(company, Research.hardware) ? 1 : 0;
    if (Research.MMO) count += unlockResearchItem(company, Research.MMO) ? 1 : 0;
    if (Research.AAA) count += unlockResearchItem(company, Research.AAA) ? 1 : 0;
    if (Research.ProductPlacement1) {
      pushUnique(company.specialItems, Research.ProductPlacement1);
      company.flags.productPlacement1Active = true;
    }
    return count;
  };

  const unlockAllTopics = function () {
    const company = getCompany();
    const topics = typeof Topics !== "undefined" && Topics.topics ? Topics.topics : [];
    let count = 0;
    if (!company) return 0;
    for (let i = 0; i < topics.length; i++) {
      if (pushUnique(company.topics, topics[i])) count++;
    }
    return count;
  };

  const unlockAllPlatforms = function () {
    const company = getCompany();
    const platforms =
      typeof Platforms !== "undefined" && Platforms.allPlatforms ? Platforms.allPlatforms : [];
    let count = 0;
    if (!company) return 0;
    for (let i = 0; i < platforms.length; i++) {
      removeItem(company.availablePlatforms, platforms[i]);
      if (pushUnique(company.licencedPlatforms, platforms[i])) count++;
    }
    return count;
  };

  const unlockLabs = function () {
    const company = getCompany();
    let previousLevel;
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
    company.flags.currentZone =
      company.flags.currentZone === 0 || company.flags.currentZone === 2
        ? company.flags.currentZone
        : 1;
    if (typeof VisualsManager !== "undefined") {
      if (previousLevel != 4 && VisualsManager.nextLevel) {
        VisualsManager.nextLevel();
      } else {
        if (VisualsManager.loadStage) VisualsManager.loadStage(true);
        if (VisualsManager.refreshLabCrew) VisualsManager.refreshLabCrew();
        if (VisualsManager.updateProjectStatusCards) VisualsManager.updateProjectStatusCards();
      }
    }
  };

  const getAllEngineParts = function (company) {
    const parts = [];
    const items = getAllResearchItems();
    if (typeof General !== "undefined" && General.getAvailableEngineParts && company) {
      return General.getAvailableEngineParts(company);
    }
    for (let i = 0; i < items.length; i++) {
      if (
        items[i] &&
        Research.getEnginePoints(items[i]) != 0 &&
        Research.getEngineCost(items[i]) != 0
      ) {
        parts.push(items[i]);
      }
    }
    return parts;
  };

  const getEngineTechLevel = function (parts) {
    let total = 0;
    let count = 0;
    for (let i = 0; i < parts.length; i++) {
      if (typeof parts[i].techLevel !== "undefined") {
        total += parts[i].techLevel;
        count++;
      }
    }
    return count ? total / count : 0;
  };

  const getEngineCost = function (parts) {
    let total = 0;
    for (let i = 0; i < parts.length; i++) {
      total += Research.getEngineCost(parts[i]);
    }
    return total;
  };

  const createFullEngine = function () {
    const company = getCompany();
    let parts;
    let engine;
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
      releaseWeek: company.currentWeek || 0,
    };
    company.engines.push(engine);
    for (let i = 0; i < parts.length; i++) {
      if (typeof parts[i].experience === "undefined") parts[i].experience = 0;
      pushUnique(company.engineParts, parts[i]);
    }
    if (
      typeof TechTycoon !== "undefined" &&
      TechTycoon.fire &&
      TechTycoon.eventKeys &&
      TechTycoon.eventKeys.gameplay
    ) {
      TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.engineFinished, {
        company: company,
        engine: engine,
      });
    }
    return engine;
  };

  const getChassisSlotCount = function (chassis, category) {
    return chassis && chassis.slots && 0 < chassis.slots[category] ? chassis.slots[category] : 1;
  };

  const getBestWorkstationChassis = function () {
    const chassisList =
      typeof WorkstationService !== "undefined" && WorkstationService.getAllChassis
        ? WorkstationService.getAllChassis()
        : [];
    let best = null;
    for (let i = 0; i < chassisList.length; i++) {
      let chassis = chassisList[i];
      if (!chassis) continue;
      let totalSlots = 0;
      let categories = WorkstationService.getPartCategories();
      for (let c = 0; c < categories.length; c++)
        totalSlots += getChassisSlotCount(chassis, categories[c]);
      if (!best) {
        best = chassis;
        continue;
      }
      let bestSlots = 0;
      for (let b = 0; b < categories.length; b++) bestSlots += getChassisSlotCount(best, categories[b]);
      if (
        chassis.tierMax > best.tierMax ||
        (chassis.tierMax === best.tierMax && totalSlots > bestSlots) ||
        (chassis.tierMax === best.tierMax &&
          totalSlots === bestSlots &&
          (chassis.cost || 0) > (best.cost || 0))
      )
        best = chassis;
    }
    return best;
  };

  const getBestPartForCategory = function (category, tierMax) {
    const parts =
      typeof WorkstationService !== "undefined" && WorkstationService.getAllParts
        ? WorkstationService.getAllParts()
        : [];
    let best = null;
    for (let i = 0; i < parts.length; i++) {
      let part = parts[i];
      if (!part || part.category !== category) continue;
      if (part.tier > tierMax) continue;
      if (!best) {
        best = part;
        continue;
      }
      if (
        part.tier > best.tier ||
        (part.tier === best.tier && (part.cost || 0) > (best.cost || 0)) ||
        (part.tier === best.tier && (part.cost || 0) === (best.cost || 0) && part.name < best.name)
      )
        best = part;
    }
    return best;
  };

  const getBestPartsForChassis = function (chassis, category) {
    const count = getChassisSlotCount(chassis, category),
      best = getBestPartForCategory(category, chassis.tierMax),
      ids = [],
      costs = [];
    for (let i = 0; i < count; i++) {
      ids.push(best ? best.id : null);
      costs.push(best ? best.cost || 0 : 0);
    }
    return { ids: ids, costs: costs };
  };

  const replaceAllWorkstationsWithBest = function () {
    const company = getCompany();
    if (!company) {
      showToast("Chưa có công ty đang chạy. Hãy bắt đầu hoặc load game trước.");
      return;
    }
    if (
      typeof WorkstationService === "undefined" ||
      !WorkstationService.getAllChassis ||
      !WorkstationService.getAllParts
    ) {
      showToast("WorkstationService chưa sẵn sàng.");
      return;
    }
    const bestChassis = getBestWorkstationChassis();
    if (!bestChassis) {
      showToast("Không tìm thấy chassis khả dụng.");
      return;
    }
    const categories = WorkstationService.getPartCategories();
    company.workstations = WorkstationService.normalizeCompanyWorkstations(company);
    const maxSlot = WorkstationService.getMaxStaffSlot(company);
    let count = 0;
    for (let slot = 0; slot <= maxSlot; slot++) {
      let occupied = slot === 0 || WorkstationService.isSlotOccupied(company, slot);
      let workstation = WorkstationService.createWorkstation(slot, bestChassis.id, null, occupied);
      workstation.parts = {};
      workstation.partCostBasis = {};
      for (let i = 0; i < categories.length; i++) {
        let category = categories[i];
        let partsData = getBestPartsForChassis(bestChassis, category);
        workstation.parts[category] = partsData.ids;
        workstation.partCostBasis[category] = partsData.costs;
      }
      workstation.chassisCostBasis = bestChassis.cost || 0;
      company.workstations[slot] = workstation;
      count++;
    }
    refreshStatusBar();
    if (typeof VisualsManager !== "undefined" && VisualsManager.loadStage)
      VisualsManager.loadStage(true);
    showToast(
      "Đã thay " + count + " máy trạm thành " + bestChassis.name.localize() + " với linh kiện tối đa."
    );
  };

  const seedReleasedGamesIfNeeded = function (company, desiredCount) {
    desiredCount = desiredCount || 3;
    const existing = (company.gameLog || []).length;
    if (existing >= desiredCount) return 0;
    const toCreate = desiredCount - existing;
    let created = 0;
    const topics =
      company.topics && company.topics.length
        ? company.topics
        : typeof Topics !== "undefined" && Topics.topics
          ? Topics.topics
          : [];
    const genres = typeof GameGenre !== "undefined" && GameGenre.getAll ? GameGenre.getAll() : [];
    const platforms =
      company.licencedPlatforms && company.licencedPlatforms.length
        ? company.licencedPlatforms
        : typeof Platforms !== "undefined" && Platforms.allPlatforms
          ? Platforms.allPlatforms
          : [];
    const engines = company.engines || [];
    const savedConferenceHype = company.conferenceHype;
    for (let i = 0; i < toCreate; i++) {
      let game = new Game(company);
      game.title = "Dev Game " + (existing + i + 1);
      game.state = GameState.released;
      game.releaseWeek = Math.max(0, Math.floor(company.currentWeek || 0) - 10 * (i + 1));
      game.score = Math.floor(7 + Math.random() * 4);
      game.reviews = [{ score: game.score, text: "Good".localize() }];
      game.gameSize = "small";
      game.targetAudience = "everyone";
      game.topic = topics.length ? topics[Math.floor(Math.random() * topics.length)] : undefined;
      game.genre = genres.length ? genres[Math.floor(Math.random() * genres.length)] : undefined;
      game.platforms = platforms.length
        ? [platforms[Math.floor(Math.random() * platforms.length)]]
        : [];
      game.engine = engines.length ? engines[Math.floor(Math.random() * engines.length)] : undefined;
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
  };

  const unlockAllFeaturesAndCreateEngine = function () {
    const company = getCompany();
    let researchCount;
    let topicCount;
    let platformCount;
    let engine;
    let seededGames;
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
    showToast(
      "Đã mở khóa: " +
        researchCount +
        " research, " +
        topicCount +
        " chủ đề, " +
        platformCount +
        " nền tảng" +
        (engine ? ", engine đầy đủ: " + engine.name : ".") +
        (seededGames ? " Tạo thêm " + seededGames + " game đã phát hành." : "")
    );
  };

  const unlockCoreProgression = function () {
    const company = getCompany();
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
  };

  const openResearchList = function () {
    const company = getCompany();
    if (!company) return;
    company.researchEnabled = true;
    if (Research.checkForNewResearch) Research.checkForNewResearch();
    refreshStatusBar();
    showToast("Đã bật research và quét research khả dụng.");
  };

  const createScreenTestGame = function (company, engine, readyToRelease) {
    const game = company.createNewGame();
    let missions = [Missions.PreparationMission].concat(
      Missions.Stage1Missions,
      Missions.Stage2Missions,
      Missions.Stage3Missions
    );
    if (readyToRelease) missions = missions.concat(Missions.Stage4Missions, Missions.BugFixingMission);
    game.title = "QuickTest Game".localize("debug project title");
    game.topic = company.topics[0] || Topics.topics[0];
    game.genre = GameGenre.Action;
    game.platforms = [Platforms.getPlatformById("PC")];
    game.engine = engine;
    game.gameSize = "large";
    game.state = GameState.development;
    game.features = [];
    game.designPoints = 300;
    game.technologyPoints = 300;
    game.flags.techLevel = engine ? engine.techLevel : 1;
    game.flags.staffContribution = {};
    game.missionLog = missions;
    game.featureLog = missions.map((mission) => {
      const workItem = {
        type: "focus",
        id: mission.id,
        missionType: mission.missionType === "dev" ? "mission" : mission.missionType,
        progress: 1,
        finished: true,
      };
      workItem.duration = General.getDuration(game, workItem);
      return workItem;
    });
    game.flags.devTime = game.featureLog.reduce((total, workItem) => {
      return total + workItem.duration;
    }, 0);
    if (readyToRelease) {
      game.flags.devCompleted = game.flags.releaseReady = game.flags.releasePlanningReady = true;
    }
    return game;
  };

  const openStageFour = function (company) {
    const game = createScreenTestGame(company, createFullEngine(), false);
    Missions.Stage4Missions.forEach((mission) => {
      game.flags.featureResponsibility[mission.id] = company.staff[0].id;
    });
    GameManager.state = State.PickWorkItems;
    UI.showFeatureList(Missions.Stage4Missions, {});
    const footer = $("#selectFeatureMenu #selectFeatureMenuTemplate > .centeredButtonWrapper");
    addButton(
      footer,
      "devModExitStagePreview",
      "Exit Stage Preview".localize("debug action"),
      function () {
        UI.closeModal(function () {
          if (getCompany() === company && company.currentGame === game) {
            company.currentGame = null;
            GameManager.state = State.Idle;
          }
        });
      }
    );
  };

  const openReleasePlanning = function (company) {
    createScreenTestGame(company, company.engines[company.engines.length - 1], true);
    GameManager.state = State.ReleaseGame;
    UI.showReleasePlanningDialog();
  };

  const openEnterpriseContracts = function (company) {
    company.flags.enterpriseContractsEnabled = true;
    GameManager.uiSettings.selectedContractType = "generic";
    const notification = new Notification("{FindContractWork}");
    company.activeNotifications.push(notification);
    GameManager.pause(true);
    UI.showFindContractWorkMenu(notification);
  };

  const openGameDefinition = function () {
    GameManager.flags.selectGameActive = false;
    GameManager.flags.createPack = false;
    GameManager.transitionToState(State.CreateGame);
  };

  const openWorkstation = function (company) {
    UI.showWorkstationWindow(company.staff[0].slot);
  };

  const addButton = function (container, id, text, action) {
    const button = $('<button type="button" class="btn-tm-action btn-tm-action-light"></button>');
    button.attr("id", id).css({ "min-width": 0, margin: "0", "white-space": "normal" });
    button.text(text);
    button.clickExcl(function () {
      Sound.click();
      action();
    });
    container.append(button);
  };

  const addScreenButton = function (group, id, text, open, needsFreeCompany) {
    addButton(group, id, text, function () {
      const company = getCompany();
      if (!company) return;
      if (
        needsFreeCompany &&
        (!GameManager.isIdle() ||
          company.currentGame ||
          GameManager.currentContract ||
          GameManager.currentEngineDev ||
          GameManager.currentFeature)
      ) {
        showToast(
          "Finish or close the active project before opening this test screen.".localize("debug status")
        );
        return;
      }
      $("#" + DIALOG_ID)
        .data("nextQuickTestScreen", function () {
          open(company);
        })
        .dialog("close");
    });
  };

  const addButtonGroup = function (container, title) {
    const group = $("<div></div>").css({
      display: "grid",
      "grid-template-columns": "repeat(2, minmax(0, 1fr))",
      gap: "8px",
    });
    container.append($('<div class="tm-titled-separator"></div>').text(title));
    container.append(group);
    return group;
  };

  const ensureDialog = function () {
    let dialog = $("#" + DIALOG_ID);
    if (dialog.length) return dialog;
    dialog = $("<div></div>");
    dialog.attr("id", DIALOG_ID);
    dialog.addClass("windowBorder tallWindow");
    dialog.css({ "z-index": "5400", overflow: "auto", display: "none" });
    dialog.append($("<div></div>").addClass("windowTitle smallerWindowTitle").text("Dev Mod"));
    const body = $("<div></div>").css({ padding: "0 22px 16px" }).appendTo(dialog);
    body.append(
      $('<div class="quickTestStatus" role="status"></div>')
        .css({ "min-height": "32px", "font-size": ".8rem" })
        .text("Use a test save to prepare data and open game screens.".localize("debug status"))
    );
    const screens = addButtonGroup(body, "Open Game Screens".localize("debug section"));
    addScreenButton(
      screens,
      "devModShowWorkstation",
      "Open Founder Workstation".localize("debug action"),
      openWorkstation,
      false
    );
    addScreenButton(
      screens,
      "devModShowGameDefinition",
      "Open Game Concept".localize("debug action"),
      openGameDefinition,
      true
    );
    addScreenButton(
      screens,
      "devModShowStageFour",
      "Open Stage 4 Test Game".localize("debug action"),
      openStageFour,
      true
    );
    addScreenButton(
      screens,
      "devModShowReleasePlanning",
      "Open Release Planning Test Game".localize("debug action"),
      openReleasePlanning,
      true
    );
    addScreenButton(
      screens,
      "devModShowEnterpriseContracts",
      "Unlock and Open Enterprise Contracts".localize("debug action"),
      openEnterpriseContracts,
      true
    );

    const setup = addButtonGroup(body, "Prepare Test Data".localize("debug section"));
    addButton(
      setup,
      "devModUnlockAll",
      "Mở khóa tất cả + tạo engine đầy đủ",
      unlockAllFeaturesAndCreateEngine
    );
    addButton(setup, "devModFullEngine", "Tạo engine đầy đủ", function () {
      const engine = createFullEngine();
      refreshStatusBar();
      showToast(engine ? "Đã tạo engine đầy đủ: " + engine.name : "Không tạo được engine đầy đủ.");
    });
    addButton(
      setup,
      "devModMaxWorkstations",
      "Thay toàn bộ máy trạm thành xịn nhất",
      replaceAllWorkstationsWithBest
    );
    addButton(setup, "devModUnlockResearch", "Mở khóa toàn bộ research", function () {
      showToast("Đã mở khóa " + unlockAllResearch() + " research.");
      refreshStatusBar();
    });
    addButton(setup, "devModUnlockTopics", "Mở khóa toàn bộ chủ đề", function () {
      showToast("Đã mở khóa " + unlockAllTopics() + " chủ đề.");
      refreshStatusBar();
    });
    addButton(setup, "devModUnlockPlatforms", "Mở khóa toàn bộ nền tảng", function () {
      showToast("Đã mở khóa " + unlockAllPlatforms() + " nền tảng.");
      refreshStatusBar();
    });
    addButton(setup, "devModUnlockLabs", "Mở khóa level 4 + Hardware/R&D lab", function () {
      unlockLabs();
      showToast("Đã mở khóa level 4, Hardware Lab và R&D Lab.");
    });
    addButton(setup, "devModCoreProgression", "Mở khóa các mốc gameplay chính", unlockCoreProgression);
    addButton(setup, "devModRefreshResearch", "Bật research và quét research mới", openResearchList);
    $("body").append(dialog);
    return dialog;
  };

  const showDevDialog = function () {
    const dialog = ensureDialog();
    GameManager.pause(true);
    dialog.gdDialog({
      popout: true,
      close: true,
      zIndex: 5400,
      onClose: function () {
        const nextScreen = dialog.data("nextQuickTestScreen");
        dialog.removeData("nextQuickTestScreen");
        GameManager.resume(true);
        if (nextScreen) nextScreen();
      },
    });
  };

  const addContextMenuItem = function (event) {
    if (!event || !event.items) return;
    event.items.push({
      label: "Dev Mod...",
      action: function () {
        Sound.click();
        showDevDialog();
      },
    });
  };

  const onReady = function () {
    const body = $("body");
    if (body.data("quickTestHookInstalled")) return;
    body.data("quickTestHookInstalled", true);
    log(TAG, "active - core dev mod");
    if (typeof PlatformShim !== "undefined" && PlatformShim.getFullVersionString) {
      log(TAG, "build:", PlatformShim.getFullVersionString());
    }
    TechTycoon.on(TechTycoon.eventKeys.ui.contextMenuShowing, addContextMenuItem);
    TechTycoon.on(TechTycoon.eventKeys.mod.loadError, function (e) {
      log(TAG, "mod load error", e);
    });
  };

  if (typeof TechTycoon !== "undefined") {
    onReady();
  } else {
    log(TAG, "Thiếu TechTycoon - hãy bật techtycoon-modAPI.");
  }
}
