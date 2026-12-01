/**
 * Hai visual của phòng lab (file gồm 2 class + 2 IIFE):
 * 1) ProjectWorkerVisual — nhân viên VÔ DANH trong Hardware lab (zone 0) / R&D lab
 *    (zone 2): animation ngồi làm việc theo slot id (0-12) + zone, thanh efficiency dọc,
 *    chấm điểm bay tại chỗ. getCurrentProject/getAffordanceFactor KHÔNG định nghĩa ở đây —
 *    VisualsManager.refreshLabCrew gắn vào từng worker theo ngân sách lab; efficiency
 *    hồi/tụt dần theo affordance, worker mờ/hiện theo efficiency và bật/tắt máy in & TV
 *    của LevelOverlay. _doWork: trừ maintenancePoints console custom (HW lab) hoặc
 *    remainingPoints dự án lab, cộng research/hype — chạy độc lập với Character thật.
 *    save()/load() đi qua company.hwCrew/rndCrew trong save game (key = format save).
 * 2) IsometricCompanyNameVisual — tên công ty vẽ nghiêng (skewY 30°) lên tường văn phòng
 *    level 2-4. Constructor được công bố qua cầu nối runtime.
 *
 * QUIRK GIỮ NGUYÊN:
 * - RNG điểm bay dùng chung MersenneTwister(0) mức module — seed cố định cho mọi worker.
 * - _spawnPoint dựng mảng tween nhưng không dùng/trả về (khác CharacterOverlay.spawnPoint).
 * - _doWork: gặp console cần bảo trì là return thoát hẳn — điểm dư của tick bị bỏ.
 * - setRndLabPosition chèn case id 11 giữa 5 và 6, không có nhánh mặc định (hw lab có).
 * - Nhiều biến/tham số bị minifier tái sử dụng — đặt tên tmpX + comment từng giai đoạn.
 */
// Khởi tạo worker từ trạng thái đã lưu (company.hwCrew/rndCrew truyền visualData; tạo mới thì undefined).

