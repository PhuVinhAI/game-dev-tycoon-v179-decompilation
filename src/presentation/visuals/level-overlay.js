/**
 * LevelOverlay — các animation trang trí của office theo level:
 * level 2-3: máy lạnh (airCon x2) + bình nước (waterCooler);
 * level 4: bình nước + hardware lab (màn hình tường, TV) + R&D lab (máy in,
 * 2 màn hình) — chỉ khi lab tương ứng đã mở khóa (company.flags).
 * Chia 3 container trái/giữa/phải để VisualsManager gắn vào đúng lớp scene.
 * saveState/loadState khôi phục trạng thái animation khi load game
 * (key save "hwLabTVnimation" thiếu chữ A là typo gốc — không sửa).
 */

import { GameManager } from "../../core/game-manager.js";
import { CanvasManager } from "./canvas-manager.js";
import { BitmapAnimationX } from "./bitmap-animation-factory.js";
import { SpriteSheetX } from "./sprite-sheets/sprite-sheet-x.js";
import { AnimationSpriteSheets } from "./sprite-sheets/animation-sprite-sheets.js";
import { VisualsManager } from "./point-colors.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let LevelOverlay = function (company) {
  this.centerOverlay = new createjs.Container();
  this.leftOverlay = new createjs.Container();
  this.rightOverlay = new createjs.Container();
  this.company = company;
  this.initAnimations();
  company.levelOverlay && this.loadState(company.levelOverlay);
};
(function () {
  const proto = LevelOverlay.prototype;
  // Tạo các BitmapAnimationX theo level hiện tại, đặt tọa độ theo globalScale
  proto.initAnimations = function () {
    let level, scale, self;

    ((level = GameManager.company.currentLevel), (scale = CanvasManager.globalScale));
    if (2 === level || 3 === level)
      ((this.airConAnimation1 = new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.airCon))),
        (this.airConAnimation1.scaleX = scale),
        (this.airConAnimation1.scaleY = scale),
        (this.airConAnimation1.x = VisualsManager.toScreenCoordinates(84, scale)),
        (this.airConAnimation1.y = VisualsManager.toScreenCoordinates(-2, scale)),
        (this.airConAnimation2 = new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.airCon))),
        (this.airConAnimation2.scaleX = scale),
        (this.airConAnimation2.scaleY = scale),
        (this.airConAnimation2.x = VisualsManager.toScreenCoordinates(406, scale)),
        (this.airConAnimation2.y = VisualsManager.toScreenCoordinates(-188, scale)));
    1 < level &&
      ((this.waterCoolerAnimation = new BitmapAnimationX(
        new SpriteSheetX(AnimationSpriteSheets.waterCooler)
      )),
      (this.waterCoolerAnimation.scaleX = scale),
      (this.waterCoolerAnimation.scaleY = scale));
    4 === level &&
      (GameManager.company.flags.hwLabUnlocked &&
        ((this.hwLabScreenWallAnimation = new BitmapAnimationX(
          new SpriteSheetX(AnimationSpriteSheets.hwLabScreenWall)
        )),
        (this.hwLabScreenWallAnimation.scaleX = scale),
        (this.hwLabScreenWallAnimation.scaleY = scale),
        (this.hwLabScreenWallAnimation.x = VisualsManager.toScreenCoordinates(503, scale)),
        (this.hwLabScreenWallAnimation.y = VisualsManager.toScreenCoordinates(182, scale)),
        (this.hwLabTVAnimation = new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.hwTV))),
        (this.hwLabTVAnimation.scaleX = scale),
        (this.hwLabTVAnimation.scaleY = scale),
        (this.hwLabTVAnimation.x = VisualsManager.toScreenCoordinates(2298, scale)),
        (this.hwLabTVAnimation.y = VisualsManager.toScreenCoordinates(788, scale)),
        (this.hwLabTVAnimationCenter = new BitmapAnimationX(
          new SpriteSheetX(AnimationSpriteSheets.hwTV)
        )),
        (this.hwLabTVAnimationCenter.scaleX = scale),
        (this.hwLabTVAnimationCenter.scaleY = scale),
        (this.hwLabTVAnimationCenter.x = VisualsManager.toScreenCoordinates(-262, scale)),
        (this.hwLabTVAnimationCenter.y = VisualsManager.toScreenCoordinates(788, scale))),
      GameManager.company.flags.rndLabUnlocked &&
        ((this.printerAnimation = new BitmapAnimationX(
          new SpriteSheetX(AnimationSpriteSheets.printer)
        )),
        (this.printerAnimation.scaleX = scale),
        (this.printerAnimation.scaleY = scale),
        (this.printerAnimation.x = VisualsManager.toScreenCoordinates(608, scale)),
        (this.printerAnimation.y = VisualsManager.toScreenCoordinates(435, scale)),
        (this.rndPrinterLeftScreen = new BitmapAnimationX(
          new SpriteSheetX(AnimationSpriteSheets.rndPrinterLeftScreen)
        )),
        (this.rndPrinterLeftScreen.scaleX = scale),
        (this.rndPrinterLeftScreen.scaleY = scale),
        (this.rndPrinterLeftScreen.x = VisualsManager.toScreenCoordinates(395, scale)),
        (this.rndPrinterLeftScreen.y = VisualsManager.toScreenCoordinates(311, scale)),
        (this.rndPrinterRightScreen = new BitmapAnimationX(
          new SpriteSheetX(AnimationSpriteSheets.rndPrinterRightScreen)
        )),
        (this.rndPrinterRightScreen.scaleX = scale),
        (this.rndPrinterRightScreen.scaleY = scale),
        (this.rndPrinterRightScreen.x = VisualsManager.toScreenCoordinates(747, scale)),
        (this.rndPrinterRightScreen.y = VisualsManager.toScreenCoordinates(311, scale))));
    ((self = this), (level = GameManager.company.currentLevel));
    // Gắn animation vào container trái/giữa/phải tương ứng
    4 === level &&
      (GameManager.company.flags.hwLabUnlocked &&
        (this.leftOverlay.addChild(this.hwLabScreenWallAnimation),
        this.leftOverlay.addChild(this.hwLabTVAnimation),
        this.centerOverlay.addChild(this.hwLabTVAnimationCenter)),
      GameManager.company.flags.rndLabUnlocked &&
        (this.rightOverlay.addChild(this.rndPrinterLeftScreen),
        this.rightOverlay.addChild(this.rndPrinterRightScreen),
        this.rightOverlay.addChild(this.printerAnimation)));
    if (2 === level || 3 === level)
      (this.centerOverlay.addChild(this.airConAnimation1),
        this.centerOverlay.addChild(this.airConAnimation2),
        (this.airConAnimation1.onAnimationEnded = function (animation, event) {
          self.endedAnimation.call(self, animation, event, "airConAnimation1");
        }),
        (this.airConAnimation2.onAnimationEnded = function (animation, event) {
          self.endedAnimation.call(self, animation, event, "airConAnimation2");
        }));
    1 < level &&
      (4 === level
        ? ((this.waterCoolerAnimation.x = (1541 / VisualsManager.Divisor) * scale),
          (this.waterCoolerAnimation.y = (440 / VisualsManager.Divisor) * scale))
        : ((this.waterCoolerAnimation.x = (1501 / VisualsManager.Divisor) * scale),
          (this.waterCoolerAnimation.y = (211 / VisualsManager.Divisor) * scale)),
      this.centerOverlay.addChild(this.waterCoolerAnimation),
      (this.waterCoolerAnimation.onAnimationEnded = function (animation, event) {
        self.endedAnimation.call(self, animation, event, "waterCoolerAnimation");
      }));
    // Trạng thái ban đầu: đứng yên ở frame "loop", phần lớn ẩn (alpha 0)
    this.airConAnimation1 &&
      (this.airConAnimation1.gotoAndStop("loop"),
      this.airConAnimation2.gotoAndStop("loop"),
      this.airConAnimation1.setAlpha(0),
      this.airConAnimation2.setAlpha(0));
    this.waterCoolerAnimation &&
      (this.waterCoolerAnimation.gotoAndStop("loop"), this.waterCoolerAnimation.setAlpha(1));
    this.hwLabScreenWallAnimation &&
      (this.hwLabScreenWallAnimation.gotoAndStop("loop"),
      this.hwLabScreenWallAnimation.setAlpha(0),
      this.hwLabTVAnimation.gotoAndStop("loop"),
      this.hwLabTVAnimation.setAlpha(0),
      this.hwLabTVAnimationCenter.gotoAndStop("loop"),
      this.hwLabTVAnimationCenter.setAlpha(0));
    this.printerAnimation &&
      (this.printerAnimation.gotoAndStop("loop"),
      this.printerAnimation.setAlpha(0),
      this.rndPrinterLeftScreen.gotoAndStop("loop"),
      this.rndPrinterLeftScreen.setAlpha(0),
      this.rndPrinterRightScreen.gotoAndStop("loop"),
      this.rndPrinterRightScreen.setAlpha(0));
  };
  proto.startAirCon1 = function () {
    this.airConAnimation1 &&
      (this.airConAnimation1.setAlpha(1), this.airConAnimation1.playStoryBoard(["loop"]));
  };
  proto.startHwLabScreenWall = function () {
    this.hwLabScreenWallAnimation.paused &&
      (this.hwLabScreenWallAnimation.setAlpha(1),
      this.hwLabScreenWallAnimation.playStoryBoard(["loop"]));
  };
  proto.stopHwLabScreenWall = function () {
    this.hwLabScreenWallAnimation.paused ||
      (this.hwLabScreenWallAnimation.setAlpha(0), (this.hwLabScreenWallAnimation.paused = true));
  };
  proto.starthwLabTV = function () {
    this.hwLabTVAnimation.paused &&
      (this.hwLabTVAnimation.setAlpha(1),
      this.hwLabTVAnimation.playStoryBoard(["loop"]),
      this.hwLabTVAnimationCenter.setAlpha(1),
      this.hwLabTVAnimationCenter.playStoryBoard(["loop"]));
  };
  proto.stophwLabTV = function () {
    this.hwLabTVAnimation.paused ||
      (this.hwLabTVAnimation.setAlpha(0),
      (this.hwLabTVAnimation.paused = true),
      this.hwLabTVAnimationCenter.setAlpha(0),
      (this.hwLabTVAnimationCenter.paused = true));
  };
  proto.startPrinter = function () {
    this.printerAnimation.paused &&
      (this.printerAnimation.setAlpha(1), this.printerAnimation.playStoryBoard(["loop"]));
  };
  proto.stopPrinter = function () {
    this.printerAnimation.paused ||
      (this.printerAnimation.setAlpha(0), (this.printerAnimation.paused = true));
  };
  proto.startRndPrinterLeftScreen = function () {
    this.rndPrinterLeftScreen.paused &&
      (this.rndPrinterLeftScreen.setAlpha(1), this.rndPrinterLeftScreen.playStoryBoard(["loop"]));
  };
  proto.stopRndPrinterLeftScreen = function () {
    this.rndPrinterLeftScreen.paused ||
      (this.rndPrinterLeftScreen.setAlpha(0), (this.rndPrinterLeftScreen.paused = true));
  };
  proto.startRndPrinterRightScreen = function () {
    this.rndPrinterRightScreen.paused &&
      (this.rndPrinterRightScreen.setAlpha(1), this.rndPrinterRightScreen.playStoryBoard(["loop"]));
  };
  proto.stopRndPrinterRightScreen = function () {
    this.rndPrinterRightScreen.paused ||
      (this.rndPrinterRightScreen.setAlpha(0), (this.rndPrinterRightScreen.paused = true));
  };
  proto.startAirCon2 = function () {
    this.airConAnimation2 &&
      (this.airConAnimation2.setAlpha(1), this.airConAnimation2.playStoryBoard(["loop"]));
  };
  proto.startWaterCooler = function () {
    this.waterCoolerAnimation &&
      true === this.waterCoolerAnimation.paused &&
      this.waterCoolerAnimation.playStoryBoard(["loop"]);
  };
  // Khi animation kết thúc: chỉ waterCooler quay về đứng yên ở frame "loop"
  proto.endedAnimation = function (animation, event, name) {
    "loop" === animation.currentAnimation &&
      "airConAnimation1" !== name &&
      "airConAnimation2" !== name &&
      "waterCoolerAnimation" === name &&
      this.waterCoolerAnimation.gotoAndStop("loop");
  };
  proto.saveState = function () {
    const state = {};
    this.airConAnimation1 && (state.airConAnimation1 = this.airConAnimation1.saveState());
    this.airConAnimation2 && (state.airConAnimation2 = this.airConAnimation2.saveState());
    this.waterCoolerAnimation && (state.waterCoolerAnimation = this.waterCoolerAnimation.saveState());
    this.hwLabScreenWallAnimation &&
      (state.hwLabScreenWallAnimation = this.hwLabScreenWallAnimation.saveState());
    // "hwLabTVnimation" (thiếu A) là key save gốc — không sửa
    this.hwLabTVAnimation && (state.hwLabTVnimation = this.hwLabTVAnimation.saveState());
    this.printerAnimation && (state.printerAnimation = this.printerAnimation.saveState());
    this.rndPrinterLeftScreen && (state.rndPrinterLeftScreen = this.rndPrinterLeftScreen.saveState());
    this.rndPrinterRightScreen &&
      (state.rndPrinterRightScreen = this.rndPrinterRightScreen.saveState());
    return state;
  };
  proto.loadState = function (state) {
    if (state) {
      if (2 === GameManager.company.currentLevel || 3 === GameManager.company.currentLevel)
        (this.airConAnimation1.loadState(state.airConAnimation1),
          this.airConAnimation2.loadState(state.airConAnimation2));
      1 < GameManager.company.currentLevel &&
        this.waterCoolerAnimation.loadState(state.waterCoolerAnimation);
      4 === GameManager.company.currentLevel &&
        GameManager.company.flags.hwLabUnlocked &&
        (this.hwLabScreenWallAnimation.loadState(state.hwLabScreenWallAnimation),
        this.hwLabTVAnimation.loadState(state.hwLabTVnimation),
        this.hwLabTVAnimationCenter.loadState(state.hwLabTVnimation));
      4 === GameManager.company.currentLevel &&
        GameManager.company.flags.rndLabUnlocked &&
        (this.printerAnimation.loadState(state.printerAnimation),
        this.rndPrinterLeftScreen.loadState(state.rndPrinterLeftScreen),
        this.rndPrinterRightScreen.loadState(state.rndPrinterRightScreen));
    }
  };
})();

publishRuntime({
  get LevelOverlay() {
    return LevelOverlay;
  },
  set LevelOverlay(value) {
    LevelOverlay = value;
  },
});

export { LevelOverlay };
