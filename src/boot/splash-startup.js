/**
 * boot/splash-startup.js — Màn hình splash + trình tự khởi động game.
 * Định nghĩa global: SplashScreen, Startup (Startup chỉ được khai báo, không gán gì thêm — quirk gốc).
 *
 * Luồng khởi động (desktop NW.js): $(document).ready -> initGame()
 *   -> init canvas/sound/Logger/GameManager -> ảnh sunrays load xong
 *   -> hiện EULA lần đầu -> DataStore.init -> nạp giao diện TAG của core
 *   -> nạp mod tùy chọn, mở menu TAG và khởi động vòng lặp vẽ.
 * Ngoài ra: resize cửa sổ ngoài splash -> autosave + reload slot "auto";
 * autosave khi đóng cửa sổ; chặn cuộn ngang và chuột giữa.
 */

import { PlatformShim } from "../core/platform-shim.js";
import { DataStore } from "../persistence/data-store.js";
import { NwAdapter } from "../platform/nw-adapter.js";
import { GameManager } from "../core/game-manager.js";
import { Logger } from "../core/logger.js";
import { CustomAlert } from "../presentation/ui/widgets/custom-alert.js";
import { Localization } from "../core/localization.js";
import { publishRuntime, runtimeGlobals } from "../runtime/compatibility.js";

let SplashScreen = {},
  Startup = {};
