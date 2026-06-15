/**
 * Visual lab của VisualsManager: card dự án, slider ngân sách, đội worker vô
 * danh, bục console custom và đổi zone level 4. Phụ thuộc CanvasManager,
 * ProjectWorkerVisual, GameManager, UI, Media, Platforms và Sales.
 */
(function() {
  var visuals = VisualsManager,
    labCrewVisuals = []; // mọi worker visual đang nằm trên stage (cả 2 lab) — để gỡ khi refresh
  visuals.refreshLabCrew = function() { labCrewVisuals && (labCrewVisuals.forEach(function(worker) { worker.parent.removeChild(worker) }), labCrewVisuals = []);
    refreshHwLab();
    refreshRndLab();
    4 == GameManager.company.currentLevel && visuals._zoneChanged(GameManager.company.flags.currentZone, !1) };
  // Clone thẻ dự án từ template + gắn slider ngân sách 0..100%.
  var createProjectCard = function(sliderValue) {
      var card = $("#projectStatusCardTemplate").clone();
      card[0].id = void 0; // QUIRK gốc: đặt id = undefined thay vì removeAttr — GIỮ
      card.find(".projectBudgetSlider").slider({
        orientation: "horizontal",
        range: "min",
        min: 0,
        max: 100,
        value: sliderValue,
        animate: "fast",
        slide: function(event, ui) {
          var tmpD = $(ui.handle).closest(".projectBudgetSlider"); // tmpD pha 1: phần tử slider
          if (!tmpD.hasClass("projectBudgetSlider")) throw "couldn't find target slider";
          card._gd_sliderValue = ui.value;
          tmpD.slider("value", ui.value);
          tmpD = ui.value; // tmpD pha 2: giá trị slider (0..100)
          card.hasClass("rndCard") ? GameManager.company.flags.rndBudget = tmpD / 100 : GameManager.company.flags.hwBudget = tmpD / 100;
          updateProjectCard(card)
        }
      });
      return card
    },
    hwCard, // thẻ dự án Hardware lab (lazy)
    refreshHwLab = function() {
      var company = GameManager.company;
      if (!hwCard) {
        var tmpG = company.flags.hwBudget; // tmpG pha 1: tỉ lệ ngân sách HW (0..1)
        void 0 == tmpG && (tmpG = 0);
        hwCard = createProjectCard(100 * tmpG);
        hwCard.addClass("projectCardLeft").addClass("hwCard");
        hwCard.find(".projectCardLabel").text("Hardware lab".localize());
        hwCard.clickExcl(function() { visuals.scrollToZone(0, !0) });
        hwCard.insertBefore("#consoleMaintenanceContainer");
        hwCard._gd_projectVisible = !0
      }
      if (4 > company.currentLevel || !company.flags.hwLabUnlocked) hwCard.hide();
      else {
        hwCard.show();
        // QUIRK gốc: updateProjectCard chỉ nhận 1 tham số — đối số thứ 2 bị bỏ qua.
        updateProjectCard(hwCard, GameManager.currentHwProject);
        company.hwCrew || (company.hwCrew = []);
        // 13 worker (0..12); ghế 3 và 7 vẽ SAU (đẩy xuống lớp dưới cùng của lượt add).
        for (var tmpL = company.hwCrew, maxBudget = GameManager.getMaxHwBudget(), tmpG = CanvasManager.leftScreen.characterStage, deferred = [], i = 0; 12 >= i; i++) { // tmpL pha 1: mảng hwCrew; tmpG pha 2: characterStage màn trái
          tmpL.length < i + 1 && (tmpL.push(new ProjectWorkerVisual), tmpL[i].zone = 0, tmpL[i].setPosition(i), tmpL[i].loadAnimations());
          var worker = tmpL[i];
          worker.getCurrentProject = function() { return GameManager.currentHwProject };
          (function(visual, threshold) { visual.getAffordanceFactor = function() { return computeAffordance(maxBudget * company.flags.hwBudget, threshold) } })(worker,
            maxBudget / 12 * (i + 1));
          3 == i || 7 == i ? deferred.push(worker) : (tmpG.addChild(worker), labCrewVisuals.push(worker))
        }
        i = 0;
        for (tmpL = deferred.length; i < tmpL; i++) tmpG.addChild(deferred[i]), labCrewVisuals.push(deferred[i]); // tmpL pha 2: số worker hoãn
        visuals.putConsoleToPedestal()
      }
    };
  // Đặt ảnh console lên bệ trưng bày trong Hardware lab. Ưu tiên: dự án console
  // đang làm → console custom đã có → game đang dev trên console "thật" → game cũ nhất gần đây.
  visuals.putConsoleToPedestal = function() {
    var tmpB = GameManager.company; // tmpB pha 1: company
    if (4 === tmpB.currentLevel && tmpB.flags.hwLabUnlocked) {
      visuals.consoleContainer && CanvasManager.leftScreen.backgroundOverlayStage.contains(visuals.consoleContainer) && CanvasManager.leftScreen.backgroundOverlayStage.removeChild(visuals.consoleContainer);
      var tmpC = void 0, // tmpC pha 1: nguồn ảnh console ({iconUri} hoặc platform)
        tmpD = void 0; // tmpD: biến đa dụng (list console custom → game → chỉ số lặp → ảnh → scale)
      if (GameManager.currentHwProject && "custom console" ===
        GameManager.currentHwProject.id) tmpC = { iconUri: GameManager.currentHwProject.iconUri };
      else if (tmpD = tmpB.licencedPlatforms.filter(function(platform) { return platform.isCustom }), tmpD.length) tmpC = tmpD.last();
      else if ((tmpD = tmpB.currentGame) && 0 < tmpD.platforms.length && "PC" != tmpD.platforms[0].id && "G64" != tmpD.platforms[0].id && "Gameling" != tmpD.platforms[0].id && "Vena Gear" != tmpD.platforms[0].id && "PPS" != tmpD.platforms[0].id && "GS" != tmpD.platforms[0].id && "grPhone" != tmpD.platforms[0].id) tmpC = tmpB.currentGame.platforms[0];
      else
        for (tmpD = tmpB.gameLog.length - 1; 0 < tmpD; tmpD--) {
          var platforms = tmpB.gameLog[tmpD].platforms;
          if ("PC" != platforms[0].id && "G64" != platforms[0].id && "Gameling" != platforms[0].id && "Vena Gear" != platforms[0].id && "PPS" != platforms[0].id && "GS" != platforms[0].id && "grPhone" != platforms[0].id) { tmpC = platforms[0]; break }
        }
      // tmpD pha cuối: ảnh platform → scale; tmpB pha 2: Bitmap; tmpC pha 2: Container trưng bày.
      tmpC && (tmpD = Platforms.getPlatformImage(tmpC, tmpB.currentWeek), tmpB = new createjs.Bitmap(tmpD), tmpC = new createjs.Container, tmpD = CanvasManager.globalScale, tmpC.scaleX = 0.45 * tmpD, tmpC.scaleY = 0.45 * tmpD, tmpC.x = 2230 * tmpD, tmpC.y = 1104 * tmpD, tmpC.addChild(tmpB), visuals.consoleContainer = tmpC, CanvasManager.leftScreen.backgroundOverlayStage.addChild(visuals.consoleContainer))
    }
  };
  // Affordance của một ghế: 0 ngân sách → -4 (nghỉ hẳn); ngân sách < ngưỡng → âm dần;
  // >= ngưỡng → tỉ lệ dương (đủ tiền thuê ghế này).
  var computeAffordance = function(budgetCash, threshold) {
      if (0 === budgetCash) return -4;
      var ratio = budgetCash / threshold;
      1 > ratio && (ratio = -1 + ratio);
      return ratio
    },
    rndCard, // thẻ dự án R&D lab (lazy)
    refreshRndLab = function() {
      var company = GameManager.company;
      if (!rndCard) { var tmpF = company.flags.rndBudget; // tmpF pha 1: tỉ lệ ngân sách R&D (0..1)
        void 0 == tmpF && (tmpF = 0);
        rndCard = createProjectCard(100 * tmpF);
        rndCard.addClass("projectCardRight").addClass("rndCard");
        rndCard.find(".projectCardLabel").text("R&D lab".localize());
        rndCard.clickExcl(function() { visuals.scrollToZone(2, !0) });
        $("#gameUIContainer").append(rndCard);
        rndCard._gd_projectVisible = !0 }
      if (4 > GameManager.company.currentLevel || !company.flags.rndLabUnlocked) rndCard.hide();
      else {
        rndCard.show();
        // QUIRK gốc: đối số thứ 2 bị bỏ qua (như bên Hardware lab).
        updateProjectCard(rndCard, GameManager.currentRnDProject);
        company.rndCrew || (company.rndCrew = []);
        // Khác Hardware lab: ghế hoãn vẽ sau là 5 và 7.
        for (var tmpG = company.rndCrew, maxBudget = GameManager.getMaxRndBudget(),
            tmpF = CanvasManager.rightScreen.characterStage, deferred = [], i = 0; 12 >= i; i++) { // tmpG pha 1: mảng rndCrew; tmpF pha 2: characterStage màn phải
          tmpG.length < i + 1 && (tmpG.push(new ProjectWorkerVisual), tmpG[i].zone = 2, tmpG[i].setPosition(i), tmpG[i].loadAnimations()); var worker = tmpG[i];
          worker.getCurrentProject = function() { return GameManager.currentRnDProject };
          (function(visual, threshold) { visual.getAffordanceFactor = function() { return computeAffordance(maxBudget * company.flags.rndBudget, threshold) } })(worker, maxBudget / 12 * (i + 1));
          5 === i || 7 === i ? deferred.push(worker) : (tmpF.addChild(worker), labCrewVisuals.push(worker)) } i = 0;
        for (tmpG = deferred.length; i < tmpG; i++) tmpF.addChild(deferred[i]), labCrewVisuals.push(deferred[i]) // tmpG pha 2: số worker hoãn
      }
    };
  // Đổi zone hiện hành: bật cờ zoneXActiv cho CanvasManager, thu/mở slider ngân sách
  // trên thẻ lab tương ứng, và báo Media (story "lần đầu vào lab").
  visuals._zoneChanged = function(zone, animated) {
    var speed = animated ? "normal" : 0;
    CanvasManager.zone0Activ =
      0 === zone;
    CanvasManager.zone1Activ = 1 === zone;
    CanvasManager.zone2Activ = 2 === zone;
    2 != zone && rndCard && (rndCard.find(".projectBudgetSlider").slideUp(speed), rndCard.find(".projectCardLabel").slideDown(speed));
    2 == zone && rndCard && (rndCard.find(".projectBudgetSlider").slideDown(speed), rndCard.find(".projectCardLabel").slideUp(speed));
    0 != zone && hwCard && (hwCard.find(".projectBudgetSlider").slideUp(speed), hwCard.find(".projectCardLabel").slideDown(speed));
    0 == zone && hwCard && (hwCard.find(".projectBudgetSlider").slideDown(speed), hwCard.find(".projectCardLabel").slideUp(speed));
    updateCardSizes();
    2 == zone ? Media.enterRndLab(GameManager.company) : 0 == zone && Media.enterHwLab(GameManager.company)
  };
  // Màn hình nhỏ + đang có dự án → thêm class "small" để thẻ gọn lại.
  var updateCardSizes = function() { var isSmall = CanvasManager.isSmallScreen; if (rndCard) { var shouldShrink = isSmall && GameManager.currentRnDProject;
        shouldShrink && !rndCard.hasClass("small") ? rndCard.addClass("small") : !shouldShrink && rndCard.hasClass("small") && rndCard.removeClass("small") } hwCard && ((shouldShrink = isSmall && GameManager.currentHwProject) && !hwCard.hasClass("small") ? hwCard.addClass("small") : !shouldShrink && hwCard.hasClass("small") && hwCard.removeClass("small")) },
    // Cập nhật nội dung một thẻ dự án (icon/tên/tiến độ/điểm/chi phí/slider) — chỉ ghi DOM khi đổi.
    updateProjectCard = function(card) {
      if (card) {
        var tmpB = GameManager.company; // tmpB pha 1: company
        if (tmpB) {
          var budgetPercent = 100 * tmpB.flags.hwBudget,
            monthlyCost = GameManager.getLabCostPerMonth(0),
            project = GameManager.currentHwProject;
          card.hasClass("rndCard") && (project = GameManager.currentRnDProject,
            monthlyCost = GameManager.getLabCostPerMonth(2), budgetPercent = 100 * tmpB.flags.rndBudget);
          // QUIRK gốc: ".projectPointsRemaining" hiển thị startPoints - remainingPoints,
          // tức số điểm ĐÃ LÀM chứ không phải còn lại — GIỮ. tmpB pha 2: phần tử tiêu đề.
          !project && card._gd_projectVisible ? (card.find(".projectStatusContainer").slideUp(), card._gd_projectVisible = !1) : project && (card._gd_projectVisible || (card.find(".projectStatusContainer").slideDown(), card._gd_projectVisible = !0), card._gd_iconUrl != project.iconUri && (card.find(".projectIcon").attr("src", project.iconUri), card._gd_iconUrl = project.iconUri), card._gd_title != project.name && (tmpB = card.find(".projectTitle"), UI.maxFont("bold", tmpB, 20, project.name), card._gd_title = project.name), card._gd_progress != project.progress && (card.find(".projectProgress").stop().transit({
            width: 100 *
              project.progress + "%"
          }), card._gd_progress = project.progress), card._gd_pointsRemaining != project.remainingPoints && (card.find(".projectPointsRemaining").text(project.startPoints - project.remainingPoints), card._gd_pointsRemaining = project.remainingPoints));
          card._gd_budget !== monthlyCost && (card.find(".projectBudgetValue").text("{0} per month".localize().format(UI.getShortNumberString(monthlyCost))), card._gd_budget = monthlyCost);
          Math.round(card._gd_sliderValue) != Math.round(budgetPercent) && (card.find(".projectBudgetSlider").slider({ value: budgetPercent }), card._gd_sliderValue = budgetPercent);
          updateCardSizes()
        }
      }
    };
  visuals.updateProjectStatusCards = function() {
    GameManager.company.flags.hwLabUnlocked &&
      updateProjectCard(hwCard);
    GameManager.company.flags.rndLabUnlocked && updateProjectCard(rndCard)
  }
})();
