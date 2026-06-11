/**
 * Achievements — gồm 2 phần:
 * 1) UI.showAchievements: toast achievement giữa màn hình (xếp hàng lần lượt,
 *    mỗi cái ~4.2s, làm chậm game qua UI._achievementsActiveTimeModifier,
 *    tạm dừng nhạc nền lặp trong lúc chiếu).
 * 2) UI.toggleAchievementPanel: panel trượt liệt kê toàn bộ achievement
 *    (đã đạt xếp trước, chưa đạt mờ đi; achievement ẩn chỉ hiện khi đã đạt).
 */
(function() {
  var activeToasts = [],
    shownAchievementIds = [];
  UI.resetAchievementsUI = function() { activeToasts.forEach(function(toast) { toast.remove() });
    activeToasts = [];
    shownAchievementIds = [];
    UI._achievementsActiveTimeModifier = 1 };
  UI._resetCallbacks.push(UI.resetAchievementsUI);
  UI._achievementsActiveTimeModifier = 1;
  UI.showAchievements = function(achievements) {
    var gameId = GameManager.gameId,
      delay = 200,
      // Dùng div ẩn + animate font-size như một tween 1→0 để hạ time modifier mượt
      timeModifierTween = $("<div></div>");
    timeModifierTween.css("font-size", 1).animate({ "font-size": 0 }, { duration: 200, easeing: "easein", step: function(value, fx) { GameManager.gameId == gameId && (UI._achievementsActiveTimeModifier = value) } });
    setTimeout(function() { Sound.pauseAllLoopingFx() },
      delay);
    for (var i = 0; i < achievements.length; i++) {
      var achievement = achievements[i];
      if (-1 == shownAchievementIds.indexOf(achievement.id)) {
        shownAchievementIds.push(achievement.id);
        var body = $(document.body),
          toast = $("#achievementTemplate").clone().hide();
        toast.removeAttr("id");
        // posX/posY: khởi đầu là kích thước màn hình, sau thu về tọa độ tâm toast
        var posX = document.body.clientWidth,
          posY = document.body.clientHeight;
        toast.css({ position: "absolute", "z-index": 5E4, top: -posY });
        achievement.tint && (toast.find(".tint").css("color", achievement.tint), toast.find(".backgroundTint").css("background", achievement.tint));
        body.append(toast);
        var toastWidth = toast.width(),
          toastHeight = toast.height();
        toast.find(".title").text(achievement.title).hide().css("margin-left", -posX / 2 - toastWidth);
        toast.find(".descr").text(achievement.description).hide().css("margin-left",
          posX + toastWidth);
        posX /= 2;
        posY /= 2;
        posX -= toastWidth / 2;
        posY -= toastHeight / 2;
        // Mỗi toast chờ startDelay rồi bay vào giữa, chiếu hiệu ứng, 4s sau tự gỡ
        (function(toastElement, toastAchievement, startDelay) {
          toastElement.delay(startDelay).queue(function() {
            Sound.playSoundOnce("achievement1", 0.3);
            toastElement.show().transition({ left: posX, top: posY }, 200, "out");
            toastElement.find(".achievement.unlocked").transition({ "margin-top": -25, delay: 200 }, 200, "out");
            toastElement.find(".title").show().transition({ "margin-left": 0, delay: 500 }, 200, "out");
            toastElement.find(".descr").show().transition({ "margin-left": 0, delay: 700 }, 200, "out");
            toastElement.find(".sliceGlow").transition({ "margin-left": -230, opacity: 0, delay: 200 }, 800).transition({ "margin-left": 120, opacity: 0.5 },
              400, "out").transition({ "margin-left": 230, opacity: 0 }, 800, "out");
            setTimeout(function() { toastElement.find(".achievement.innerContainer").addClass("hideState");
              setTimeout(function() { toastElement.remove();
                GameManager.gameId == gameId && (activeToasts.remove(toastElement), shownAchievementIds.remove(toastAchievement.id), Achievements.complete(toastAchievement)) }, 400) }, 4E3);
            $(this).dequeue()
          })
        })(toast, achievement, delay);
        activeToasts.push(toast);
        delay += 4200
      }
    }
    // Hết hàng chờ: trả time modifier về 1 và mở lại nhạc nền
    timeModifierTween.delay(delay).animate({ "font-size": 1 }, { duration: 200, easeing: "easein", step: function(value, fx) { GameManager.gameId == gameId && (UI._achievementsActiveTimeModifier = value) } });
    setTimeout(function() { Sound.resumeAllLoopingFx() },
      delay + 200)
  };
  // Panel đang mở thì click ngoài = đóng panel (gắn vào UI.overrideClick)
  var closeOnOutsideClick = function(clickEvent) { if (UI.isPanelOpen()) return UI.closePanels(), !1 };
  UI._isAchievementsPanelVisible = !1;
  UI.toggleAchievementPanel = function() {
    UI._isHighScorePanelVisible && UI.toggleHighScorePanel();
    var panel = $("#achievementsPanel");
    panel.hasClass("hidden") ? (renderAchievementsList(panel.find(".achievementsContainer")), panel.show().removeClass("hidden").addClass("show"), $("#gameContainerWrapper").focus(), panel.delay(400).queue(function() { UI.overrideClick = closeOnOutsideClick;
      GameManager.pause(!0, !0);
      $(this).dequeue() }), UI._isAchievementsPanelVisible = !0) : (panel.removeClass("show").addClass("hidden"),
      UI.overrideClick = null, UI._isAchievementsPanelVisible = !1, GameManager.resume(!0, !0), panel.delay(400).queue(function() { $(this).hide();
        $(this).dequeue() }))
  };
  // Đổ danh sách achievement vào panel: đã đạt trước, chưa đạt sau (mờ)
  var renderAchievementsList = function(container) {
    container.empty();
    for (var items = Achievements.getAllItems().filter(function(item) { return Achievements.hasAchieved(item) || !item.hidden }), achieved = [], locked = [], i = 0; i < items.length; i++) { var item = items[i];
      Achievements.hasAchieved(item) ? achieved.push(item) : locked.push(item) } items = achieved.concat(locked);
    var template = $("#achievementTemplate");
    template = template.clone();
    template.find(".achievement.unlocked").remove();
    template.find(".achievement.dismiss").remove();
    for (i = 0; i < items.length; i++) { var item = items[i],
        isAchieved = i < achieved.length,
        element = template.clone();
      element.removeAttr("id");
      element.find(".title").text(item.title);
      element.find(".descr").text(item.description);
      item.tint && (element.find(".tint").css("color", item.tint), element.find(".backgroundTint").css("background", item.tint));
      isAchieved || element.find(".achievement").addClass("disabled");
      container.append(element) } UI.createDraggable(container)
  }
})();
