/**
 * CanvasManager — quản lý 3 "màn" canvas xếp lớp (nền / overlay nền / nhân vật,
 * màn chính có thêm lớp foreground): màn chính (văn phòng), leftScreen (Hardware
 * lab) và rightScreen (R&D lab) ở level 4. update() tôn trọng frame-skip và chỉ
 * vẽ zone đang hiển thị.
 *
 * LƯU Ý BỐ CỤC GỐC: IIFE 2 và 3 trong file này KHÔNG thuộc CanvasManager mà mở
 * rộng GameManager (dự án lab + hợp đồng) — giữ nguyên vị trí theo thứ tự nối
 * file của monolith.
 */
var CanvasManager = {};
(function() {
  var manager = CanvasManager;
  manager.init = function(container) { setupScreen(manager, container) };
  // Dựng bộ canvas cho một "màn" (screen = CanvasManager chính hoặc left/rightScreen):
  // tạo 3-4 canvas chồng nhau trong container + stage createjs tương ứng.
  var setupScreen = function(screen, container) {
    screen.backgroundCanvas = document.createElement("canvas");
    screen.backgroundCanvas.id = "backgroundCanvas";
    screen.backgroundCanvas.width = container.clientWidth;
    screen.backgroundCanvas.height = container.clientHeight;
    screen.backgroundCanvas.style.position = "absolute";
    screen.backgroundContext = screen.backgroundCanvas.getContext("2d");
    screen.backgroundStage = new createjs.Stage(screen.backgroundCanvas);
    screen.backgroundOverlayCanvas = document.createElement("canvas");
    screen.backgroundOverlayCanvas.id = "backgroundOverlayCanvas";
    screen.backgroundOverlayCanvas.width = container.clientWidth;
    screen.backgroundOverlayCanvas.height = container.clientHeight;
    screen.backgroundOverlayCanvas.style.position = "absolute";
    screen.backgroundOverlayContext = screen.backgroundOverlayCanvas.getContext("2d");
    screen.backgroundOverlayStage = new createjs.Stage(screen.backgroundOverlayCanvas);
    screen.characterCanvas = document.createElement("canvas");
    screen.characterCanvas.id = "characterCanvas";
    screen.characterCanvas.width = container.clientWidth;
    screen.characterCanvas.height = container.clientHeight;
    screen.characterCanvas.style.position = "absolute";
    screen.characterContext =
      screen.characterCanvas.getContext("2d");
    screen.characterStage = new createjs.Stage(screen.characterCanvas);
    // Chỉ màn chính mới có lớp foreground (status bar, bóng điểm...).
    manager.leftScreen != screen && manager.rightScreen != screen && (screen.foregroundCanvas = document.createElement("canvas"), screen.foregroundCanvas.id = "foregroundCanvas", screen.foregroundCanvas.width = container.clientWidth, screen.foregroundCanvas.height = container.clientHeight, screen.foregroundCanvas.style.position = "absolute", screen.foregroundContext = screen.foregroundCanvas.getContext("2d"), screen.foregroundStage = new createjs.Stage(screen.foregroundCanvas));
    screen.backgroundInvalid = !1;
    screen.invalidateBackground =
      function() { screen.backgroundInvalid = !0 };
    // Đặt lại kích thước mọi canvas theo chiều cao cửa sổ; bề rộng suy từ tỉ lệ max.
    screen.updateCanvasSizes = function(width, height) {
      var originalWidth = width;
      // QUIRK gốc: maxW/maxH là IMPLICIT GLOBAL (không var) — GIỮ NGUYÊN.
      maxW = 2560;
      maxH = 1440;
      PlatformShim.ISLOWRES && (maxW = 1366, maxH = 768);
      // QUIRK gốc: tham số width bị tính ĐÈ lại theo chiều cao (giữ tỉ lệ maxW:maxH).
      width = height / maxH * maxW;
      $(container).width(width + "px").height(height + "px");
      screen.backgroundCanvas.width = width;
      screen.backgroundCanvas.height = height;
      screen.invalidateBackground();
      screen.backgroundOverlayCanvas.width = width;
      screen.backgroundOverlayCanvas.height = height;
      screen.characterCanvas.width = width;
      screen.characterCanvas.height = height;
      screen.foregroundCanvas && (screen.foregroundCanvas.width = width, screen.foregroundCanvas.height = height);
      screen.globalScale = height / maxH;
      screen.globalScaleIgnoringLowResBackground =
        height / 1440;
      // Màn chính: lan kích thước sang 2 màn lab rồi xếp 3 màn cạnh nhau theo left
      // (lab trái ở 0, màn chính ở width, lab phải ở 2×width).
      screen === manager ? (manager.leftScreen && manager.leftScreen.updateCanvasSizes(width, height), manager.rightScreen && manager.rightScreen.updateCanvasSizes(width, height), $(container).css("left", width + "px")) : screen == manager.rightScreen && $(container).css("left", 2 * width + "px");
      screen.isSmallScreen = 1024 >= width;
      VisualsManager.handleUltraWideMonitors(originalWidth, height)
    };
    container.appendChild(screen.backgroundCanvas);
    container.appendChild(screen.backgroundOverlayCanvas);
    container.appendChild(screen.characterCanvas);
    screen.foregroundCanvas && container.appendChild(screen.foregroundCanvas)
  };
  manager.initLeftScreen = function(container) { manager.leftScreen = {};
    setupScreen(manager.leftScreen, container) };
  manager.initRightScreen = function(container) {
    manager.rightScreen = {};
    setupScreen(manager.rightScreen, container)
  };
  // Vẽ một màn lab: nền chỉ vẽ khi invalid, các lớp còn lại vẽ mỗi lần gọi.
  var updateScreen = function(screen) { screen.backgroundStage && (screen.backgroundInvalid && (screen.backgroundStage.update(), screen.backgroundInvalid = !1), screen.backgroundOverlayStage.update(), screen.characterStage.update(), screen.foregroundStage && screen.foregroundStage.update()) };
  // Vẽ toàn bộ: force = bỏ qua frame-skip; forceSideScreens = vẽ cả 2 màn lab dù zone không active.
  // Frame-skip: lớp overlay+foreground vẽ ở frame 1, lớp nhân vật vẽ ở frame 2.
  manager.update = function(force, forceSideScreens) {
    manager.backgroundStage && (manager.backgroundInvalid && (manager.backgroundStage.update(), manager.backgroundInvalid = !1), !1 != CanvasManager.zone1Activ && (SettingsGameplay.isFrameSkipEnabled() && !force && 1 != GameManager._skipFrameCount || manager.backgroundOverlayStage.update(), manager.foregroundStage.update(),
      SettingsGameplay.isFrameSkipEnabled() && !force && 2 != GameManager._skipFrameCount || manager.characterStage.update()), (!1 != CanvasManager.zone0Activ || forceSideScreens) && manager.leftScreen && updateScreen(manager.leftScreen), (!1 != CanvasManager.zone2Activ || forceSideScreens) && manager.rightScreen && updateScreen(manager.rightScreen))
  }
})();
// ============================================================================
// IIFE 2 (mở rộng GameManager): dự án phòng lab — start/finish/cancel project,
// hoàn thiện console custom, trọng số genre/audience cho console tự làm,
// chi phí lab theo tháng + cộng dồn theo tick.
// ============================================================================
(function() {
  var manager = GameManager;
  manager.MAX_RND_COST = 3E6;
  manager.RND_DECREASE_PER_SPECIALIST = 1E5;
  manager.MAX_HW_COST = 3E6;
  manager.HW_DECREASE_PER_SPECIALIST = 1E5;
  // Khởi động một dự án lab từ định nghĩa research (zone 0 = HW, 2 = R&D).
  manager.startProject = function(projectDef) { var targetZone = projectDef.targetZone,
      project = {}; "custom console" === projectDef.id && $.extend(project, projectDef);
    $.extend(project, { id: projectDef.id, name: projectDef.name, progress: 0, startPoints: projectDef.pointsCost, remainingPoints: projectDef.pointsCost, iconUri: projectDef.iconUri, targetZone: targetZone, startTime: GameManager.gameTime });
    0 == targetZone ? (manager.currentHwProject = project, VisualsManager.putConsoleToPedestal()) : 2 == targetZone && (manager.currentRnDProject = project, Tutorial.rndProjectStarted()) };
  manager.finishProject = function(project) { manager.currentHwProject == project ? manager.currentHwProject = null : manager.currentRnDProject == project && (manager.currentRnDProject = null); "custom console" === project.id ? (manager.finishCustomConsole(project), VisualsManager.putConsoleToPedestal()) : (Research.bigProjects.first(function(item) { return item.id == project.id }).complete(GameManager.company), ghg4.ghg5("project complete", { id: project.id })) };
  manager.cancelProject = function(project) {
    GameManager.currentHwProject == project && (GameManager.currentHwProject = null, VisualsManager.putConsoleToPedestal());
    GameManager.currentRnDProject ==
      project && (GameManager.currentRnDProject = null);
    VisualsManager.updateProjectStatusCards();
    var definition = Research.bigProjects.first(function(item) { return item.id == project.id });
    definition && definition.cancel && definition.cancel(GameManager.company)
  };
  manager.canDevelopConsole = function() { if (manager.currentHwProject) return !1; var company = manager.company; return company ? company.flags.hwLabUnlocked : !1 };
  // Hoàn thiện console custom: tính successFactor từ tech level / chất lượng / feature,
  // ước lượng startAmount + tốc độ bán, huỷ bán các console custom cũ rồi thêm platform mới.
  manager.finishCustomConsole = function(consoleProject) {
    var company = GameManager.company;
    if (company) {
      company.flags["console" + consoleProject.variation + "Used"] = !0;
      var tmpD = company.getDate(company.currentWeek / GameManager.flags.gameLengthModifier), // tmpD pha 1: ngày phát hành
        tmpK = 1.1, // tmpK pha 1: successFactor (khởi điểm 1.1, chỉnh dần bên dưới)
        tmpM = company.availablePlatforms.concat(company.licencedPlatforms).max(function(platform) { return platform.techLevel }), // tmpM pha 1: tech level cao nhất trên thị trường
        tmpL = consoleProject.techLevel >= tmpM, // tmpL pha 1: cờ isGoodTech
        tmpG = consoleProject.techLevel - tmpM, // tmpG pha 1: chênh lệch tech so với thị trường
        tmpK = tmpK + tmpG / 5,
        tmpM = consoleProject.qF, // tmpM pha 2: hệ số chất lượng qF
        tmpG = 10 * tmpM - consoleProject.techLevel, // tmpG pha 2: chất lượng so với tech (qF×10 − tech)
        tmpK = tmpK + (tmpG / 20).clamp(-0.2, 0.2),
        tmpG = consoleProject.features.map(function(featureId) { return Research.getAllItems().first(function(item) { return item.id === featureId }) }).filter(function(item) { return item.category != "Graphic".localize() }).sum(function(item) { return item.v }) / 22, // tmpG pha 3: featureFactor (tổng giá trị feature ngoài đồ hoạ / 22)
        tmpK = 0.7 * tmpK + 0.3 * tmpG;
      1 < tmpK && (tmpK = 1 + 0.3 * (tmpK - 1)); // vượt 1 thì chỉ ăn 30% phần dư
      // startAmount: lấy theo platform cùng tầm tech có startAmount lớn nhất × successFactor.
      // tmpQ pha 1: market size lớn nhất (tuần +144) → pha 2: tốc độ bán (/5E6 × successFactor).
      // tmpD pha 2: object platform console custom mới. tmpK pha 2: danh sách console custom cũ chưa huỷ bán.
      // tmpL pha 2: chỉ số lặp huỷ bán console cũ.
      for (var startAmount = Platforms.allPlatforms.filter(function(platform) { return platform.techLevel <= consoleProject.techLevel }).max(function(platform) { return platform.startAmount }), startAmount = startAmount * tmpK, tmpQ = Platforms.allPlatforms.filter(function(platform) {
            return platform.techLevel <=
              consoleProject.techLevel
          }).max(function(platform) { return Platforms.getMarketSizeForWeek(platform, company.currentWeek + 144, company) }), tmpQ = tmpQ / 5E6 * tmpK, tmpD = { id: manager.getGUID(), isCustom: !0, iconUri: consoleProject.iconUri, name: consoleProject.name, company: company.name, published: "{0}/{1}/{2}".format(tmpD.year, tmpD.month, tmpD.week), developmentCosts: 0, genreWeightings: GameManager.getCalculatedPlatformGenreWeightings(), audienceWeightings: GameManager.getCalculatedPlatformAudienceWeightings(), techLevel: consoleProject.techLevel, isGoodTech: tmpL, featureFactor: tmpG, startAmount: startAmount, unitsSold: tmpQ, qF: tmpM, successFactor: tmpK, version: consoleProject.version },
          tmpK = company.licencedPlatforms.filter(function(platform) { return platform.isCustom && !platform.saleCancelled }), tmpL = 0; tmpL < tmpK.length; tmpL++) tmpK[tmpL].saleCancelled = !0;
      company.licencedPlatforms.push(tmpD);
      Media.createConsoleStartStory(tmpD);
      Tutorial.consoleReleased(1.4)
    }
  };
  // Cộng dồn điểm xuất hiện của một genre vào mảng trọng số (vị trí cố định theo genre).
  var addGenreWeight = function(weights, genre, amount) { genre === GameGenre.Action && (weights[0] += amount);
    genre === GameGenre.Adventure && (weights[1] += amount);
    genre === GameGenre.RPG && (weights[2] += amount);
    genre === GameGenre.Simulation && (weights[3] += amount);
    genre === GameGenre.Strategy && (weights[4] += amount);
    genre === GameGenre.Casual && (weights[5] += amount) };
  // Trọng số genre cho console custom: genre hay làm nhất nhận 1, giảm dần theo hạng
  // (bảng [1, 1, 0.9, 0.8, 0.8, 0.7]); genre chưa làm giữ mặc định 0.8.
  manager.getCalculatedPlatformGenreWeightings = function() {
    for (var weights = [0.8, 0.8,
        0.8, 0.8, 0.8, 0.8
      ], counts = [0, 0, 0, 0, 0, 0], tmpD = manager.company.gameLog, i = 0; i < tmpD.length; i++) addGenreWeight(counts, tmpD[i].genre, 1), tmpD[i].secondGenre && addGenreWeight(counts, tmpD[i].secondGenre, 0.5); // tmpD pha 1: gameLog (genre phụ chỉ tính nửa điểm)
    tmpD = [1, 1, 0.9, 0.8, 0.8, 0.7]; // tmpD pha 2: bảng trọng số theo hạng
    for (i = 0; i < tmpD.length; i++)
      for (var maxCount = counts.max(function(count) { return count }), j = 0; j < counts.length; j++)
        if (counts[j] == maxCount) { weights[j] = tmpD[i];
          counts[j] = -1; break } return weights
  };
  // Trọng số audience (young/everyone/mature) cho console custom — cùng thuật toán xếp hạng.
  manager.getCalculatedPlatformAudienceWeightings = function() {
    for (var weights = [0.8, 0.8, 0.8], counts = [0, 0, 0], tmpD = manager.company.gameLog, i = 0; i < tmpD.length; i++) counts["young" === tmpD[i].targetAudience ? 0 : "mature" === tmpD[i].targetAudience ? 2 : 1]++; // tmpD pha 1: gameLog
    tmpD = [1, 0.9, 0.8]; // tmpD pha 2: bảng trọng số theo hạng
    for (i =
      0; i < tmpD.length; i++)
      for (var maxCount = counts.max(function(count) { return count }), j = 0; j < counts.length; j++)
        if (counts[j] == maxCount) { weights[j] = tmpD[i];
          counts[j] = -1; break } return weights
  };
  // Chi phí lab mỗi tháng = maxBudget × tỉ lệ slider, làm tròn xuống bội 10k.
  // QUIRK gốc: `return zone = ...` gán đè tham số ngay trong câu return — GIỮ.
  manager.getLabCostPerMonth = function(zone) { if (!GameManager.company) return 0; var budgetFraction = 0,
      maxBudget = 1;
    0 === zone && GameManager.company.flags.hwLabUnlocked ? (budgetFraction = GameManager.company.flags.hwBudget, maxBudget = manager.getMaxHwBudget()) : 2 == zone && GameManager.company.flags.rndLabUnlocked && (budgetFraction = GameManager.company.flags.rndBudget, maxBudget = manager.getMaxRndBudget()); return zone = 1E4 * Math.floor(maxBudget * budgetFraction / 1E4) };
  // Cộng dồn chi phí lab theo thời gian thực (elapsedMs): chia chi phí tháng về ms.
  manager.calculateFractionalLabCosts = function(elapsedMs) {
    if (GameManager.company &&
      0 !== elapsedMs) { if (GameManager.company.flags.hwLabUnlocked) { var cost = manager.getLabCostPerMonth(0);
        0 != cost && (cost /= 4 * GameManager.SECONDS_PER_WEEK, GameManager.company.flags.fractionalHwLabCosts += cost / 1E3 * elapsedMs) } GameManager.company.flags.rndLabUnlocked && (cost = manager.getLabCostPerMonth(2), 0 != cost && (cost /= 4 * GameManager.SECONDS_PER_WEEK, GameManager.company.flags.fractionalRndLabCosts += cost / 1E3 * elapsedMs)) }
  };
  // Tick: trừ dần chi phí lab + cập nhật thẻ dự án; console custom đạt 75% tiến độ
  // thì bắn notification "công bố console" (một lần, cờ announceQ).
  manager.addTickListener(function(tmpB) { // tmpB pha 1: elapsedMs của tick
    GameManager.company && 4 === GameManager.company.currentLevel && (GameManager.company.flags.hwLabUnlocked || GameManager.company.flags.rndLabUnlocked) &&
      (manager.calculateFractionalLabCosts(tmpB), VisualsManager.updateProjectStatusCards());
    // tmpB pha 2: notification công bố console (tái sử dụng tham số).
    manager.currentHwProject && 0.75 <= manager.currentHwProject.progress && !manager.currentHwProject.announceQ && "custom console" === manager.currentHwProject.id && (manager.currentHwProject.announceQ = !0, (tmpB = DecisionNotifications.announceConsole.getNotification(manager.company)) && manager.company.notifications.push(tmpB))
  }, !0)
})();
// ============================================================================
// IIFE 3 (mở rộng GameManager): hợp đồng — thư "Jason" mở khoá 3 cỡ hợp đồng,
// nhận/huỷ/hoàn thành hợp đồng, khoá setting game theo yêu cầu hợp đồng game.
// ============================================================================
(function() {
  var manager = GameManager;
  // Mở khoá hợp đồng nhỏ: thư Jason đến sau 2-4 tuần, lời khen tuỳ điểm game gần nhất.
  manager.enableContracts = function() {
    var company = GameManager.company,
      delayWeeks = 2 + 2 * company.getRandom(),
      tmpF = company.gameLog.last(), // tmpF pha 1: game phát hành gần nhất
      praise = 8 <= tmpF.score ? "I love your work".localize("contractDescrFragment") : 5 <= tmpF.score ? "I am impressed by your talent".localize("contractDescrFragment") : "I think you have potential".localize("contractDescrFragment"),
      tmpF = new Notification("Contract Work".localize("heading"), "Hi there,\nI've just finished {0} and {1}.\nI'm in the contracting business and we could use skills like yours. If you are ever short on cash just let me know and I will see if I have some work for you.\nJason".localize("{1} is contractDescrFragment").format(tmpF.title,
        praise)); // tmpF pha 2: notification (RHS vẫn đọc tmpF.title của pha 1)
    tmpF.type = NotificationType.Others;
    tmpF.previewImage = "./images/notificationIcons/icon_notification_contract_generic.png";
    tmpF.weeksUntilFired = delayWeeks;
    tmpF.setFlag("contractsEnabled", !0);
    company.notifications.push(tmpF);
    Tutorial.contractsUnlocked(delayWeeks)
  };
  manager.enableMediumContracts = function() {
    var company = GameManager.company;
    if (!company.flags.mediumContractsScheduled) {
      company.flags.mediumContractsScheduled = !0;
      var delayWeeks = 4 + 3 * company.getRandom(),
        notification = new Notification("Contract Work".localize("heading"), "Hi again,\nI heard that you've been very successful in the gaming business and are starting to grow your team.\nI've updated our client list, so if you are looking for some contract work let me know.\nJason{n}Medium sized contracts have been unlocked.".localize());
      notification.type = NotificationType.Others;
      notification.previewImage = "./images/notificationIcons/icon_notification_contract_generic.png";
      notification.weeksUntilFired = delayWeeks;
      notification.setFlag("mediumContractsEnabled", !0);
      company.notifications.push(notification)
    }
  };
  // QUIRK gốc: tham số delayWeeks che khuất alias GameManager (gốc đặt trùng tên `a`).
  manager.enableLargeContracts = function(delayWeeks) {
    var company = GameManager.company;
    if (!company.flags.largeContractsScheduled) {
      company.flags.largeContractsScheduled = !0;
      var notification = new Notification("Contract Work".localize("heading"), "Wow, I have seen some pictures of your new office! Cutting edge stuff!\nI'm sure you are doing very well but if you need to top up your budget I've a couple of big jobs that need to be taken care of.\nJason{n}Large contracts have been unlocked.".localize());
      notification.type = NotificationType.Others;
      notification.previewImage = "./images/notificationIcons/icon_notification_contract_generic.png";
      notification.weeksUntilFired = delayWeeks;
      notification.setFlag("largeContractsEnabled", !0);
      company.notifications.push(notification)
    }
  };
  // Kết thúc hợp đồng: trả nhân viên về Idle + thư tổng kết (chỉ gửi lần đầu).
  manager.contractFinished = function(tmpA) { // tmpA pha 1: cờ thành công
    for (var company = GameManager.company, staff = company.staff, i = 0; i < staff.length; i++) staff[i].state == CharacterState.WorkOnContract && (staff[i].state = CharacterState.Idle);
    // tmpA pha 2: đoạn mở đầu thư (tái sử dụng tham số).
    company.flags.contractFinishedShown || (company.flags.contractFinishedShown = !0, tmpA = tmpA ? "Jason here.\nI just got word from the client that the contract was completed successfully. Excellent work!".localize() +
      "\n" : "Jason here.\nI see that the contract was not completed in time. Be careful what contracts you accept otherwise those penalties quickly add up.{n}Don't worry too much though, I don't hold grudges. If you want to try again let me know.".localize() + "\n", company.notifications.push(new Notification("Contract Work".localize("heading"), tmpA + "Usually I have new contracts every six months so check back some time.".localize(), "OK".localize(), 0.3, { type: NotificationType.Others, previewImage: "./images/notificationIcons/icon_notification_contract_generic.png" })))
  };
  // Nhận hợp đồng: chạy hook accept của definition, tạo bản sao làm hợp đồng hiện hành.
  // Hợp đồng game → ứng trước tiền + chuyển sang màn tạo game; hợp đồng thường → hiện status bar.
  manager.startContract = function(contractDef) {
    var tmpC = ProjectContracts.getAllContracts().first(function(item) { return item.id === contractDef.id }); // tmpC pha 1: definition gốc
    tmpC.accept && tmpC.accept(manager.company);
    tmpC = {}; // tmpC pha 2: bản sao hợp đồng hiện hành
    $.extend(tmpC, contractDef);
    if (contractDef.requiredD || contractDef.requiredT) tmpC.isGenericContract = !0, tmpC.remainingD = contractDef.requiredD, tmpC.remainingT = contractDef.requiredT, tmpC.visualDRemaining = contractDef.requiredD, tmpC.visualTRemaining = contractDef.requiredT, tmpC.startTime = manager.gameTime;
    manager.currentContract = tmpC;
    "gameContract" === tmpC.type ? (manager.company.adjustCash(tmpC.payment, "Up-front payment".localize("heading")), UI.updateStatusBar(manager.company), manager.transitionToState(State.CreateGame)) :
      VisualsManager.startContract();
    GDT.fire(manager, GDT.eventKeys.gameplay.contractStarted, { company: manager.company, contract: manager.currentContract })
  };
  // Huỷ hợp đồng; hợp đồng game phải hoàn lại tiền ứng trước.
  manager.contractCancelled = function() { var contract = manager.currentContract;
    manager.currentContract = null; "gameContract" === contract.type && manager.company.adjustCash(-contract.payment, "Contract Refund".localize("heading")) };
  // Áp yêu cầu hợp đồng game vào game đang tạo: khoá topic/genre/platform/audience/size.
  manager._setContractRequirements = function(game) {
    var contract = manager.currentContract;
    game.flags.lockedSettings = {};
    contract.topic && (game.topic = Topics.topics.first(function(item) { return item.id == contract.topic }), game.flags.lockedSettings.topic = !0);
    contract.genre &&
      (game.genre = GameGenre.getAll().first(function(item) { return item.id == contract.genre }), game.flags.lockedSettings.genre = !0);
    contract.secondGenre && (game.secondGenre = GameGenre.getAll().first(function(item) { return item.id == contract.secondGenre }), game.flags.lockedSettings.secondGenre = !0);
    contract.platform && (game.platforms = [], game.platforms.push(GameManager.company.licencedPlatforms.first(function(item) { return item.id == contract.platform })), game.flags.lockedSettings.platform = !0);
    contract.gameAudience && (game.targetAudience = contract.gameAudience, game.flags.lockedSettings.targetAudience = !0);
    contract.gameSize &&
      (game.gameSize = contract.gameSize, game.flags.lockedSettings.gameSize = !0);
    game.flags.contractId = contract.refNumber;
    game.flags.royaltyRate = contract.royaltyRate
  };
  // Hoàn tất hợp đồng (failed = hết giờ): gọi hook complete(company, success, contract).
  manager.finishContract = function(failed) { var contract = manager.currentContract;
    manager.currentContract = null;
    contract.isGenericContract && VisualsManager.gameStatusBar.finishContract(); var definition = ProjectContracts.getAllContracts().first(function(item) { return item.id === contract.id });
    definition && definition.complete && definition.complete(manager.company, !failed, contract);
    GDT.fire(manager, GDT.eventKeys.gameplay.contractFinished, { company: manager.company, contract: contract }) };
  // Theo dõi hạn hợp đồng thường: xong điểm → finish; quá hạn → finish(failed);
  // còn hạn → cập nhật progress bar (1 − tỉ lệ thời gian đã trôi).
  manager.updateContractProgress = function() {
    var tmpB =
      manager.currentContract; // tmpB pha 1: hợp đồng hiện hành
    tmpB.weeksToFinish && !manager.company.currentGame && (0 >= tmpB.visualDRemaining && 0 >= tmpB.visualTRemaining ? manager.finishContract() : (tmpB = (manager.gameTime - tmpB.startTime) / (tmpB.weeksToFinish * manager.SECONDS_PER_WEEK * 1E3), 1 <= tmpB ? manager.finishContract(!0) : VisualsManager.gameStatusBar.updateProgress(1 - tmpB, !0, 100))) // tmpB pha 2: tỉ lệ thời gian đã trôi (0..1)
  }
})();