import { ProgressBarVisual } from "./progress-bar-visual.js";
import {
  BUGS_COLOR,
  DESIGN_POINTS_COLOR,
  RESEARCH_POINTS_COLOR,
  TECHNOLOGY_POINTS_COLOR,
  VisualsManager,
} from "./point-colors.js";
import { CanvasManager } from "./canvas-manager.js";
import { PlatformShim } from "../../core/platform-shim.js";
import { BitmapAnimationX } from "./bitmap-animation-factory.js";
import { SpriteSheetX } from "./sprite-sheets/sprite-sheet-x.js";
import { AnimationSpriteSheets } from "./sprite-sheets/animation-sprite-sheets.js";
import { CompositeBitmapAnimation } from "./composite-bitmap-animation.js";
import { ResourceKeys } from "../../core/resource-keys.js";
import { GameDev } from "../../core/resource-manager.js";
import { GameManager } from "../../core/game-manager.js";
import { Sales } from "../../domain/simulation/sales.js";
import { UI } from "../ui/init.js";
import { Research } from "../../domain/content/research/items.js";
import { Sound } from "../../core/sound.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let ProjectWorkerVisual = function (visualData) {
  this.state = { progressF: 0 };
  this.efficiency = 0;
  createjs.Container.apply(this, arguments);
  this.init();
  this.visualData = visualData;
};
(function () {
  // proto: ban đầu giữ class để gán prototype, sau gán lại = chính prototype (pattern minifier).
  let proto = ProjectWorkerVisual;
  proto.prototype = new createjs.Container();
  proto = proto.prototype;
  // Dựng thanh efficiency dọc; worker khởi đầu trong suốt (alpha 0, hiện dần khi có efficiency).
  proto.init = function () {
    this.alpha = 0;
    this.efficiencyBar = new ProgressBarVisual();
    this.efficiencyBar.alpha = 1 > this.efficiency ? 1 : 0;
    this.efficiencyBar.progress = 0.3;
    this.efficiencyBar.width = 12;
    this.efficiencyBar.height = 70;
    this.efficiencyBar.isHorizontal = false;
    this.efficiencyBar.x -= 30 / VisualsManager.Divisor;
    this.scaleY = this.scaleX = CanvasManager.globalScale;
    this.addChild(this.efficiencyBar);
  };
  // Gói trạng thái để lưu vào company.hwCrew/rndCrew (key = format save — giữ nguyên).
  proto.save = function () {
    const state = {};
    state.id = this.id;
    state.alpha = this.alpha;
    state.progress = this.efficiencyBar.progress;
    state.efficiencyBarAlpha = this.efficiencyBar.alpha;
    state.state = this.state;
    state.efficiency = this.efficiency;
    state.zone = this.zone;
    state.visualData = this.animation.saveState();
    return state;
  };
  // Khôi phục từ visualData (đã truyền vào constructor): vị trí, alpha, efficiency, animation.
  proto.load = function () {
    this.visualData &&
      ((this.zone = this.visualData.zone),
      this.setPosition(this.visualData.id),
      (this.alpha = this.visualData.alpha),
      undefined != this.visualData.efficiencyBarAlpha &&
        (this.efficiencyBar.alpha = this.visualData.efficiencyBarAlpha),
      (this.efficiencyBar.progress = this.visualData.progress),
      (this.state = this.visualData.state),
      (this.efficiency = this.visualData.efficiency),
      this.loadAnimations(),
      this.animation.loadState(this.visualData.visualData));
  };
  // Chọn sprite theo (id, zone). Slot dùng CompositeBitmapAnimation còn chèn thêm ảnh bàn
  // (deskImage) cắt từ ảnh nền nguồn qua getSubImage để che chân nhân vật.
  proto.loadAnimations = function () {
    let rndDeskSize = 200,
      hwDeskWidth = 150,
      hwDeskHeight = 250;
    PlatformShim.ISLOWRES && ((rndDeskSize = 107), (hwDeskWidth = 80), (hwDeskHeight = 133));
    const scale = CanvasManager.globalScale;
    0 === this.id
      ? (this.animation =
          0 === this.zone
            ? new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.hwFrontFemale1), 1)
            : new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.rndFemaleTypingBack1), 1))
      : 1 === this.id
        ? (this.animation =
            0 === this.zone
              ? new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.hwBackMale2), 1)
              : new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.rndMaleTypingBack1), 1))
        : 2 === this.id
          ? (this.animation =
              0 === this.zone
                ? new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.hwBackFemale2), 1)
                : new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.rndOperator1), 1))
          : 3 === this.id
            ? (this.animation =
                0 === this.zone
                  ? new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.hwBackMale1), 1)
                  : new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.rndActor1), 1))
            : 4 === this.id
              ? 0 === this.zone
                ? ((this.animation = new CompositeBitmapAnimation()),
                  this.animation.addAnimation(
                    new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.hwFrontMale2), 1)
                  ),
                  (this.animation.overlay = {
                    deskImage: this.getSubImage(
                      this.x - (552 / VisualsManager.Divisor) * scale,
                      this.y - (746 / VisualsManager.Divisor) * scale,
                      hwDeskWidth,
                      hwDeskHeight,
                      ResourceKeys.hwDesk2
                    ),
                  }))
                : (this.animation = new BitmapAnimationX(
                    new SpriteSheetX(AnimationSpriteSheets.rndFemaleBoardBack1),
                    1
                  ))
              : 5 === this.id
                ? 0 === this.zone
                  ? ((this.animation = new CompositeBitmapAnimation()),
                    this.animation.addAnimation(
                      new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.hwFrontMale3), 1)
                    ),
                    (this.animation.overlay = {
                      deskImage: this.getSubImage(
                        this.x - (998 / VisualsManager.Divisor) * scale,
                        this.y - (486 / VisualsManager.Divisor) * scale,
                        hwDeskWidth,
                        hwDeskHeight,
                        ResourceKeys.hwDesk1
                      ),
                    }))
                  : (this.animation = new BitmapAnimationX(
                      new SpriteSheetX(AnimationSpriteSheets.rndFemaleTableBack1),
                      1
                    ))
                : 6 === this.id
                  ? 0 === this.zone
                    ? (this.animation = new BitmapAnimationX(
                        new SpriteSheetX(AnimationSpriteSheets.hwBackFemale3),
                        1
                      ))
                    : ((this.animation = new CompositeBitmapAnimation()),
                      this.animation.addAnimation(
                        new BitmapAnimationX(
                          new SpriteSheetX(AnimationSpriteSheets.rndMaleFrontTable1_pants),
                          1
                        )
                      ),
                      this.animation.addAnimation(
                        new BitmapAnimationX(
                          new SpriteSheetX(AnimationSpriteSheets.rndMaleFrontTable1_body),
                          1
                        )
                      ),
                      (this.animation.overlay = {
                        deskImage: this.getSubImage(
                          this.x - (735 / VisualsManager.Divisor) * scale,
                          this.y - (600 / VisualsManager.Divisor) * scale,
                          rndDeskSize,
                          rndDeskSize,
                          ResourceKeys.rndDesk1
                        ),
                      }))
                  : 7 === this.id
                    ? (this.animation =
                        0 === this.zone
                          ? new BitmapAnimationX(
                              new SpriteSheetX(AnimationSpriteSheets.hwBackFemale4),
                              1
                            )
                          : new BitmapAnimationX(
                              new SpriteSheetX(AnimationSpriteSheets.rndMaleTableBack1),
                              1
                            ))
                    : 8 === this.id
                      ? 0 === this.zone
                        ? ((this.animation = new CompositeBitmapAnimation()),
                          this.animation.addAnimation(
                            new BitmapAnimationX(
                              new SpriteSheetX(AnimationSpriteSheets.hwFrontFemale2),
                              1
                            )
                          ),
                          (this.animation.overlay = {
                            deskImage: this.getSubImage(
                              this.x - (552 / VisualsManager.Divisor) * scale,
                              this.y - (746 / VisualsManager.Divisor) * scale,
                              hwDeskWidth,
                              hwDeskHeight,
                              ResourceKeys.hwDesk2
                            ),
                          }))
                        : (this.animation = new BitmapAnimationX(
                            new SpriteSheetX(AnimationSpriteSheets.rndMaleTableBack2),
                            1
                          ))
                      : 9 === this.id
                        ? 0 === this.zone
                          ? ((this.animation = new CompositeBitmapAnimation()),
                            this.animation.addAnimation(
                              new BitmapAnimationX(
                                new SpriteSheetX(AnimationSpriteSheets.hwFrontMale4),
                                1
                              )
                            ),
                            (this.animation.overlay = {
                              deskImage: this.getSubImage(
                                this.x - (552 / VisualsManager.Divisor) * scale,
                                this.y - (746 / VisualsManager.Divisor) * scale,
                                hwDeskWidth,
                                hwDeskHeight,
                                ResourceKeys.hwDesk2
                              ),
                            }))
                          : ((this.animation = new CompositeBitmapAnimation()),
                            this.animation.addAnimation(
                              new BitmapAnimationX(
                                new SpriteSheetX(AnimationSpriteSheets.rndFemaleTableFront1_pants),
                                1
                              )
                            ),
                            this.animation.addAnimation(
                              new BitmapAnimationX(
                                new SpriteSheetX(AnimationSpriteSheets.rndFemaleTableFront1_body),
                                1
                              )
                            ),
                            (this.animation.overlay = {
                              deskImage: this.getSubImage(
                                this.x - (1043 / VisualsManager.Divisor) * scale,
                                this.y - (765 / VisualsManager.Divisor) * scale,
                                rndDeskSize,
                                rndDeskSize,
                                ResourceKeys.rndDesk2
                              ),
                            }))
                        : 10 === this.id
                          ? 0 === this.zone
                            ? (this.animation = new BitmapAnimationX(
                                new SpriteSheetX(AnimationSpriteSheets.hwFrontFemale4),
                                1
                              ))
                            : ((this.animation = new CompositeBitmapAnimation()),
                              this.animation.addAnimation(
                                new BitmapAnimationX(
                                  new SpriteSheetX(AnimationSpriteSheets.rndMaleFrontTable2_pants),
                                  1
                                )
                              ),
                              this.animation.addAnimation(
                                new BitmapAnimationX(
                                  new SpriteSheetX(AnimationSpriteSheets.rndMaleFrontTable2_body),
                                  1
                                )
                              ),
                              (this.animation.overlay = {
                                deskImage: this.getSubImage(
                                  this.x - (1043 / VisualsManager.Divisor) * scale,
                                  this.y - (765 / VisualsManager.Divisor) * scale,
                                  rndDeskSize,
                                  rndDeskSize,
                                  ResourceKeys.rndDesk2
                                ),
                              }))
                          : (this.animation =
                              0 === this.zone
                                ? new BitmapAnimationX(
                                    new SpriteSheetX(AnimationSpriteSheets.hwBackFemale1),
                                    1
                                  )
                                : new BitmapAnimationX(
                                    new SpriteSheetX(AnimationSpriteSheets.rndMaleBoardFront1),
                                    1
                                  ));
    this.animation.gotoAndPlay("loop");
    this.animation.setAlpha(1);
    this.addChild(this.animation);
  };
  // Cắt một mảng (width × height) từ ảnh tài nguyên resourceKey tại toạ độ màn hình (x, y)
  // — vẽ ảnh nguồn dịch âm trên canvas tạm rồi xuất PNG data-URL.
  // QUIRK tái sử dụng tham số: x → đối tượng Image trả về.
  proto.getSubImage = function (x, y, width, height, resourceKey) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas
      .getContext("2d")
      .drawImage(
        GameDev.ResourceManager.resources[resourceKey],
        -x / CanvasManager.globalScale,
        -y / CanvasManager.globalScale
      );
    x = new Image();
    x.src = canvas.toDataURL("image/png");
    return x;
  };
  // Gán slot id rồi đặt toạ độ theo zone (0 = HW lab, còn lại = R&D lab).
  proto.setPosition = function (workerId) {
    this.id = workerId;
    0 === this.zone ? this.setHwLabPosition() : this.setRndLabPosition();
  };
  // Toạ độ thiết kế hi-res × scale rồi chia Divisor (lowres). HW lab có nhánh mặc định cho id ngoài 0-10.
  proto.setHwLabPosition = function () {
    const scale = CanvasManager.globalScale;
    0 === this.id
      ? ((this.x = 1860 * scale), (this.y = 920 * scale))
      : 1 === this.id
        ? ((this.x = 1720 * scale), (this.y = 940 * scale))
        : 2 === this.id
          ? ((this.x = 1400 * scale), (this.y = 820 * scale))
          : 3 === this.id
            ? ((this.x = 770 * scale), (this.y = 850 * scale))
            : 4 === this.id
              ? ((this.x = 1300 * scale), (this.y = 980 * scale))
              : 5 === this.id
                ? ((this.x = 1240 * scale), (this.y = 530 * scale))
                : 6 === this.id
                  ? ((this.x = 1100 * scale), (this.y = 640 * scale))
                  : 7 === this.id
                    ? ((this.x = 1100 * scale), (this.y = 1040 * scale))
                    : 8 === this.id
                      ? ((this.x = 800 * scale), (this.y = 670 * scale))
                      : 9 === this.id
                        ? ((this.x = 1100 * scale), (this.y = 850 * scale))
                        : 10 === this.id
                          ? ((this.x = 1788 * scale), (this.y = 850 * scale))
                          : ((this.x = 2100 * scale), (this.y = 1102 * scale));
    this.x /= VisualsManager.Divisor;
    this.y /= VisualsManager.Divisor;
  };
  // QUIRK: case 11 chen giữa 5 và 6; KHÔNG có nhánh mặc định — id lạ giữ nguyên toạ độ cũ.
  proto.setRndLabPosition = function () {
    const scale = CanvasManager.globalScale;
    0 === this.id
      ? ((this.x = 820 * scale), (this.y = 420 * scale))
      : 1 === this.id
        ? ((this.x = 420 * scale), (this.y = 420 * scale))
        : 2 === this.id
          ? ((this.x = 1620 * scale), (this.y = 900 * scale))
          : 3 === this.id
            ? ((this.x = 1830 * scale), (this.y = 770 * scale))
            : 4 === this.id
              ? ((this.x = 1520 * scale), (this.y = 510 * scale))
              : 5 === this.id
                ? ((this.x = 1080 * scale), (this.y = 955 * scale))
                : 11 === this.id
                  ? ((this.x = 1250 * scale), (this.y = 470 * scale))
                  : 6 === this.id
                    ? ((this.x = 960 * scale), (this.y = 560 * scale))
                    : 7 === this.id
                      ? ((this.x = 1370 * scale), (this.y = 790 * scale))
                      : 8 === this.id
                        ? ((this.x = 810 * scale), (this.y = 800 * scale))
                        : 9 === this.id
                          ? ((this.x = 1100 * scale), (this.y = 790 * scale))
                          : 10 === this.id && ((this.x = 1258 * scale), (this.y = 700 * scale));
    this.x /= VisualsManager.Divisor;
    this.y /= VisualsManager.Divisor;
  };
  // Tick theo gameTime: hồi/tụt efficiency theo getAffordanceFactor (ngân sách lab,
  // VisualsManager gắn vào; <1 thì nhân đôi cho tụt nhanh), quy ra delta trên 22 giây.
  // Worker mờ dần/hiện dần theo efficiency; vượt/ngụp ngưỡng alpha 0.9 thì bật/tắt
  // máy in & TV của LevelOverlay theo (zone, id). Thanh efficiency tô màu HSL như
  // CharacterOverlay rồi gọi _doWork với thời gian đã trôi.
  proto.tick = function () {
    this.lastUpdate || (this.lastUpdate = GameManager.gameTime);
    const elapsedMs = GameManager.gameTime - this.lastUpdate;
    if (!(0 >= elapsedMs)) {
      let efficiencyDelta = this.getAffordanceFactor();
      1 > efficiencyDelta && (efficiencyDelta *= 2);
      efficiencyDelta *= elapsedMs / 22e3;
      this.efficiency = (this.efficiency + efficiencyDelta).clamp(0, 1);
      this.animation.speedFactor != this.efficiency && (this.animation.speedFactor = this.efficiency);
      0 < this.efficiency &&
        1 > this.alpha &&
        ((this.alpha += 0.02),
        0.9 < this.alpha &&
          (2 === this.zone
            ? 0 === this.id
              ? VisualsManager.levelOverlay.startRndPrinterRightScreen()
              : 1 === this.id
                ? VisualsManager.levelOverlay.startRndPrinterLeftScreen()
                : 2 === this.id && VisualsManager.levelOverlay.startPrinter()
            : 0 === this.zone &&
              (0 === this.id
                ? VisualsManager.levelOverlay.starthwLabTV()
                : 2 === this.id && VisualsManager.levelOverlay.startHwLabScreenWall())));
      0 === this.efficiency &&
        0 < this.alpha &&
        ((this.alpha -= 0.02),
        0.9 > this.alpha &&
          (2 === this.zone
            ? 0 === this.id
              ? VisualsManager.levelOverlay.stopRndPrinterRightScreen()
              : 1 === this.id
                ? VisualsManager.levelOverlay.stopRndPrinterLeftScreen()
                : 2 === this.id && VisualsManager.levelOverlay.stopPrinter()
            : 0 === this.zone &&
              (0 === this.id
                ? VisualsManager.levelOverlay.stophwLabTV()
                : 2 === this.id && VisualsManager.levelOverlay.stopHwLabScreenWall())));
      1 != this.efficiency
        ? ((this.efficiencyBar.progress = this.efficiency),
          (this.efficiencyBar.color = createjs.Graphics.getHSL(80 * this.efficiency, 100, 50)),
          (this.efficiencyBar.alpha = (this.efficiencyBar.alpha + 0.01).clamp(0, 0.8)))
        : 0 != this.efficiencyBar.alpha &&
          (this.efficiencyBar.alpha = (this.efficiencyBar.alpha - 0.01).clamp(0, 1));
      this._doWork(elapsedMs);
      this.lastUpdate = GameManager.gameTime;
    }
  };
  // "Làm việc" của worker vô danh: tích progressF theo thời gian × efficiency, mỗi điểm
  // nguyên phát nổ → ưu tiên trừ maintenancePoints console custom (HW lab), không thì trừ
  // remainingPoints dự án lab; R&D không có dự án thì cộng thẳng research point.
  // tmpA (tham số): (1) số ms trôi qua từ tick → (2) dự án lab hiện tại (getCurrentProject).
  proto._doWork = function (tmpA) {
    // tmpB: điểm tích luỹ = giây × efficiency → (sau Math.floor) số điểm nguyên phát tick này.
    let tmpB;
    tmpB = (tmpA / 1e3) * 1 * this.efficiency;
    tmpA = this.getCurrentProject();
    // Console custom còn maintenancePoints và CHƯA bán hết lượng dự kiến (unitsSold triệu × đơn giá > doanh thu hiện tại).
    const maintenanceConsoles = GameManager.company.licencedPlatforms.filter((platform) => {
      return (
        true === platform.isCustom &&
        0 < platform.maintenancePoints &&
        1e6 * platform.unitsSold * Sales.consoleUnitPrice > platform.currentSalesCash
      );
    });
    // Không dự án VÀ (không console cần bảo trì HOẶC đang ở R&D) → tích điểm chậm 7 lần.
    tmpA || (0 !== maintenanceConsoles.length && 2 !== this.zone) || (tmpB /= 7);
    this.state.progressF += tmpB;
    tmpB = Math.floor(this.state.progressF);
    0 < tmpB && (this.state.progressF -= tmpB);
    for (let i = 0; i < tmpB; i++) {
      // tmpM: cờ "dự án còn điểm" → (sau khi trừ) số điểm đã hoàn thành của dự án.
      let tmpM = tmpA && 0 < tmpA.remainingPoints;
      if (0 === this.zone && 0 < maintenanceConsoles.length)
        for (let j = maintenanceConsoles.length - 1; 0 <= j; j--)
          if (0 < maintenanceConsoles[j].maintenancePoints) {
            maintenanceConsoles[j].maintenancePoints--;
            maintenanceConsoles[j].repairPoints++;
            // Hết điểm bảo trì + đã bán đủ → gỡ card; chưa thì cập nhật repair/maintenance card.
            0 === maintenanceConsoles[j].maintenancePoints &&
            maintenanceConsoles[j].unitsSold ===
              Math.floor(maintenanceConsoles[j].currentSalesCash / Sales.consoleUnitPrice)
              ? UI.removeMaintenanceCard(maintenanceConsoles[j])
              : (UI.updateRepairPoints(maintenanceConsoles[j]),
                UI.updateMaintenanceCard(maintenanceConsoles[j]));
            this._spawnPoint("t");
            // QUIRK: return thoát hẳn _doWork — các điểm nguyên còn lại của tick bị bỏ.
            return;
          }
      tmpM &&
        (tmpA.remainingPoints--,
        (tmpM = tmpA.startPoints - tmpA.remainingPoints),
        (tmpA.progress = 0 == tmpM ? 0 : tmpM / tmpA.startPoints),
        0 >= tmpA.remainingPoints && GameManager.finishProject(tmpA));
      let pointType;
      // R&D (zone 2): có dự án → "d", không → "r" (cộng thẳng research); HW lab (zone 0) → "t".
      // Dự án AAA Marketing/Custom Hardware bơm hype vào game đang dev; game không còn → kết thúc dự án luôn.
      2 == this.zone
        ? ((pointType = tmpA ? "d" : "r"),
          "r" === pointType &&
            (GameManager.company.researchPoints++,
            VisualsManager.pulsePointsDisplay(pointType),
            VisualsManager.updatePoints()),
          tmpA &&
            tmpA.id === Research.AAAMarketingCampaign.id &&
            (GameManager.company.currentGame
              ? (GameManager.company.currentGame.hypePoints += 100 / tmpA.startPoints)
              : GameManager.finishProject(tmpA)))
        : 0 === this.zone &&
          ((pointType = "t"),
          tmpA &&
            tmpA.id === Research.AAACustomHardware.id &&
            (GameManager.company.currentGame
              ? (GameManager.company.currentGame.hypePoints += 50 / tmpA.startPoints)
              : GameManager.finishProject(tmpA)));
      this._spawnPoint(pointType);
    }
  };
  // RNG dùng chung cho mọi chấm điểm của worker vô danh — QUIRK: seed cố định 0.
  const pointRng = new MersenneTwister(0);
  // Chấm điểm bay tại chỗ (chỉ trang trí — điểm thật đã cộng trong _doWork; không bay về
  // bảng điểm). QUIRK: mảng tween tạo ra nhưng không dùng/trả về.
  proto._spawnPoint = function (pointType) {
    let tmpD, self;

    const pointShape = new createjs.Shape();
    pointShape.alpha = 0;
    pointShape.x = 20 * pointRng.random() * pointRng.randomSign();
    pointShape.y = -20 * pointRng.random();
    pointShape.regX = 5;
    pointShape.regY = 5;
    pointShape.scaleX = 0;
    pointShape.scaleY = 0;
    // tmpD: màu chấm theo loại điểm → (phía dưới) mảng tween không dùng.
    tmpD =
      "t" === pointType || "e" === pointType
        ? TECHNOLOGY_POINTS_COLOR
        : "d" === pointType
          ? DESIGN_POINTS_COLOR
          : "b" === pointType
            ? BUGS_COLOR
            : RESEARCH_POINTS_COLOR;
    this.zone == GameManager.company.flags.currentZone && Sound.playSpawnSound(pointType);
    // QUIRK tái sử dụng tham số: pointType → graphics của chấm.
    pointType = pointShape.graphics;
    pointType.beginFill(tmpD);
    pointType.beginStroke("black");
    pointType.setStrokeStyle(0.5);
    pointType.drawCircle(5, 5, 10);
    pointType.closePath();
    this.addChild(pointShape);
    ((self = this), (tmpD = []));
    tmpD.push(
      createjs.Tween.get(pointShape).to({ y: -80 - 60 * pointRng.random() }, 600, createjs.Ease.backIn)
    );
    tmpD.push(
      createjs.Tween.get(pointShape)
        .to({ alpha: 1 }, 150)
        .wait(300)
        .to({ alpha: 0 }, 150)
        .call(function () {
          self.removeChild(pointShape);
        })
    );
    tmpD.push(createjs.Tween.get(pointShape).to({ scaleX: 1, scaleY: 1 }, 300, createjs.Ease.backOut));
  };
})();
// Tên công ty trên tường văn phòng.
let IsometricCompanyNameVisual = function () {
  createjs.Container.apply(this, arguments);
};
(function () {
  IsometricCompanyNameVisual.prototype = new createjs.Container();
  // Vẽ lại tên công ty: useFlatStyle (tường level 2) → 1 lớp xám (HSL 41) alpha 0.8;
  // ngược lại 5 lớp dịch chéo (x+i, y-i) tối dần chèn xuống dưới → hiệu ứng đùn khối.
  // Do-while giảm cỡ chữ từ 54 (bước 2, sàn 10) tới khi đo vừa 600px thiết kế; các lớp
  // thật luôn vẽ "32pt" rồi bù bằng scale = cỡ-tìm-được / 32. Nghiêng skewY 30°.
  IsometricCompanyNameVisual.prototype.updateVisual = function (useFlatStyle) {
    let companyName, tmpC, tmpF, tmpD, i;

    this.removeAllChildren();
    // tmpC: bề rộng tối đa (600 thiết kế) → tỉ lệ scale (cỡ chữ vừa / 32).
    // tmpF: cỡ chữ đang dò → số lớp vẽ (flat 1 / nổi 5).
    // tmpD: chuỗi font → Text đo thử → màu HSL từng lớp → Text từng lớp.
    ((companyName = GameManager.company.name),
      (tmpC = VisualsManager.toScreenCoordinates(
        600,
        CanvasManager.globalScaleIgnoringLowResBackground
      )),
      (tmpF = 54));
    do
      ((tmpD = "{0}pt {1}".format(tmpF, "Calibri")),
        (tmpD = new createjs.Text(companyName, tmpD, "black")),
        (tmpF = tmpF - 2));
    while (tmpD.getMeasuredWidth() > tmpC && 10 < tmpF);
    // Dùng giá trị chuẩn để Chromium mới không cảnh báo CanvasTextBaseline.
    for (tmpC = tmpF / 32, tmpF = useFlatStyle ? 1 : 5, i = 0; i < tmpF; i++)
      ((tmpD = createjs.Graphics.getHSL(0, 0, 0 == i ? 70 : 60 / i)),
        useFlatStyle && (tmpD = createjs.Graphics.getHSL(0, 0, 41)),
        (tmpD = new createjs.Text(companyName, "32pt {0}".format("Calibri"), tmpD)),
        (tmpD.textAlign = "center"),
        (tmpD.textBaseline = "alphabetic"),
        (tmpD.x += 1 * i),
        (tmpD.y -= 1 * i),
        this.addChildAt(tmpD, 0));
    this.skewY = 30;
    this.scaleX = tmpC * CanvasManager.globalScale;
    this.scaleY = tmpC * CanvasManager.globalScale;
    this.alpha = useFlatStyle ? 0.8 : 1;
  };
})();

publishRuntime({
  get ProjectWorkerVisual() {
    return ProjectWorkerVisual;
  },
  set ProjectWorkerVisual(value) {
    ProjectWorkerVisual = value;
  },
  get IsometricCompanyNameVisual() {
    return IsometricCompanyNameVisual;
  },
  set IsometricCompanyNameVisual(value) {
    IsometricCompanyNameVisual = value;
  },
});

export { ProjectWorkerVisual, IsometricCompanyNameVisual };
