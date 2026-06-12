/**
 * boot/splash-startup.js — Màn hình splash + trình tự khởi động game.
 * Định nghĩa global: SplashScreen, Startup (Startup chỉ được khai báo, không gán gì thêm — quirk gốc).
 *
 * Luồng khởi động (desktop NW.js): $(document).ready -> initGame()
 *   -> init canvas/sound/Logger/GameManager -> ảnh sunrays load xong
 *   -> hiện EULA lần đầu -> DataStore.init -> onGameReady()
 *   -> có save: "Click to continue ..." / chưa có: "Click to start game ...".
 * Ngoài ra: resize cửa sổ ngoài splash -> autosave + reload slot "auto";
 * autosave khi đóng cửa sổ; chặn cuộn ngang và chuột giữa.
 *
 * Implicit global (gán không var — giữ nguyên): labelText, splashScreen.
 */
var SplashScreen = {},
  Startup = {};
(function() {
  // Hiện dialog EULA lần chạy đầu (đọc ./eula.txt); đã chấp nhận thì gọi thẳng onAccepted.
  function showEulaIfNeeded(onAccepted) {
    if (PlatformShim.ISWIN8 || !PlatformShim.hasNode || !PlatformShim.hasNode()) onAccepted();
    else try {
      var fs = require("fs");
      if (fs) {
        var eulaText = fs.readFileSync("./eula.txt", "utf8");
        if (eulaText)
          if (DataStore.getValue("eula-accepted")) onAccepted();
          else {
            var eulaWindow = $("#eulaWindow");
            // Nút từ chối -> đóng luôn cửa sổ game
            eulaWindow.find(".deleteButton").clickExclOnce(function() { window.close() });
            eulaWindow.find(".okButton").clickExclOnce(function() { eulaWindow.dialog("close");
              DataStore.setValue("eula-accepted", !0);
              onAccepted() });
            fs = eulaText; // tái sử dụng biến (quirk gốc): fs -> chuỗi HTML đã escape
            fs = fs.replace(/&/g, "&amp;").replace(/>/g, "&gt;").replace(/</g, "&lt;").replace(/\n/g, "<br>");
            eulaWindow.find(".eulaContainer").html(PlatformShim.toStaticHtml(fs));
            eulaWindow.gdDialog({ popout: !0, close: !1, zIndex: 2E4, onClose: function() { eulaWindow.find(".eulaContainer").empty() } })
          }
      }
    } catch (err) { onAccepted && onAccepted() }
  }

  // Gắn click lên splash để bắt đầu GAME MỚI ("Click/Tap to start game ...").
  function enableStartNewGame(splashElement) {
    // labelText là implicit global (quirk gốc) — giữ nguyên
    labelText = "Tap to start game ...".localize();
    isTouchRuntime() || (labelText = "Click to start game ...".localize());
    splashElement.clickExcl(function(event) { if (UI.isPanelOpen()) return UI.closePanels(), !1;
      UI.hideAboutBadge();
      splashElement.off("click");
      pulseLabel("Starting game...".localize());
      GameManager.startNewGame() });
    pulseLabel(labelText) }

  // Gắn click lên splash để TIẾP TỤC save gần nhất; load lỗi thì rơi về luồng game mới.
  function enableContinueGame(splashElement, saveHeader) {
    splashElement.clickExcl(function() {
      if (UI.isPanelOpen()) return UI.closePanels(),
        !1;
      splashElement.off("click");
      UI.hideAboutBadge();
      UI.fadeInTransitionOverlay(function() { SplashScreen.removeSplashScreen();
        GameManager.reload(saveHeader.slot, function() { Sound.playBackgroundMusic();
          GameManager.resume(!0) }, function() { enableStartNewGame(splashElement) }, !0) })
    })
  }

  // Chạy khi mọi thứ sẵn sàng: khôi phục fullscreen, hiện nhãn start/continue, bật draw loop.
  function onGameReady() {
    // Setting "windowed" = true nghĩa là đang fullscreen từ phiên trước -> toggle lại
    try { var nwWindow = require("nw.gui").Window.get(),
        windowedSetting = DataStore.getValue("windowed"); try {!0 != windowedSetting && "true" != windowedSetting || PlatformShim.toggleFullscreen() } catch (toggleErr) {} nwWindow.focus() } catch (err) {} $("#commandsAppBar")[0].disabled = !1;
    nwWindow = $("#splashScreen"); // tái sử dụng biến (quirk gốc): giờ là phần tử splash
    $("#splashProgress").fadeOut(400);
    var readyLabel = $("#gameReadyLabel"),
      saveGames = GameManager.getSaveGames();
    UI.showNewsletterWidget();
    UI.showMainMenuBanner();
    if (0 !== saveGames.length && saveGames.some(function(save) { return null != save })) {
      // Tái sử dụng biến (quirk gốc): saveGames -> chuỗi nhãn. Bản "Tap" không localize (quirk gốc).
      saveGames = "Tap to continue ...";
      isTouchRuntime() || (saveGames = "Click to continue ...".localize()); var gameToContinue = GameManager.getGameToContinue();
      gameToContinue && gameToContinue.companyName && $("#isAGameTycoonLabel").text("{0}".format(gameToContinue.companyName)).fadeIn(600).arctext({ radius: 350 });
      GameManager.pause(!0);
      enableContinueGame(nwWindow, gameToContinue);
      pulseLabel(saveGames, readyLabel) } else enableStartNewGame(nwWindow);
    GameManager.startDrawLoop()
  }
  CustomAlert.init();
  function isTouchRuntime() { return !!(PlatformShim.isTouchCapable && PlatformShim.isTouchCapable()) }
  // initGame: điểm vào chính lúc DOM sẵn sàng — init canvas, sound, GameManager, EULA, DataStore.
  var startupInitialized = !1,
    updateSplashPosition, initGame = function() {
      var progressElement = $("#splashProgress");
      progressElement.hide();
      $("#gameReadyLabel").hide();
      progressElement.fadeIn("fast");
      $("#splashScreen"); // quirk gốc: selector gọi xong vứt kết quả
      // Căn giữa ảnh splash 2990px theo kích thước cửa sổ (qua CSS động)
      updateSplashPosition = function() { var leftPx = (window.innerWidth - 2990) / 2 - 10,
          topPx = (window.innerHeight - 2990) / 2 - 70;
        $("#splashPositionStyle").html(".splashDynamicClass:before { top:{0}px; left:{1}px; }".format(topPx, leftPx)) };
      Localization.processHtml(document.body);
      CanvasManager.init(document.getElementById("canvasContainer"));
      CanvasManager.initLeftScreen(document.getElementById("canvasContainerLeft"));
      CanvasManager.initRightScreen(document.getElementById("canvasContainerRight"));
      startupInitialized = !0;
      updateSplashPosition();
      // ghg0/ghg1: chế độ Lite/trial (tên nội bộ GDT — giữ nguyên)
      GameManager.ghg0() ? ($("#gamePreviewLabel").text(">> Lite Version <<".localize()), GameManager.ghg1()) : $("#gamePreviewLabel").hide();
      $("#gameSavedOverlay").css({ opacity: 0 });
      $("#gamePausedOverlay").css({ opacity: 0 });
      $("#gameErrorOverlay").css({ opacity: 0 });
      applyWindowSize();
      Logger.load();
      Knowledge.loadPlayerKnowledge();
      Sound.init();
      GameManager.init();
      // Đợi ảnh sunrays load -> mờ backdrop tĩnh -> EULA -> DataStore.init -> onGameReady
      $("<img/>").attr("src", "./images/sunrays.png").load(function() {
        $("#splashStaticBackdrop").transition({ opacity: 0 }, 2E3);
        showEulaIfNeeded(function() {
          DataStore.init ? DataStore.init(onGameReady) :
            onGameReady()
        })
      });
      lastWindowWidth = $(window).width();
      lastWindowHeight = $(window).height();
      ghg4.init()
    },
    // Đặt text cho nhãn (mặc định #gameReadyLabel) và cho nhấp nháy "pulsate"
    pulseLabel = function(text, labelElement) { labelElement || (labelElement = $("#gameReadyLabel"));
      labelElement && (labelElement.text(text), labelElement.delay(400).effect("pulsate", { times: 50 }, 2E3)) };
  // Hiện lại splash (vd sau khi kết thúc game) và gắn lại luồng continue.
  SplashScreen.reshow = function(gameToContinue) {
    var gameManager = GameManager;
    // splashScreen là implicit global (quirk gốc) — giữ nguyên
    splashScreen = $("#splashScreen");
    splashScreen.fadeIn();
    // Quirk gốc: tham số truyền vào bị ghi đè ngay — luôn dùng save gần nhất
    gameToContinue = GameManager.getGameToContinue();
    enableContinueGame(splashScreen, gameToContinue);
    setTimeout(function() {
      UI.isTransitionVisible && UI.fadeOutTransitionOverlay(function() {
        gameManager.systemPause ? gameManager.pause(!0) : gameManager.resume(!0);
        gameManager.playerPause ? gameManager.pause(!1) : gameManager.resume(!1);
        gameManager.loadInProgress = !1
      });
      UI.showAboutBadge();
      UI.showNewsletterWidget();
      UI.showMainMenuBanner()
    }, 300)
  };
  // Ẩn splash nếu đang hiện; trả về true nếu có ẩn thật.
  SplashScreen.removeSplashScreen = function() { var splashElement = $("#splashScreen"); return splashElement.is(":visible") ? (splashElement.fadeOut("slow"), UI.hideAboutBadge(), !0) : !1 };
  SplashScreen.isVisible = function() { return $("#splashScreen").is(":visible") };
  function isTextInputFocused() {
    var activeElement = document.activeElement;
    if (!activeElement) return !1;
    var tagName = activeElement.tagName ? activeElement.tagName.toLowerCase() : "";
    return "input" == tagName || "textarea" == tagName || "select" == tagName || !!activeElement.isContentEditable
  }
  function isNativeInputActive() {
    return !!(window.AndroidNativeInput && window.AndroidNativeInput.isActive && window.AndroidNativeInput.isActive())
  }
  // Khi resize "ổn định" (sau debounce 100ms): đang ở splash thì chỉ căn lại ảnh,
  // đang trong game thì autosave rồi reload slot "auto" để dựng lại toàn bộ canvas.
  var lastWindowWidth, lastWindowHeight, onResizeSettled = function() {
      var width = $(window).width(),
        height = $(window).height();
      if (!startupInitialized) return;
      if (width != lastWindowWidth || height != lastWindowHeight) lastWindowWidth = width, lastWindowHeight = height, $("#splashScreen").is(":visible") ? updateSplashPosition && updateSplashPosition() : (GameManager.pause(!0), GameManager.autoSave(function() {
        GameManager.reload("auto",
          void 0, void 0, !0)
      }))
    },
    // Áp kích thước cửa sổ hiện tại lên body + các canvas
    applyWindowSize = function() { var width = $(window).width(),
        height = $(window).height();
      $(document.body).width(width).height(height);
      if (!startupInitialized || !CanvasManager.updateCanvasSizes) return;
      CanvasManager.updateCanvasSizes(width, height);
      CanvasManager.update() },
    resizeTimer;
  $(window).resize(function() { if (!startupInitialized) return;
    if (isTouchRuntime() && isNativeInputActive()) return;
    if (isTouchRuntime() && isTextInputFocused()) return;
    applyWindowSize();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(onResizeSettled, 100) });
  // Điểm vào: chỉ desktop/WebView thường (Win8 có luồng riêng). Có Greenworks thì đồng bộ workshop trước.
  PlatformShim.ISWIN8 || $(document).ready(function() { initGame();
    "undefined" != typeof Greenworks && Greenworks ? Greenworks.synchronize() : ($("#greenworksLoading").remove(), ModSupport.init()) });
  // Vá jQuery UI slider: chặn điều khiển bàn phím trên slider ngân sách
  $.prototype.slider_old = $.prototype.slider;
  $.prototype.slider = function() {
    var result = $.prototype.slider_old.apply(this,
      arguments);
    ".projectBudgetSlider" != this.selector && ".simplemodal-data .budgetSlider" != this.selector || this.find(".ui-slider-handle").unbind("keydown");
    return result
  };
  // Autosave trước khi đóng cửa sổ NW.js
  if (PlatformShim.hasNode && PlatformShim.hasNode()) { var appWindow = require("nw.gui").Window.get();
    appWindow.on("close", function() { GameManager.autoSave();
      appWindow.close(!0) }) }
  // Chặn cuộn ngang (trackpad) và click chuột giữa
  document.addEventListener("DOMMouseScroll", function(event) { event.axis == event.HORIZONTAL_AXIS && (event.stopPropagation(), event.preventDefault(), event.cancelBubble = !1); return !1 }, !1);
  document.onmousedown = function(event) { 2 == event.which && event.preventDefault() }
})();