(function () {
  let lastWindowWidth, lastWindowHeight, onResizeSettled, applyWindowSize, resizeTimer;

  // Hiện dialog EULA lần chạy đầu (đọc ./eula.txt); đã chấp nhận thì gọi thẳng onAccepted.
  function showEulaIfNeeded(onAccepted) {
    if (PlatformShim.ISWIN8 || !PlatformShim.hasNode || !PlatformShim.hasNode()) onAccepted();
    else
      try {
        let fs = require("fs");
        if (fs) {
          const eulaText = fs.readFileSync("./eula.txt", "utf8");
          if (eulaText)
            if (DataStore.getValue("eula-accepted")) onAccepted();
            else {
              const eulaWindow = $("#eulaWindow");
              // Nút từ chối -> đóng luôn cửa sổ game
              eulaWindow.find(".deleteButton").clickExclOnce(function () {
                window.close();
              });
              eulaWindow.find(".okButton").clickExclOnce(function () {
                eulaWindow.dialog("close");
                DataStore.setValue("eula-accepted", true);
                onAccepted();
              });
              fs = eulaText; // tái sử dụng biến (quirk gốc): fs -> chuỗi HTML đã escape
              fs = fs
                .replace(/&/g, "&amp;")
                .replace(/>/g, "&gt;")
                .replace(/</g, "&lt;")
                .replace(/\n/g, "<br>");
              eulaWindow.find(".eulaContainer").html(PlatformShim.toStaticHtml(fs));
              eulaWindow.gdDialog({
                popout: true,
                close: false,
                zIndex: 2e4,
                onClose: function () {
                  eulaWindow.find(".eulaContainer").empty();
                },
              });
            }
        }
      } catch (err) {
        onAccepted && onAccepted();
      }
  }

  // Mở menu TAG sau khi toàn bộ giao diện core đã nạp xong.
  function onGameReady() {
    // App luôn mở fullscreen (package.json); windowed=true nghĩa là phiên trước chọn cửa sổ -> toggle một lần.
    try {
      const windowedSetting = DataStore.getValue("windowed");
      try {
        (true != windowedSetting && "true" != windowedSetting) || PlatformShim.toggleFullscreen();
      } catch (toggleErr) {}
      NwAdapter.focusWindow();
    } catch (err) {}
    $("#commandsAppBar")[0].disabled = false;
    $("#splashProgress").hide();
    $("#mainMenuButton").show();
    tagMod.showMainMenu();
    GameManager.startDrawLoop();
  }
  function loadGameInterface() {
    tagMod
      .load()
      .then(function () {
        ModSupport.init();
        onGameReady();
      })
      .catch(function (error) {
        Logger.LogError(
          "Could not load the TAG interface",
          error,
          "Could not load the TAG interface".localize()
        );
      });
  }
  CustomAlert.init();
  function isTouchRuntime() {
    return !!(PlatformShim.isTouchCapable && PlatformShim.isTouchCapable());
  }
  // initGame: điểm vào chính lúc DOM sẵn sàng — init canvas, sound, GameManager, EULA, DataStore.
  let startupInitialized = false,
    updateSplashPosition,
    initGame = function () {
      const progressElement = $("#splashProgress");
      progressElement.hide();
      progressElement.fadeIn("fast");
      $("#splashScreen"); // quirk gốc: selector gọi xong vứt kết quả
      // Căn giữa ảnh splash 2990px theo kích thước cửa sổ (qua CSS động)
      updateSplashPosition = function () {
        const leftPx = (window.innerWidth - 2990) / 2 - 10,
          topPx = (window.innerHeight - 2990) / 2 - 70;
        $("#splashPositionStyle").html(
          ".splashDynamicClass:before { top:{0}px; left:{1}px; }".format(topPx, leftPx)
        );
      };
      Localization.processHtml(document.body);
      runtimeGlobals.CanvasManager.init(document.getElementById("canvasContainer"));
      runtimeGlobals.CanvasManager.initLeftScreen(document.getElementById("canvasContainerLeft"));
      runtimeGlobals.CanvasManager.initRightScreen(document.getElementById("canvasContainerRight"));
      startupInitialized = true;
      updateSplashPosition();
      $("#gameSavedOverlay").css({ opacity: 0 });
      $("#gamePausedOverlay").css({ opacity: 0 });
      $("#gameErrorOverlay").css({ opacity: 0 });
      applyWindowSize();
      Logger.load();
      runtimeGlobals.Knowledge.loadPlayerKnowledge();
      runtimeGlobals.Sound.init();
      GameManager.init();
      // Đợi ảnh, EULA và thiết lập trước khi nạp giao diện.
      $("<img/>")
        .attr("src", "./images/sunrays.png")
        .load(function () {
          $("#splashStaticBackdrop").transition({ opacity: 0 }, 2e3);
          showEulaIfNeeded(function () {
            DataStore.init ? DataStore.init(loadGameInterface) : loadGameInterface();
          });
        });
      lastWindowWidth = $(window).width();
      lastWindowHeight = $(window).height();
      return;
    };
  // Quay về menu TAG khi kết thúc ván hoặc khi hủy tải bản lưu.
  SplashScreen.reshow = function () {
    const gameManager = GameManager;
    tagMod.showMainMenu();
    setTimeout(function () {
      runtimeGlobals.UI.isTransitionVisible &&
        runtimeGlobals.UI.fadeOutTransitionOverlay(function () {
          gameManager.systemPause ? gameManager.pause(true) : gameManager.resume(true);
          gameManager.playerPause ? gameManager.pause(false) : gameManager.resume(false);
          gameManager.loadInProgress = false;
        });
      runtimeGlobals.UI.showAboutBadge();
    }, 300);
  };
  // Ẩn splash nếu đang hiện; trả về true nếu có ẩn thật.
  SplashScreen.removeSplashScreen = function () {
    const splashElement = $("#splashScreen");
    return splashElement.is(":visible")
      ? (tagMod.closeMainMenu(), runtimeGlobals.UI.hideAboutBadge(), true)
      : false;
  };
  SplashScreen.isVisible = function () {
    return $("#splashScreen").is(":visible");
  };
  function isTextInputFocused() {
    const activeElement = document.activeElement;
    if (!activeElement) return false;
    const tagName = activeElement.tagName ? activeElement.tagName.toLowerCase() : "";
    return (
      "input" == tagName ||
      "textarea" == tagName ||
      "select" == tagName ||
      !!activeElement.isContentEditable
    );
  }
  function isNativeInputActive() {
    return !!(
      window.AndroidNativeInput &&
      window.AndroidNativeInput.isActive &&
      window.AndroidNativeInput.isActive()
    );
  }
  // Khi resize "ổn định" (sau debounce 100ms): đang ở splash thì chỉ căn lại ảnh,
  // đang trong game thì autosave rồi reload slot "auto" để dựng lại toàn bộ canvas.
  ((onResizeSettled = function () {
    const width = $(window).width(),
      height = $(window).height();
    if (!startupInitialized) return;
    if (width != lastWindowWidth || height != lastWindowHeight)
      ((lastWindowWidth = width),
        (lastWindowHeight = height),
        $("#splashScreen").is(":visible")
          ? updateSplashPosition && updateSplashPosition()
          : (GameManager.pause(true),
            GameManager.autoSave(function () {
              GameManager.reload("auto", undefined, undefined, true);
            })));
  }),
    // Áp kích thước cửa sổ hiện tại lên body + các canvas
    (applyWindowSize = function () {
      const width = $(window).width(),
        height = $(window).height();
      $(document.body).width(width).height(height);
      if (!startupInitialized || !runtimeGlobals.CanvasManager.updateCanvasSizes) return;
      runtimeGlobals.CanvasManager.updateCanvasSizes(width, height);
      runtimeGlobals.CanvasManager.update();
    }));
  $(window).resize(function () {
    if (!startupInitialized) return;
    if (isTouchRuntime() && isNativeInputActive()) return;
    if (isTouchRuntime() && isTextInputFocused()) return;
    applyWindowSize();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(onResizeSettled, 100);
  });
  $(document).ready(initGame);
  // Vá jQuery UI slider: chặn điều khiển bàn phím trên slider ngân sách
  $.prototype.slider_old = $.prototype.slider;
  $.prototype.slider = function () {
    const result = $.prototype.slider_old.apply(this, arguments);
    (".projectBudgetSlider" != this.selector && ".simplemodal-data .budgetSlider" != this.selector) ||
      this.find(".ui-slider-handle").unbind("keydown");
    return result;
  };
  // Autosave trước khi đóng cửa sổ NW.js
  if (PlatformShim.hasNode && PlatformShim.hasNode() && NwAdapter.isAvailable()) {
    NwAdapter.onWindowClose(function () {
      GameManager.autoSave();
      NwAdapter.closeWindow(true);
    });
  }
  // Chặn cuộn ngang (trackpad) và click chuột giữa
  document.addEventListener(
    "DOMMouseScroll",
    function (event) {
      event.axis == event.HORIZONTAL_AXIS &&
        (event.stopPropagation(), event.preventDefault(), (event.cancelBubble = false));
      return false;
    },
    false
  );
  document.onmousedown = function (event) {
    2 == event.which && event.preventDefault();
  };
})();

publishRuntime({
  get SplashScreen() {
    return SplashScreen;
  },
  set SplashScreen(value) {
    SplashScreen = value;
  },
  get Startup() {
    return Startup;
  },
  set Startup(value) {
    Startup = value;
  },
});

export { SplashScreen, Startup };
