/**
 * GameStatusBar — bảng trạng thái dự án treo giữa mép trên màn hình văn phòng:
 * tên game/engine/hợp đồng (tự dò cỡ chữ cho vừa khung), dòng chi tiết (topic/genre),
 * progress bar (thời gian còn lại…), dòng trạng thái, và các bóng điểm
 * Design / Technology / Bugs (+ "Remaining" khi làm engine, + Hype khi có hype).
 * VisualsManager.reset dựng và canh giữa; GameManager gọi các hàm start-, finish-, update-.
 *
 * QUIRK GIỮ NGUYÊN:
 * - Constructor: bugs.x = this.x - 120 — this.x luôn bằng 0 tại thời điểm đó (phép trừ vô nghĩa).
 * - endDevelopment ghi thẳng GameManager.spawnedPoints = 0 (side effect lên global).
 * - getGlobalLocationOfPointsDisplay tái sử dụng tham số pointType làm bóng điểm tra được.
 * - tmpA trong constructor: font family → toạ độ y của bóng điểm (minifier tái sử dụng).
 */

import { UI } from "../ui/init.js";
import { BUGS_COLOR, DESIGN_POINTS_COLOR, TECHNOLOGY_POINTS_COLOR } from "./point-colors.js";
import { GameManager } from "../../core/game-manager.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let GameStatusBar = function () {
  this.initialize();
  this.width = 300;
  this.textContainerHeight = this.height = 80;
  this.mainShape = new createjs.Shape();
  this.addChild(this.mainShape);
  this.gameName = new createjs.Text();
  this.gameName.textBaseline = "middle";
  this.addChild(this.gameName);
  // tmpA: font family hệ thống → (phía dưới) toạ độ y chung của bóng điểm Design/Technology.
  let tmpA = UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans";
  this.gameDetailText = new createjs.Text("", "12pt {0}".format(tmpA), "black");
  this.gameDetailText.textAlign = "center";
  this.gameDetailText.textBaseline = "alphabetic";
  this.gameDetailText.text = "No Project".localize();
  this.gameDetailText.x = this.width / 2;
  this.gameDetailText.y = this.textContainerHeight / 2 + 10;
  this.gameDetailText.lineHeight = this.gameDetailText.getMeasuredLineHeight();
  this.addChild(this.gameDetailText);
  this.progressBar = new runtimeGlobals.ProgressBarVisual();
  this.progressBar.height = 20;
  this.progressBar.width = this.width - 60;
  this.progressBar.x = 30;
  this.progressBar.y = this.textContainerHeight - 25;
  this.progressBar.alpha = 0;
  this.addChild(this.progressBar);
  this.stateText = new createjs.Text("", "10pt {0}".format(tmpA), "DimGray");
  this.stateText.x = this.width / 2;
  this.stateText.y = this.textContainerHeight - 11;
  this.stateText.textAlign = "center";
  this.stateText.textBaseline = "alphabetic";
  this.addChild(this.stateText);
  tmpA = this.textContainerHeight / 2 - 30;
  this.designPoints = new runtimeGlobals.PointsDisplayVisual(
    DESIGN_POINTS_COLOR,
    "black",
    "Design".localize()
  );
  this.designPoints.x = -30;
  this.designPoints.y = tmpA;
  this.addChild(this.designPoints);
  this.technologyPoints = new runtimeGlobals.PointsDisplayVisual(
    TECHNOLOGY_POINTS_COLOR,
    "black",
    "Technology".localize()
  );
  this.technologyPoints.x = this.width - 30;
  this.technologyPoints.y = tmpA;
  this.addChild(this.technologyPoints);
  this.bugs = new runtimeGlobals.PointsDisplayVisual(BUGS_COLOR, "black", "Bugs".localize());
  this.bugs.x = this.x - 120; // QUIRK: this.x luôn = 0 ở đây — thực chất là hằng -120.
  this.bugs.y = 0;
  this.bugs.size = 100;
  this.addChild(this.bugs);
  this.enginePoints = new runtimeGlobals.PointsDisplayVisual(
    TECHNOLOGY_POINTS_COLOR,
    "black",
    "Remaining".localize("label for visual which shows 'points remaining'")
  );
  this.enginePoints.x = this.width / 2 - this.enginePoints.size / 4;
  this.enginePoints.y = this.textContainerHeight + 5;
  this.enginePoints.alpha = 0;
  this.addChild(this.enginePoints);
  this.hypePoints = new runtimeGlobals.HypePointsVisual();
  this.hypePoints.x = this.width / 2 - this.hypePoints.width / 2;
  this.hypePoints.y = this.textContainerHeight;
  this.hypePoints.alpha = 0;
  this.addChildAt(this.hypePoints, 0);
  this.isInvalid = true;
};
(function () {
  GameStatusBar.prototype = new createjs.Container();
  const proto = GameStatusBar.prototype;
  proto.reset = function () {
    this.finishEngine();
  };
  // Bắt đầu dev game: hiện bóng điểm D/T/Bugs + tên game; trả stateText về kiểu thường.
  proto.startDevelopment = function () {
    createjs.Tween.get(this.designPoints).to({ alpha: 1 }, 400);
    createjs.Tween.get(this.technologyPoints).to({ alpha: 1 }, 400);
    createjs.Tween.get(this.bugs).to({ alpha: 1 }, 400);
    createjs.Tween.get(this.gameName).to({ alpha: 1 }, 400);
    this.stateText.shadow = null;
    this.stateText.color = "DimGray";
    createjs.Tween.get(this.stateText).to({ alpha: 1 }, 400);
  };
  // Bắt đầu làm engine: ẩn D/T/Bugs, hiện bóng "Remaining" + tên engine.
  proto.startEngine = function () {
    createjs.Tween.get(this.designPoints).to({ alpha: 0 }, 400);
    createjs.Tween.get(this.technologyPoints).to({ alpha: 0 }, 400);
    createjs.Tween.get(this.bugs).to({ alpha: 0 }, 400);
    createjs.Tween.get(this.enginePoints).to({ alpha: 1 }, 400);
    this.updateGameNameText(GameManager.currentEngineDev.name);
    this.gameDetailText.text = "Custom Game Engine".localize();
    createjs.Tween.get(this.gameName).to({ alpha: 1 }, 400);
  };
  // Bắt đầu hợp đồng: hiện D/T (số điểm CÒN LẠI), ẩn Bugs, progress bar = "Time Left".
  proto.startContract = function () {
    const contract = GameManager.currentContract;
    createjs.Tween.get(this.designPoints).to({ alpha: 1 }, 400);
    createjs.Tween.get(this.technologyPoints).to({ alpha: 1 }, 400);
    createjs.Tween.get(this.bugs).to({ alpha: 0 }, 400);
    this.updateGameNameText(contract.name);
    this.gameDetailText.text = "Contract".localize();
    this.stateText.text = "Time Left".localize("label for progressbar");
    this.stateText.shadow = null;
    this.stateText.color = "DimGray";
    createjs.Tween.get(this.stateText).to({ alpha: 1 }, 400);
    createjs.Tween.get(this.gameName).to({ alpha: 1 }, 400);
  };
  proto.finishContract = function () {
    this.endDevelopment();
  };
  proto.finishEngine = function () {
    this.enginePoints.alpha = 0;
    this.endDevelopment();
  };
  // Về trạng thái "No Project": mờ bóng điểm (0.2), ẩn tên/trạng thái/progress/hype,
  // reset điểm về 0. QUIRK: ghi thẳng GameManager.spawnedPoints = 0.
  proto.endDevelopment = function () {
    this.designPoints.alpha = 0.2;
    this.technologyPoints.alpha = 0.2;
    this.bugs.alpha = 0.2;
    this.gameName.alpha = 0;
    this.stateText.alpha = 0;
    this.progressBar.alpha = 0;
    this.hypePoints.alpha = 0;
    this.gameDetailText.text = "No Project".localize();
    this.designPoints.updatePoints(0);
    this.technologyPoints.updatePoints(0);
    this.bugs.updatePoints(0);
    this.updateProgress(false);
    GameManager.spawnedPoints = 0;
  };
  proto.onTick = function () {
    this.isInvalid && (this.redraw(), (this.isInvalid = false));
  };
  // Cập nhật progress bar: progress falsy/NaN → fade ẩn + stateText về xám; có giá trị →
  // gán/tween progress, và nếu bar đang ẩn thì hiện + stateText trắng có bóng đổ.
  proto.updateProgress = function (progress, animate, durationMs) {
    durationMs || (durationMs = 400);
    !progress || isNaN(progress)
      ? 1 === this.progressBar.alpha &&
        (createjs.Tween.get(this.progressBar).to({ alpha: 0 }, durationMs),
        (this.stateText.shadow = null),
        (this.stateText.color = "DimGray"))
      : (animate && 0 < progress
          ? createjs.Tween.get(this.progressBar).to({ progress: progress }, durationMs)
          : (this.progressBar.progress = progress),
        0 === this.progressBar.alpha &&
          (createjs.Tween.get(this.progressBar).to({ alpha: 1 }, durationMs),
          (this.stateText.color = "white"),
          (this.stateText.shadow = new createjs.Shadow("black", 0, 0, 2))));
  };
  proto.updateStatusMessage = function (message) {
    this.stateText.text = message;
    this.stateText.lineHeight || (this.stateText.lineHeight = this.stateText.getMeasuredLineHeight());
    0 === this.stateText.alpha && createjs.Tween.get(this.stateText).to({ alpha: 1 }, 400);
  };
  proto.updateHypePoints = function (hype) {
    this.hypePoints.points != hype &&
      ((this.hypePoints.points = hype),
      this.hypePoints.updateText("Hype {0}".localize("hype {0} points").format(hype)));
    0 === this.hypePoints.alpha && createjs.Tween.get(this.hypePoints).to({ alpha: 1 }, 400);
  };
  // Toạ độ toàn cục tâm bóng điểm theo loại — đích cho điểm bay của CharacterOverlay.
  // QUIRK tái sử dụng tham số: pointType → bóng điểm tra được.
  proto.getGlobalLocationOfPointsDisplay = function (pointType) {
    pointType =
      "t" === pointType
        ? this.technologyPoints
        : "e" === pointType
          ? this.enginePoints
          : "b" === pointType
            ? this.bugs
            : this.designPoints;
    return this.localToGlobal(pointType.x + pointType.size / 4, pointType.y + pointType.size / 4);
  };
  // Lóe bóng điểm theo loại ("br" cũng tính là bugs); onComplete chuyển tiếp cho pulse.
  proto.pulsePointsDisplay = function (pointType, onComplete) {
    ("t" === pointType
      ? this.technologyPoints
      : "e" === pointType
        ? this.enginePoints
        : "b" === pointType || "br" === pointType
          ? this.bugs
          : this.designPoints
    ).pulse(onComplete);
  };
  // Thay Text tên game (giữ nguyên vị trí lớp cũ): do-while giảm cỡ chữ từ 24 (bước 2,
  // sàn 10) tới khi 1.1 × bề rộng đo được vừa khung. nameText: chuỗi font → Text.
  proto.updateGameNameText = function (title) {
    let fontSize, fontFamily, nameText;

    const childIndex = this.children.indexOf(this.gameName);
    this.removeChild(this.gameName);
    ((fontSize = 24), (fontFamily = UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans"));
    do
      ((nameText = "{0}pt {1}".format(fontSize, fontFamily)),
        (nameText = new createjs.Text(title, nameText, "black")),
        (fontSize = fontSize - 2));
    while (1.1 * nameText.getMeasuredWidth() > this.width && 10 < fontSize);
    nameText.textAlign = "center";
    nameText.textBaseline = "middle";
    nameText.lineHeight = nameText.getMeasuredLineHeight();
    nameText.y = this.textContainerHeight / 4;
    nameText.x = 30 + (this.width - 60) / 2;
    nameText.maxWidth = this.width - 60;
    this.gameName = nameText;
    this.addChildAt(this.gameName, childIndex);
  };
  // Tên + dòng chi tiết "topic / genre" của game đang dev (genre phụ nối bằng "-").
  proto.updateGameName = function () {
    const game = GameManager.company.currentGame;
    game &&
      game.topic &&
      game.genre &&
      (this.updateGameNameText(game.title),
      (this.gameDetailText.text = game.topic.name + " / " + game.genre.name),
      game.secondGenre && (this.gameDetailText.text += "-" + game.secondGenre.name));
  };
  // Đồng bộ số điểm: game đang dev → D/T/Bugs; làm engine → Remaining; hợp đồng → D/T còn lại.
  // current: game hiện tại → (nhánh cuối) tái sử dụng làm contract hiện tại.
  proto.updatePoints = function () {
    let current = GameManager.company.currentGame;
    current
      ? (this.designPoints.updatePoints(current.designPoints),
        this.technologyPoints.updatePoints(current.technologyPoints),
        this.bugs.updatePoints(current.bugs))
      : GameManager.currentEngineDev
        ? this.enginePoints.updatePoints(GameManager.currentEngineDev.remainingPointsDisplay)
        : GameManager.currentContract &&
          ((current = GameManager.currentContract),
          this.designPoints.updatePoints(current.visualDRemaining),
          this.technologyPoints.updatePoints(current.visualTRemaining));
  };
  // Khung nền bo góc trắng mờ (vẽ 1 lần khi isInvalid).
  proto.redraw = function () {
    const graphics = this.mainShape.graphics;
    graphics.beginFill(createjs.Graphics.getRGB(255, 255, 255, 0.8));
    graphics.beginStroke("black");
    graphics.setStrokeStyle(1);
    graphics.drawRoundRect(0, 0, this.width, this.textContainerHeight, 14.3);
    graphics.closePath();
  };
})();

publishRuntime({
  get GameStatusBar() {
    return GameStatusBar;
  },
  set GameStatusBar(value) {
    GameStatusBar = value;
  },
});

export { GameStatusBar };
