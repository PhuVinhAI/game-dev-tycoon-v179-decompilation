/**
 * CanvasManager — quản lý 3 "màn" canvas xếp lớp (nền / overlay nền / nhân vật,
 * màn chính có thêm lớp foreground): màn chính (văn phòng), leftScreen (Hardware
 * lab) và rightScreen (R&D lab) ở level 4. update() tôn trọng frame-skip và chỉ
 * vẽ zone đang hiển thị.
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
