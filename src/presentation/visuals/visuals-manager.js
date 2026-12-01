/**
 * VisualsManager — "đạo diễn sân khấu" canvas của văn phòng: dựng ảnh nền theo
 * level (1-4), vẽ máy tính/bàn phím theo slot nhân viên, quản lý CharacterOverlay,
 * thanh trạng thái game (GameStatusBar) + bóng điểm Research, nút "Finish" khi
 * game sẵn sàng phát hành, nút thuê nhân viên, cuộn giữa 3 zone
 * (0 = Hardware lab / 1 = văn phòng / 2 = R&D lab).
 * Phần cuối module quản lý thẻ dự án và đội nhân viên vô danh của 2 phòng lab.
 *
 * Toạ độ trong code là toạ độ thiết kế hi-res; toScreenCoordinates chia cho
 * Divisor (1.874... khi ISLOWRES) rồi nhân scale để ra toạ độ màn hình thật.
 */

import { RESEARCH_POINTS_COLOR, VisualsManager } from "./point-colors.js";
import { CanvasManager } from "./canvas-manager.js";
import { PlatformShim } from "../../core/platform-shim.js";
import { GameManager } from "../../core/game-manager.js";
import { Sound } from "../../core/sound.js";
import { UI } from "../ui/init.js";
import { Sales } from "../../domain/simulation/sales.js";
import { WorkstationService } from "../../domain/workstation/workstation-service.js";
import { ResourceKeys } from "../../core/resource-keys.js";
import { GameDev } from "../../core/resource-manager.js";
import { CharacterState } from "../../domain/models/character.js";
import { FlippingCounter } from "../ui/widgets/flipping-counter.js";
import { Notification } from "../../domain/models/notification.js";
import { GameFlags } from "../../boot/game-flags.js";
import { Platforms } from "../../domain/content/platforms.js";
import { Media } from "../../domain/simulation/media.js";
import { runtimeGlobals } from "../../runtime/compatibility.js";

{
  let touchHandlersInstalled, installTouchHandlers, companyNameVisual;

  const visuals = VisualsManager,
    canvasMgr = CanvasManager;
  visuals.Divisor = 1;
  visuals.globalOffsetX = 0;
  PlatformShim.ISLOWRES && (visuals.Divisor = 1.874084919472914);
  // Quy đổi toạ độ thiết kế → toạ độ màn hình (scale không truyền thì mặc định 1).
  visuals.toScreenCoordinates = function (value, scale) {
    const factor = isNaN(scale) ? 1 : scale;
    return Math.round((value / visuals.Divisor) * factor);
  };
  // Monkey-patch createjs.Tween.get: gắn gameId hiện hành vào mọi tween mới tạo,
  // để stopOldTweens() có thể dừng tween còn sót của ván chơi trước (sau khi load save khác).
  const originalTweenGet = createjs.Tween.get;
  createjs.Tween.get = function () {
    const tween = originalTweenGet.apply(this, arguments);
    tween && (tween.gameId = GameManager.gameId);
    return tween;
  };
  visuals.stopOldTweens = function () {
    for (
      let staleTweens = createjs.Tween._tweens
          .filter((tween) => {
            return tween.gameId && tween.gameId != GameManager.gameId;
          })
          .slice(),
        i = 0;
      i < staleTweens.length;
      i++
    )
      staleTweens[i].setPaused(true);
  };
  visuals.gameStatusBar = undefined;
  visuals.researchPoints = undefined;
  // Dựng lại toàn bộ sân khấu khi bắt đầu/load một ván chơi: nền, status bar,
  // bóng điểm research, nhân vật, đội lab, sales card của console custom + game đang bán.
  visuals.reset = function () {
    let i;

    Sound.pauseAllLoopingFx();
    this.stopOldTweens();
    if (GameManager.company.hwCrew)
      for (i = 0; i < GameManager.company.hwCrew.length; i++) GameManager.company.hwCrew[i].load();
    if (GameManager.company.rndCrew)
      for (i = 0; i < GameManager.company.rndCrew.length; i++) GameManager.company.rndCrew[i].load();
    visuals.computerImages = [undefined, undefined, undefined, undefined, undefined];
    visuals.loadStage(true);
    visuals.gameStatusBar ||
      ((visuals.gameStatusBar = new runtimeGlobals.GameStatusBar()),
      canvasMgr.foregroundStage.addChild(visuals.gameStatusBar));
    visuals.gameStatusBar.x =
      canvasMgr.foregroundStage.canvas.width / 2 - visuals.gameStatusBar.width / 2;
    visuals.gameStatusBar.y = 15;
    visuals.gameStatusBar.reset();
    visuals.researchPoints ||
      ((visuals.researchPoints = new runtimeGlobals.PointsDisplayVisual(
        RESEARCH_POINTS_COLOR,
        "white",
        "Research".localize()
      )),
      canvasMgr.foregroundStage.addChild(visuals.researchPoints));
    visuals.researchPoints.y = 15;
    visuals.researchPoints.size = 100;
    visuals.researchPoints.x = visuals.gameStatusBar.x + visuals.gameStatusBar.width + 70;
    visuals.resetAllCharacters();
    visuals.refreshLabCrew();
    visuals.updatePoints();
    visuals.gameStatusBar.updateGameName();
    UI.clearSalesCards();
    UI.clearMaintenanceCards();
    // Console custom còn bán (hoặc chưa bán đồng nào) → thêm lại sales card + maintenance card.
    GameManager.company.licencedPlatforms.forEach((platform) => {
      true === platform.isCustom &&
        (0 < platform.nextSalesCash || 0 === platform.currentSalesCash) &&
        (UI.addSalesCard(
          platform.id,
          platform.name,
          platform.currentSalesCash,
          platform.unitsSold,
          platform.currentUnitsSold,
          -1,
          platform.salesCashLog,
          platform.nextSalesCash,
          Sales.consoleUnitPrice
        ),
        0 < platform.currentSalesCash && UI.updateMaintenanceCard(platform));
    });
    // Game đã phát hành còn trong giai đoạn bán → thêm lại sales card.
    GameManager.company.gameLog.forEach((game) => {
      game.currentSalesCash < game.totalSalesCash &&
        UI.addSalesCard(
          game.id,
          game.title,
          game.currentSalesCash,
          game.totalSalesCash,
          game.unitsSold,
          game.currentSalesRank,
          game.salesCashLog,
          game.nextSalesCash,
          game.unitPrice,
          game.nextMaintenance,
          game.maintenanceLog
        );
    });
    CanvasManager.update(true, true);
    visuals.updateReleaseReadyButton();
    UI.reset();
  };
  visuals.resetAllCharacters = function () {
    for (let children = canvasMgr.characterStage.children.slice(), i = 0; i < children.length; i++)
      canvasMgr.characterStage.children.remove(children[i]);
    visuals.characterOverlays = [];
    visuals.reloadAllCharacters();
    visuals.refreshTrainingOverlays();
    visuals.refreshHiringButtons();
  };
  // Gỡ overlay + máy tính của một nhân viên vừa nghỉ việc.
  visuals.removeStaff = function (character) {
    const overlay = visuals.characterOverlays.first(function (item) {
      return item.character === character;
    });
    visuals.characterOverlays.remove(overlay);
    canvasMgr.characterStage.removeChild(overlay);
    WorkstationService.hasWorkstation(GameManager.company, character.slot) ||
      visuals.removeComputer(character);
    visuals.refreshTrainingOverlays();
    visuals.refreshHiringButtons();
    UI._resetBoostUI();
  };
  visuals.backgroundImage = undefined;
  visuals.computerImages = [undefined, undefined, undefined, undefined, undefined];
  // Chuyển văn phòng lên level mới: pause, xả tài nguyên level cũ, fade màn hình,
  // nạp tài nguyên level mới (tối thiểu 2 giây cho hiệu ứng), rồi dựng lại sân khấu.
  visuals.nextLevel = function () {
    const level = GameManager.company.currentLevel;
    GameManager.pause(true);
    const obsoleteResources = ResourceKeys.getLevelResources.apply(
      ResourceKeys,
      [1, 2, 3, 4].except([level])
    );
    GameDev.ResourceManager.removeResources(obsoleteResources);
    UI.fadeInTransitionOverlay();
    const startTime = Date.now(),
      applyNewLevel = function () {
        let i;

        visuals.loadStage(true);
        for (i = 0; i < visuals.characterOverlays.length; i++) {
          let overlay = visuals.characterOverlays[i];
          overlay.character.visualData = overlay.saveState();
          overlay.parent.removeChild(overlay);
        }
        visuals.characterOverlays = [];
        visuals.reloadAllCharacters();
        visuals.refreshTrainingOverlays();
        visuals.refreshHiringButtons();
        if (0 < GameManager.currentResearches.length)
          for (i = 0; i < GameManager.company.staff.length; i++)
            GameManager.company.staff[i].state === CharacterState.Researching &&
              VisualsManager.getCharacterOverlay(GameManager.company.staff[i]).startResearching();
        UI._resetBoostUI();
        CanvasManager.update();
        UI.fadeOutTransitionOverlay();
        GameManager.resume(true);
      };
    FlippingCounter.init();
    GameDev.ResourceManager.ensureResources(ResourceKeys.getLevelResources(level), function () {
      const elapsed = Date.now() - startTime;
      2e3 > elapsed
        ? setTimeout(function () {
            applyNewLevel();
          }, 2e3 - elapsed)
        : applyNewLevel();
    });
  };
  // Vẽ ảnh máy tính vào nền theo slot (chỉ level 2-4; slot > 0).
  visuals.addComputer = function (staffMember) {
    let image, zIndex, tmpF, x, y, scale, width, height, tmpV, offsetX;

    const slot = "number" === typeof staffMember ? staffMember : staffMember.slot;
    if (0 < slot) {
      staffMember = slot;
      ((image = undefined),
        (zIndex = 1),
        (tmpF = GameManager.company.currentLevel), // tmpF pha 1: level hiện tại (2/3/4)
        (x = 0),
        (y = 0),
        (scale = CanvasManager.globalScale));
      // Chọn ảnh máy + toạ độ thiết kế theo (level, slot); slot 1 nằm lớp trên (zIndex 4).
      2 === tmpF
        ? 1 === staffMember
          ? ((image = GameDev.ResourceManager.resources[ResourceKeys.Level2C1]),
            (x = 1005),
            (y = 707),
            (zIndex = 4))
          : 2 === staffMember
            ? ((image = GameDev.ResourceManager.resources[ResourceKeys.Level2C2]), (x = 880), (y = 698))
            : 3 === staffMember
              ? ((image = GameDev.ResourceManager.resources[ResourceKeys.Level2C3]),
                (x = 1164),
                (y = 576))
              : 4 === staffMember &&
                ((image = GameDev.ResourceManager.resources[ResourceKeys.Level2C4]),
                (x = 1114),
                (y = 511))
        : 3 === tmpF
          ? 1 === staffMember
            ? ((image = GameDev.ResourceManager.resources[ResourceKeys.Level3C1]),
              (x = 1005),
              (y = 723),
              (zIndex = 4))
            : 2 === staffMember
              ? ((image = GameDev.ResourceManager.resources[ResourceKeys.Level3C2]),
                (x = 878),
                (y = 703))
              : 3 === staffMember
                ? ((image = GameDev.ResourceManager.resources[ResourceKeys.Level3C3]),
                  (x = 1159),
                  (y = 593))
                : 4 === staffMember &&
                  ((image = GameDev.ResourceManager.resources[ResourceKeys.Level3C4]),
                  (x = 1109),
                  (y = 511))
          : 4 === tmpF &&
            (1 === staffMember
              ? ((image = GameDev.ResourceManager.resources[ResourceKeys.Level4C1]),
                (x = 463),
                (y = 978),
                (zIndex = 4))
              : 2 === staffMember
                ? ((image = GameDev.ResourceManager.resources[ResourceKeys.Level4C2]),
                  (x = 428),
                  (y = 756))
                : 3 === staffMember
                  ? ((image = GameDev.ResourceManager.resources[ResourceKeys.Level4C1]),
                    (x = 745),
                    (y = 812))
                  : 4 === staffMember
                    ? ((image = GameDev.ResourceManager.resources[ResourceKeys.Level4C2]),
                      (x = 711),
                      (y = 591))
                    : 5 === staffMember
                      ? ((image = GameDev.ResourceManager.resources[ResourceKeys.Level4C1]),
                        (x = 1014),
                        (y = 649))
                      : 6 === staffMember &&
                        ((image = GameDev.ResourceManager.resources[ResourceKeys.Level4C2]),
                        (x = 981),
                        (y = 426)));
      x = visuals.toScreenCoordinates(x, scale);
      y = visuals.toScreenCoordinates(y, scale);
      if (image) {
        ((tmpF = CanvasManager.backgroundStage), // tmpF pha 2 (redeclare var cùng tên): stage nền
          (width = tmpF.canvas.width),
          (height = tmpF.canvas.height),
          (tmpV = 1366 / 768), // tmpV pha 1: tỉ lệ khung hình chuẩn 16:9
          (offsetX = 0));
        // Màn hình lệch tỉ lệ chuẩn → quy đổi bề rộng và căn giữa bằng offsetX âm.
        0.1 < Math.abs(width / height - tmpV) &&
          ((tmpV *= height), (offsetX = -(tmpV - width) / 2), (width = tmpV)); // tmpV pha 2: bề rộng quy đổi
        visuals.currentXOffset = offsetX;
        tmpV = document.createElement("canvas"); // tmpV pha 3: canvas tạm để vẽ ảnh máy
        tmpV.width = width;
        tmpV.height = height;
        tmpV
          .getContext("2d")
          .drawImage(
            image,
            0,
            0,
            image.width,
            image.height,
            offsetX + x,
            y,
            Math.floor(image.width * scale),
            Math.floor(image.height * scale)
          );
        image = new createjs.Bitmap(tmpV); // QUIRK gốc: image tái sử dụng — giờ là Bitmap thành phẩm
        image.width = width;
        image.height = height;
        visuals.computerImages[staffMember] = image;
        tmpF.children.length >= zIndex - 1 ? tmpF.addChildAt(image, zIndex) : tmpF.addChild(image);
        CanvasManager.invalidateBackground();
      }
    }
  };
  visuals.removeComputer = function (staffMember) {
    const stage = CanvasManager.backgroundStage;
    staffMember = "number" === typeof staffMember ? staffMember : staffMember.slot;
    visuals.computerImages[staffMember] &&
      (stage.removeChild(visuals.computerImages[staffMember]),
      (visuals.computerImages[staffMember] = undefined),
      CanvasManager.invalidateBackground());
  };
  // Tạo bảng tên phòng lab ("Hardware lab"/"R&D lab") tự co cỡ chữ cho vừa khung.
  // QUIRK gốc: cả 5 tham số đều bị tái sử dụng làm biến tạm (chú thích từng pha bên dưới).
  visuals.getLabSign = function (text, tmpB, tmpC, tmpD, tmpF) {
    let tmpM;

    // Pha 1: tmpB = bề rộng tối đa, tmpC = chiều cao tối đa, tmpD = toạ độ x, tmpF = toạ độ y.
    const sign = new createjs.Container();
    sign.x = tmpD;
    sign.y = tmpF;
    tmpD = UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans"; // tmpD pha 2: tên font
    tmpF = 32; // tmpF pha 2: cỡ font đang thử
    // Giảm dần cỡ font tới khi chữ lọt khung (đo bằng Text tạm màu đen).
    do {
      ((tmpM = "bold {0}pt {1}".format(tmpF, tmpD)), // tmpM pha 1: chuỗi mô tả font
        (tmpM = new createjs.Text(text, tmpM, "black"))); // tmpM pha 2: Text đo thử
      tmpF -= 1;
    } while ((tmpM.getMeasuredWidth() > tmpB || tmpM.getMeasuredLineHeight() > tmpC) && 1 < tmpF);
    tmpB = tmpF / 32; // tmpB pha 2: hệ số scale so với cỡ chuẩn 32pt
    tmpC = createjs.Graphics.getHSL(0, 0, 24); // tmpC pha 2: màu chữ xám đậm
    tmpM = new createjs.Text(text, "bold 32pt {0}".format(tmpD), tmpC); // tmpM pha 3: Text chính thức (32pt, thu nhỏ bằng scaleX/Y)
    tmpM.textAlign = "center";
    tmpM.textBaseline = "middle";
    sign.scaleX = tmpB;
    sign.scaleY = tmpB;
    sign.addChild(tmpM);
    return sign;
  };
  // Dựng ảnh nền văn phòng theo level + 2 màn phụ (lab trái/phải ở level 4).
  // Chỉ vẽ lại khi kích thước/offset đổi hoặc forceReload.
  visuals.loadStage = function (forceReload) {
    let company,
      bgStage,
      overlayStage,
      scale,
      width,
      height,
      tmpT,
      offsetX,
      levelImage,
      drawX,
      drawY,
      hwSign;

    ((company = GameManager.company),
      (bgStage = CanvasManager.backgroundStage),
      (overlayStage = CanvasManager.backgroundOverlayStage),
      (scale = CanvasManager.globalScale),
      (width = bgStage.canvas.width),
      (height = bgStage.canvas.height),
      (tmpT = 1366 / 768), // tmpT pha 1: tỉ lệ khung hình chuẩn
      (offsetX = 0));
    0.1 < Math.abs(width / height - tmpT) &&
      ((tmpT *= height), (offsetX = -(tmpT - width) / 2), (width = tmpT)); // tmpT pha 2: bề rộng quy đổi
    let level = company.currentLevel,
      tmpA; // tmpA pha 1: ảnh khoá Hardware lab (level 4 chưa mở)
    visuals.toScreenCoordinates(2921); // QUIRK gốc: gọi vứt kết quả (dead code minifier để lại)
    let leftLockY = visuals.toScreenCoordinates(39),
      rightLockImage; // ảnh khoá R&D lab (level 4 chưa mở)
    visuals.toScreenCoordinates(4156); // QUIRK gốc: gọi vứt kết quả
    ((tmpT = visuals.toScreenCoordinates(47)), // tmpT pha 3 (redeclare): toạ độ y vẽ khoá R&D
      (levelImage = GameDev.ResourceManager.resources[ResourceKeys.Level1]),
      (drawX = visuals.toScreenCoordinates(563)),
      (drawY = visuals.toScreenCoordinates(217)));
    2 === level
      ? ((levelImage = GameDev.ResourceManager.resources[ResourceKeys.Level2]),
        (drawX = visuals.toScreenCoordinates(83)),
        (drawY = visuals.toScreenCoordinates(54)))
      : 3 === level
        ? ((levelImage = GameDev.ResourceManager.resources[ResourceKeys.Level3]),
          (drawX = visuals.toScreenCoordinates(83)),
          (drawY = visuals.toScreenCoordinates(54)))
        : 4 === level &&
          ((levelImage = GameDev.ResourceManager.resources[ResourceKeys.Level4]),
          (drawX = visuals.toScreenCoordinates(367)),
          (drawY = visuals.toScreenCoordinates(39)),
          GameManager.company.flags.rndLabUnlocked ||
            (rightLockImage = GameDev.ResourceManager.resources[ResourceKeys.Level4LockedRight]),
          GameManager.company.flags.hwLabUnlocked ||
            (tmpA = GameDev.ResourceManager.resources[ResourceKeys.Level4LockedLeft]),
          visuals.toScreenCoordinates(2560)); // QUIRK gốc: vế cuối vứt kết quả
    if (
      !visuals.backgroundImage ||
      visuals.backgroundImage.width != width ||
      visuals.backgroundImage.height != height ||
      visuals.currentXOffset != offsetX ||
      forceReload
    ) {
      bgStage.removeAllChildren();
      overlayStage.removeAllChildren();
      companyNameVisual = undefined; // buộc tạo lại biển tên công ty (vừa removeAllChildren)
      visuals.currentXOffset = offsetX;
      // QUIRK gốc: từ đây tham số forceReload bị tái sử dụng làm <canvas> vẽ nền chính.
      forceReload = document.createElement("canvas");
      forceReload.width = width;
      forceReload.height = height;
      const ctx = forceReload.getContext("2d");
      // Level 4: chỉ vẽ phần văn phòng giữa (cắt từ x=2193, rộng 2560); level khác vẽ trọn ảnh.
      4 === level
        ? ctx.drawImage(
            levelImage,
            visuals.toScreenCoordinates(2193),
            0,
            visuals.toScreenCoordinates(2560),
            visuals.toScreenCoordinates(1384),
            0,
            Math.floor(drawY * scale),
            Math.floor(visuals.toScreenCoordinates(2560) * scale),
            Math.floor(visuals.toScreenCoordinates(1384) * scale)
          )
        : ctx.drawImage(
            levelImage,
            0,
            0,
            levelImage.width,
            levelImage.height,
            Math.floor(drawX * scale),
            Math.floor(drawY * scale),
            Math.floor(levelImage.width * scale),
            Math.floor(levelImage.height * scale)
          );
      // Đè ảnh "khoá" lên mép trái (HW lab) / mép phải (R&D lab) nếu chưa mở khoá.
      tmpA &&
        (ctx.clearRect(offsetX, leftLockY * scale, (tmpA.width - 5) * scale, tmpA.height * scale),
        ctx.drawImage(
          tmpA,
          0,
          0,
          tmpA.width,
          tmpA.height,
          offsetX,
          leftLockY * scale,
          (tmpA.width - 4) * scale,
          tmpA.height * scale
        ));
      rightLockImage &&
        (ctx.clearRect(
          Math.floor((visuals.toScreenCoordinates(2590) - rightLockImage.width) * scale),
          Math.floor((tmpT - 1) * scale),
          Math.floor(rightLockImage.width * scale),
          Math.floor(rightLockImage.height * scale)
        ),
        ctx.drawImage(
          rightLockImage,
          0,
          0,
          rightLockImage.width,
          rightLockImage.height,
          Math.floor((visuals.toScreenCoordinates(2588) - rightLockImage.width) * scale),
          Math.floor(tmpT * scale),
          Math.floor(rightLockImage.width * scale),
          Math.floor(rightLockImage.height * scale)
        ));
      // QUIRK gốc: offsetX tái sử dụng làm Bitmap nền chính.
      offsetX = new createjs.Bitmap(forceReload);
      offsetX.width = width;
      offsetX.height = height;
      visuals.backgroundImage = offsetX;
      bgStage.addChildAt(offsetX, 0);
      visuals.updateComputers();
      CanvasManager.leftScreen.backgroundStage.removeAllChildren();
      CanvasManager.leftScreen.backgroundOverlayStage.removeAllChildren();
      CanvasManager.leftScreen.invalidateBackground();
      CanvasManager.rightScreen.backgroundStage.removeAllChildren();
      CanvasManager.rightScreen.backgroundOverlayStage.removeAllChildren();
      CanvasManager.rightScreen.invalidateBackground();
      visuals.levelOverlay = new runtimeGlobals.LevelOverlay(company);
      if (4 === level) {
        // QUIRK gốc: company tái sử dụng làm <canvas> màn TRÁI (Hardware lab).
        company = document.createElement("canvas");
        company.width = width;
        company.height = height;
        // QUIRK gốc: bgStage redeclare làm context 2d của canvas màn trái.
        bgStage = company.getContext("2d");
        // Chưa có ảnh khoá trái → vẽ phần HW lab của ảnh level + biển "Hardware lab".
        tmpA ||
          (bgStage.drawImage(
            levelImage,
            0,
            0,
            2560 / visuals.Divisor - drawX,
            1384 / visuals.Divisor,
            drawX * scale,
            drawY * scale,
            (2560 / visuals.Divisor - drawX) * scale,
            (1384 / visuals.Divisor) * scale
          ),
          (hwSign = visuals.getLabSign(
            "Hardware lab".localize(),
            visuals.toScreenCoordinates(264, scale),
            visuals.toScreenCoordinates(54, scale),
            visuals.toScreenCoordinates(1878, scale),
            visuals.toScreenCoordinates(145, scale)
          )));
        tmpA = new createjs.Bitmap(company); // tmpA pha 2: Bitmap màn trái
        tmpA.width = width;
        tmpA.heigth = height; // QUIRK gốc: typo "heigth" (vô tác dụng) — GIỮ
        CanvasManager.leftScreen.backgroundStage.addChildAt(tmpA, 0);
        CanvasManager.leftScreen.backgroundOverlayStage.addChild(visuals.levelOverlay.leftOverlay);
        hwSign && CanvasManager.leftScreen.backgroundOverlayStage.addChild(hwSign);
        // QUIRK gốc: hwSign tái sử dụng làm <canvas> màn PHẢI (R&D lab).
        hwSign = document.createElement("canvas");
        hwSign.width = width;
        hwSign.height = height;
        tmpA = hwSign.getContext("2d"); // tmpA pha 3: context 2d của canvas màn phải
        let rndSign;
        // Có ảnh khoá phải → chỉ vẽ dải khoá; chưa khoá → vẽ phần R&D lab + biển "R&D lab".
        rightLockImage
          ? tmpA.drawImage(
              rightLockImage,
              visuals.toScreenCoordinates(596),
              0,
              visuals.toScreenCoordinates(29),
              rightLockImage.height,
              0,
              tmpT * scale,
              visuals.toScreenCoordinates(29, scale),
              rightLockImage.height * scale
            )
          : (tmpA.drawImage(
              levelImage,
              visuals.toScreenCoordinates(2560, 2) - drawX,
              0,
              levelImage.width - (visuals.toScreenCoordinates(2560, 2) - drawX),
              levelImage.height,
              0,
              drawY * scale,
              (levelImage.width - ((2560 / visuals.Divisor) * 2 - drawX)) * scale,
              levelImage.height * scale
            ),
            (rndSign = visuals.getLabSign(
              "R&D lab".localize(),
              visuals.toScreenCoordinates(264, scale),
              visuals.toScreenCoordinates(54, scale),
              visuals.toScreenCoordinates(690, scale),
              visuals.toScreenCoordinates(138, scale)
            )));
        // QUIRK gốc: scale tái sử dụng làm Bitmap màn phải (hết dùng làm hệ số từ đây).
        scale = new createjs.Bitmap(hwSign);
        scale.width = width;
        scale.heigth = height; // QUIRK gốc: typo "heigth" lần 2 — GIỮ
        CanvasManager.rightScreen.backgroundStage.addChildAt(scale, 0);
        CanvasManager.rightScreen.backgroundOverlayStage.addChild(visuals.levelOverlay.rightOverlay);
        rndSign && CanvasManager.rightScreen.backgroundOverlayStage.addChild(rndSign);
      }
      overlayStage.addChild(visuals.levelOverlay.centerOverlay);
    }
    visuals.updateCompanyNameInOffice();
    CanvasManager.invalidateBackground();
    visuals.scrollToZone(GameManager.company.flags.currentZone);
    installTouchHandlers();
  };
  visuals.installAirCon = function () {
    visuals.levelOverlay.startAirCon1();
    visuals.levelOverlay.startAirCon2();
  };
  // Cài handler vuốt/chạm (một lần duy nhất): vuốt trái/phải đổi zone, kéo để cuộn canvas.
  ((touchHandlersInstalled = false),
    (installTouchHandlers = function () {
      touchHandlersInstalled ||
        ((touchHandlersInstalled = true),
        $("#gameContainerWrapper").wipetouch({
          tapToClick: false,
          wipeLeft: function (event) {
            VisualsManager.scrollToNextZone(1);
          },
          wipeRight: function (event) {
            VisualsManager.scrollToNextZone(-1);
          },
          wipeMove: function (touch) {
            if (
              (!document.activeElement || !$(document.activeElement).hasClass("ui-slider-handle")) &&
              touch.dX
            ) {
              visuals.lastMove = Date.now();
              let tmpC = $("#canvasScrollContainer").width(), // tmpC pha 1: bề rộng vùng cuộn
                canvasWidth = CanvasManager.backgroundStage.canvas.width,
                company = GameManager.company;
              let diff;
              // tmpC pha 2: vị trí left mới của container sau khi cộng delta kéo.
              if ((company && 4 == company.currentLevel) || tmpC < canvasWidth)
                ((diff = tmpC - canvasWidth),
                  (tmpC = $("#innerCanvasContainer").offset().left - visuals.globalOffsetX),
                  (tmpC += touch.dX),
                  (CanvasManager.zone0Activ = tmpC > -canvasWidth),
                  (CanvasManager.zone1Activ = tmpC > -2 * canvasWidth && tmpC <= diff),
                  (CanvasManager.zone2Activ = tmpC > -3 * canvasWidth && tmpC <= diff - canvasWidth),
                  $("#innerCanvasContainer").css("left", tmpC + "px"));
            }
          },
        }),
        $("a").live("touchend", function (event) {
          const href = $(this).attr("href");
          href && "#" != href.charAt(0) && event.preventDefault();
        })); // QUIRK gốc: jQuery .live() (API cổ) — GIỮ
    }));
  // Vuốt sang zone kế (direction = ±1); level < 4 luôn kẹt ở zone 1 (văn phòng),
  // lab chưa mở khoá thì clamp bỏ zone tương ứng.
  visuals.scrollToNextZone = function (direction) {
    if (GameManager.company) {
      let zone = GameManager.company.flags.currentZone;
      undefined === zone && (zone = 1);
      zone = (zone + direction).clamp(0, 2);
      4 != GameManager.company.currentLevel
        ? (zone = 1)
        : (GameManager.company.flags.hwLabUnlocked || (zone = zone.clamp(1, 2)),
          GameManager.company.flags.rndLabUnlocked || (zone = zone.clamp(0, 1)));
      visuals.scrollToZone(zone, true);
    }
  };
  // Cuộn canvas tới zone (0=HW lab, 1=văn phòng, 2=R&D lab); animated → transition 600 đơn vị.
  visuals.scrollToZone = function (zone, animated) {
    let tmpD, tmpF, containerWidth;

    tmpD = CanvasManager.backgroundStage.canvas.width; // tmpD pha 1: bề rộng canvas
    undefined === zone && (zone = 1);
    ((tmpF =
      0 == zone
        ? visuals.toScreenCoordinates(270)
        : 1 == zone
          ? visuals.toScreenCoordinates(2560)
          : visuals.toScreenCoordinates(4760)), // tmpF pha 1: toạ độ x gốc của zone
      (tmpF = tmpF * CanvasManager.globalScale),
      (containerWidth = $("#canvasScrollContainer").width()),
      (tmpD = Math.abs(containerWidth - tmpD) / 2), // tmpD pha 2: nửa chênh lệch để căn giữa
      (tmpD = tmpF + tmpD * zone)); // tmpD pha 3: khoảng cách left đích (dương)
    // QUIRK gốc: guard so sánh offset().left != tmpD nhưng left thực được đặt là -tmpD
    // → điều kiện gần như luôn đúng, transition chạy lại mỗi lần gọi.
    // tmpF pha 2: thời lượng animation (ms).
    $("#innerCanvasContainer").offset().left != tmpD &&
      ((tmpF = animated ? visuals.toScreenCoordinates(600) : 0),
      (visuals.isAnimatingScroll = true),
      $("#innerCanvasContainer").transition({ left: -tmpD }, tmpF),
      setTimeout(function () {
        visuals.isAnimatingScroll = false;
      }, tmpF));
    visuals._zoneChanged(zone, animated);
    GameManager.company.flags.currentZone = zone;
  };
  visuals.updateComputers = function () {
    const slots = [],
      workstations = GameManager.company.workstations || {};
    for (let key in workstations)
      if (workstations.hasOwnProperty(key)) {
        let slot = parseInt(key, 10);
        0 < slot && -1 === slots.indexOf(slot) && slots.push(slot);
      }
    GameManager.company.staff.forEach((staffMember) => {
      0 < staffMember.slot && -1 === slots.indexOf(staffMember.slot) && slots.push(staffMember.slot);
    });
    slots
      .sort((slotA, slotB) => {
        return slotA - slotB;
      })
      .forEach((slot) => {
        visuals.addComputer(slot);
      });
  }; // biển tên công ty isometric trong văn phòng (lazy, bị reset trong loadStage)
  visuals.updateCompanyNameInOffice = function () {
    const level = GameManager.company.currentLevel;
    1 != level &&
      (companyNameVisual ||
        ((companyNameVisual = new runtimeGlobals.IsometricCompanyNameVisual()),
        CanvasManager.backgroundStage.addChild(companyNameVisual)),
      companyNameVisual.updateVisual(2 == level),
      2 === level || 3 == level
        ? ((companyNameVisual.x = visuals.toScreenCoordinates(690, CanvasManager.globalScale)),
          (companyNameVisual.y = visuals.toScreenCoordinates(1100, CanvasManager.globalScale)))
        : 4 == level &&
          ((companyNameVisual.x = visuals.toScreenCoordinates(1410, CanvasManager.globalScale)),
          (companyNameVisual.y = visuals.toScreenCoordinates(300, CanvasManager.globalScale)),
          (companyNameVisual.scaleX *= 0.8),
          (companyNameVisual.scaleY *= 0.8)),
      (companyNameVisual.x += visuals.currentXOffset));
  };
  visuals.startCreateEngine = function () {
    visuals.gameStatusBar.startEngine();
    visuals.updatePoints();
  };
  visuals.startContract = function () {
    visuals.gameStatusBar.startContract();
    visuals.updatePoints();
  };
  visuals.updateEngineStatus = function () {
    const engineDev = GameManager.currentEngineDev;
    visuals.gameStatusBar.updateProgress(engineDev.progress, true, 100);
    visuals.gameStatusBar.updateStatusMessage(engineDev.currentPart.name);
  };
  visuals.finishEngine = function () {
    visuals.gameStatusBar.finishEngine();
    GameManager.spawnedPoints = 0;
  };
  visuals.updatePoints = function () {
    visuals.gameStatusBar.updatePoints();
    visuals.researchPoints.updatePoints(GameManager.company.researchPoints);
  };
  // Hiệu ứng lóe bóng điểm; type: "t"/"d"/"e"/"b"/"br" → GameStatusBar, "r" → bóng Research.
  visuals.pulsePointsDisplay = function (type, onComplete) {
    "r" === type
      ? visuals.researchPoints.pulse(onComplete)
      : visuals.gameStatusBar.pulsePointsDisplay(type, onComplete);
  };
  visuals.getGlobalLocationOfPointsDisplay = function (type) {
    return "r" === type
      ? {
          x: visuals.researchPoints.x + visuals.researchPoints.size / 2,
          y: visuals.researchPoints.y + visuals.researchPoints.size / 2,
        }
      : visuals.gameStatusBar.getGlobalLocationOfPointsDisplay(type);
  };
  visuals.reloadAllCharacters = function () {
    if (GameManager.company && GameManager.company.staff)
      for (let staff = GameManager.company.staff, i = 0; i < staff.length; i++) {
        let staffMember = staff[i];
        visuals.getCharacterOverlay(staffMember);
        staffMember.refreshPoints();
      }
  };
  visuals.characterOverlays = [];
  // Lấy overlay của nhân vật; chưa có thì tạo mới (trừ khi dontCreate truthy).
  visuals.getCharacterOverlay = function (character, dontCreate) {
    const overlay = visuals.characterOverlays.first(function (item) {
      return item.character === character;
    });
    return overlay || dontCreate ? overlay : visuals.createCharacterOverlay(character);
  };
  // Toạ độ màn hình của nhân vật theo (level, slot); level 1 chỉ có người chơi (bỏ qua slot).
  visuals.getCurrentPosition = function (level, slot) {
    const pos = {};
    1 === level &&
      ((pos.x = 998 * CanvasManager.globalScale), (pos.y = 599 * CanvasManager.globalScale));
    2 === level || 3 === level
      ? 0 === slot
        ? ((pos.x = 1515 * CanvasManager.globalScale), (pos.y = 995 * CanvasManager.globalScale))
        : 1 === slot
          ? ((pos.x = 1055 * CanvasManager.globalScale), (pos.y = 790 * CanvasManager.globalScale))
          : 2 === slot
            ? ((pos.x = 803 * CanvasManager.globalScale), (pos.y = 589 * CanvasManager.globalScale))
            : 3 === slot
              ? ((pos.x = 1283 * CanvasManager.globalScale), (pos.y = 658 * CanvasManager.globalScale))
              : 4 === slot &&
                ((pos.x = 1036 * CanvasManager.globalScale), (pos.y = 451 * CanvasManager.globalScale))
      : 4 === level &&
        (0 === slot
          ? ((pos.x = 1565 * CanvasManager.globalScale), (pos.y = 915 * CanvasManager.globalScale))
          : 1 === slot
            ? ((pos.x = 516 * CanvasManager.globalScale), (pos.y = 1023 * CanvasManager.globalScale))
            : 2 === slot
              ? ((pos.x = 436 * CanvasManager.globalScale), (pos.y = 711 * CanvasManager.globalScale))
              : 3 === slot
                ? ((pos.x = 798 * CanvasManager.globalScale), (pos.y = 857 * CanvasManager.globalScale))
                : 4 === slot
                  ? ((pos.x = 719 * CanvasManager.globalScale),
                    (pos.y = 547 * CanvasManager.globalScale))
                  : 5 === slot
                    ? ((pos.x = 1067 * CanvasManager.globalScale),
                      (pos.y = 694 * CanvasManager.globalScale))
                    : 6 === slot &&
                      ((pos.x = 989 * CanvasManager.globalScale),
                      (pos.y = 382 * CanvasManager.globalScale)));
    pos.x = visuals.toScreenCoordinates(pos.x);
    pos.y = visuals.toScreenCoordinates(pos.y);
    pos.x += visuals.currentXOffset;
    return pos;
  };
  visuals.positionCharacterOverlay = function (overlay, level, slot) {
    const pos = visuals.getCurrentPosition(level, slot);
    overlay.x = pos.x;
    overlay.y = pos.y;
    visuals.updateImages(overlay, level, slot);
  };
  // Cắt sẵn ảnh bàn/bàn phím/máy tính quanh vị trí nhân vật (chỉ slot chẵn 2/4/6 —
  // các bàn quay lưng cần che một phần nhân vật khi ngồi).
  visuals.updateImages = function (overlay, level, slot) {
    let size = 200;
    PlatformShim.ISLOWRES && (size = 107);
    const scale = CanvasManager.globalScale;
    if (2 === slot || 4 === slot || 6 == slot)
      2 === level
        ? ((overlay.deskImage = visuals.getSubImage(
            overlay.x - (807 / visuals.Divisor) * scale,
            overlay.y - (527 / visuals.Divisor) * scale,
            size,
            size,
            ResourceKeys.Level2Desk
          )),
          2 === slot
            ? ((overlay.keyBoardImage = visuals.getSubImage(
                overlay.x - (889 / visuals.Divisor) * scale,
                overlay.y - (716 / visuals.Divisor) * scale,
                size,
                size,
                ResourceKeys.Level2C2Keyboard
              )),
              (overlay.pcImage = visuals.getSubImage(
                overlay.x - (880 / visuals.Divisor) * scale,
                overlay.y - (698 / visuals.Divisor) * scale,
                size,
                size,
                ResourceKeys.Level2C2
              )))
            : ((overlay.keyBoardImage = visuals.getSubImage(
                overlay.x - (1117 / visuals.Divisor) * scale,
                overlay.y - (582 / visuals.Divisor) * scale,
                size,
                size,
                ResourceKeys.Level2C2Keyboard
              )),
              (overlay.pcImage = visuals.getSubImage(
                overlay.x - (1114 / visuals.Divisor) * scale,
                overlay.y - (511 / visuals.Divisor) * scale,
                size,
                size,
                ResourceKeys.Level2C4
              ))))
        : 3 === level
          ? ((overlay.deskImage = visuals.getSubImage(
              overlay.x - (807 / visuals.Divisor) * scale,
              overlay.y - (527 / visuals.Divisor) * scale,
              size,
              size,
              ResourceKeys.Level3Desk
            )),
            2 === slot
              ? ((overlay.keyBoardImage = visuals.getSubImage(
                  overlay.x - (893 / visuals.Divisor) * scale,
                  overlay.y - (713 / visuals.Divisor) * scale,
                  size,
                  size,
                  ResourceKeys.Level3C2Keyboard
                )),
                (overlay.pcImage = visuals.getSubImage(
                  overlay.x - (878 / visuals.Divisor) * scale,
                  overlay.y - (703 / visuals.Divisor) * scale,
                  size,
                  size,
                  ResourceKeys.Level3C2
                )))
              : ((overlay.keyBoardImage = visuals.getSubImage(
                  overlay.x - (1130 / visuals.Divisor) * scale,
                  overlay.y - (578 / visuals.Divisor) * scale,
                  size,
                  size,
                  ResourceKeys.Level3C2Keyboard
                )),
                (overlay.pcImage = visuals.getSubImage(
                  overlay.x - (1109 / visuals.Divisor) * scale,
                  overlay.y - (511 / visuals.Divisor) * scale,
                  size,
                  size,
                  ResourceKeys.Level3C4
                ))))
          : 4 === level &&
            ((overlay.deskImage = visuals.getSubImage(
              overlay.x - (427 / visuals.Divisor) * scale,
              overlay.y - (460 / visuals.Divisor) * scale,
              size,
              size,
              ResourceKeys.Level4Desk
            )),
            2 === slot
              ? ((overlay.keyBoardImage = visuals.getSubImage(
                  overlay.x - (541 / visuals.Divisor) * scale,
                  overlay.y - (840 / visuals.Divisor) * scale,
                  size,
                  size,
                  ResourceKeys.Level4C2Keyboard
                )),
                (overlay.pcImage = visuals.getSubImage(
                  overlay.x - (428 / visuals.Divisor) * scale,
                  overlay.y - (756 / visuals.Divisor) * scale,
                  size,
                  size,
                  ResourceKeys.Level4C2
                )))
              : 4 === slot
                ? ((overlay.keyBoardImage = visuals.getSubImage(
                    overlay.x - (824 / visuals.Divisor) * scale,
                    overlay.y - (676 / visuals.Divisor) * scale,
                    size,
                    size,
                    ResourceKeys.Level4C2Keyboard
                  )),
                  (overlay.pcImage = visuals.getSubImage(
                    overlay.x - (711 / visuals.Divisor) * scale,
                    overlay.y - (591 / visuals.Divisor) * scale,
                    size,
                    size,
                    ResourceKeys.Level4C2
                  )))
                : 6 === slot &&
                  ((overlay.keyBoardImage = visuals.getSubImage(
                    overlay.x - (1094 / visuals.Divisor) * scale,
                    overlay.y - (511 / visuals.Divisor) * scale,
                    size,
                    size,
                    ResourceKeys.Level4C2Keyboard
                  )),
                  (overlay.pcImage = visuals.getSubImage(
                    overlay.x - (981 / visuals.Divisor) * scale,
                    overlay.y - (426 / visuals.Divisor) * scale,
                    size,
                    size,
                    ResourceKeys.Level4C2
                  ))));
  };
  // Cắt một ô (width×height) từ ảnh resource tại (x, y) màn hình → trả về Image data-URL.
  visuals.getSubImage = function (x, y, width, height, resourceKey) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas
      .getContext("2d")
      .drawImage(
        GameDev.ResourceManager.resources[resourceKey],
        -((x - visuals.currentXOffset) / CanvasManager.globalScale),
        -y / CanvasManager.globalScale
      );
    x = new Image(); // QUIRK gốc: tham số x tái sử dụng làm ảnh kết quả
    x.src = canvas.toDataURL("image/png");
    return x;
  };
  // Vẽ nút vị trí trống đầu tiên: mua Workstation trước, rồi mới tìm nhân viên.
  visuals.refreshHiringButtons = function () {
    const container = $("#canvasContainer");
    container.find(".hireStaffButtonBase").remove();
    const level = GameManager.company.currentLevel,
      freeSlot = WorkstationService.getFirstOpenStaffSlot(GameManager.company);
    if (1 < level && null !== freeSlot) {
      const button = visuals.createHireButton(level, freeSlot);
      container.append(button);
      UI.maxFont("bold", button.find(".hireButtonLabel"), 12);
    }
  };
  let releaseButton; // nút "Finish" nổi giữa màn hình (lazy)
  visuals.updateReleaseReadyButton = function () {
    // QUIRK gốc: style inline "opacity=0" sai cú pháp CSS (đúng ra "opacity:0") — vô tác dụng, GIỮ.
    releaseButton ||
      ((releaseButton = $(
        '<div id="releaseButton" class="selectorButton greenButton windowStyleHideState" style="position:absolute; opacity=0;">' +
          "Finish".localize("button") +
          "</div>"
      )),
      (releaseButton.gdIsActive = false),
      $("#canvasContainer").append(releaseButton));
    // QUIRK gốc: biến cục bộ `a` che khuất alias module — đổi thành tmpA 2 pha.
    let tmpA = releaseButton.parent().width(); // tmpA pha 1: bề rộng vùng chứa
    releaseButton.css({ left: tmpA / 2 - releaseButton.width() / 2 + "px" });
    tmpA =
      GameManager.company &&
      GameManager.company.currentGame &&
      !GameManager.company.currentGame.flags.devCompleted &&
      GameManager.company.currentGame.flags.releaseReady; // tmpA pha 2: cờ "sẵn sàng phát hành"
    if (tmpA != releaseButton.gdIsActive) {
      releaseButton.gdIsActive = tmpA;
      const hideButton = function () {
        releaseButton.transition({ opacity: 0 }, 200);
        releaseButton.removeClass("windowStyleShowState").addClass("windowStyleHideState");
        releaseButton.gdIsActive = false;
      };
      // Bấm Finish: ép feature hiện tại progress = 1 + cờ finished để vòng game kết thúc dev.
      tmpA
        ? (releaseButton.transition({ opacity: 1 }, 200),
          releaseButton.removeClass("windowStyleHideState"),
          Sound.playSoundOnce("gameReady", 0.2),
          releaseButton.clickExclOnce(function (event) {
            Sound.click();
            hideButton();
            GameManager.currentFeature && (GameManager.currentFeature.progress = 1);
            GameManager.company.currentGame && (GameManager.company.currentGame.flags.finished = true);
            return false;
          }))
        : hideButton();
    }
  };
  // Tạo nút thuê nhân viên tại toạ độ thiết kế của (level, slot).
  visuals.createHireButton = function (level, slot) {
    let staffManagementLocked = 1 == GameManager.company.maxStaff,
      hasWorkstation = WorkstationService.hasWorkstation(GameManager.company, slot),
      isSearching = WorkstationService.isStaffSearchLocked(slot),
      hasLegacyParts =
        hasWorkstation &&
        WorkstationService.hasLegacyInstalledParts &&
        WorkstationService.hasLegacyInstalledParts(GameManager.company, slot),
      label =
        staffManagementLocked || isSearching
          ? isSearching
            ? "Searching...".localize("button")
            : "Fill Position".localize()
          : hasWorkstation
            ? "Fill Position".localize()
            : "Buy Workstation".localize("button"),
      button = $(
        PlatformShim.toStaticHtml(
          '<div class="hireStaffButtonBase hireStaffButton"><div class="hireButtonLabel">' +
            label +
            '</div><div class="hireStaffProgress"></div></div>'
        )
      ),
      sellResult = hasWorkstation
        ? WorkstationService.canSellWorkstation(GameManager.company, slot)
        : null,
      x = 0,
      y = 0;
    if (2 === level || 3 === level)
      switch (slot) {
        case 1:
          x = 1060;
          y = 840;
          break;
        case 2:
          x = 880;
          y = 720;
          break;
        case 3:
          x = 1290;
          y = 720;
          break;
        case 4:
          ((x = 1130), (y = 580));
      }
    if (4 === level)
      switch (slot) {
        case 1:
          x = 480;
          y = 1040;
          break;
        case 2:
          x = 480;
          y = 850;
          break;
        case 3:
          x = 750;
          y = 920;
          break;
        case 4:
          x = 780;
          y = 680;
          break;
        case 5:
          x = 1050;
          y = 730;
          break;
        case 6:
          ((x = 1e3), (y = 500));
      }
    x = visuals.toScreenCoordinates(x, CanvasManager.globalScale);
    y = visuals.toScreenCoordinates(y, CanvasManager.globalScale);
    x += visuals.currentXOffset;
    button.css({ position: "absolute", top: y + "px", left: x + "px" });
    button.toggleClass(
      "buyWorkstationButton",
      !hasWorkstation && !staffManagementLocked && !isSearching
    );
    button.toggleClass("legacyWorkstationButton", !!hasLegacyParts);
    hasWorkstation && !isSearching && button.append(createViewWorkstationButton(slot));
    sellResult && sellResult.ok && button.append(createSellWorkstationButton(slot));
    isSearching && button.removeClass("hireStaffButton");
    if (isSearching) return button;
    button.clickExcl(function () {
      Sound.click();
      // maxStaff == 1 → chưa học Staff Management: chỉ hiện hint; ngược lại mở cửa sổ tìm người.
      1 == GameManager.company.maxStaff
        ? (GameManager.company.activeNotifications.insertAt(
            0,
            new Notification(
              "Hint".localize(),
              "You have to complete the Staff Management training before you can hire someone. Simply {0} on your player character to access the training menu."
                .localize()
                .format(runtimeGlobals.Tutorial.getClickVerb())
            )
          ),
          GameManager.showPendingNotifications())
        : UI.isStaffSearchInProgress() ||
          (WorkstationService.hasWorkstation(GameManager.company, slot)
            ? (1 < GameManager.company.staff.length
                ? runtimeGlobals.Tutorial.hireMoreStaff()
                : runtimeGlobals.Tutorial.findStaff(),
              UI.showFindStaffWindow(slot))
            : UI.showBuyWorkstationWindow(slot));
      window.event.cancelBubble = true; // QUIRK gốc: chặn nổi bọt kiểu IE cổ — GIỮ
    });
    return button;
  };
  function createViewWorkstationButton(slot) {
    const viewButton = $(PlatformShim.toStaticHtml('<div class="viewWorkstationButton"></div>'));
    viewButton.clickExcl(function (event) {
      Sound.click();
      UI.showWorkstationWindow && UI.showWorkstationWindow(slot);
      event && event.stopPropagation && event.stopPropagation();
      window.event && (window.event.cancelBubble = true);
      return false;
    });
    return viewButton;
  }
  function createSellWorkstationButton(slot) {
    const sellButton = $(
      PlatformShim.toStaticHtml(
        '<div class="sellWorkstationButton">' + "Sell".localize("button") + "</div>"
      )
    );
    sellButton.clickExcl(function (event) {
      Sound.click();
      if (WorkstationService.sellWorkstation(GameManager.company, slot).ok) {
        visuals.removeComputer(slot);
        visuals.refreshHiringButtons();
      }
      event && event.stopPropagation && event.stopPropagation();
      window.event && (window.event.cancelBubble = true);
      return false;
    });
    return sellButton;
  }
  visuals.createCharacterOverlay = function (character) {
    const stage = canvasMgr.characterStage,
      overlay = new runtimeGlobals.CharacterOverlay(character);
    visuals.positionCharacterOverlay(overlay, GameManager.company.currentLevel, character.slot);
    visuals.characterOverlays.push(overlay);
    visuals.addCharacterOverlayToStage(stage, overlay);
    return overlay;
  };
  // Chèn overlay vào characterStage đúng thứ tự lớp (slot sau lưng vẽ trước).
  // QUIRK gốc: nhánh `3 === slot && ...` và `4 < slot` trong else-if là DEAD CODE —
  // if đầu tiên đã bắt trọn slot 3/4/5/6.
  visuals.addCharacterOverlayToStage = function (stage, overlay) {
    const slot = overlay.character.slot;
    if (0 === slot) stage.addChild(overlay);
    else
      for (let i = 0; i < stage.children.length; i++)
        if (stage.children[i].character)
          if (4 === slot || 6 === slot || 3 === slot || 5 === slot) {
            stage.addChildAt(overlay, 0);
            break;
          } else if (
            (1 === slot && 1 > stage.children[i].character.slot) ||
            (2 === slot && 4 > stage.children[i].character.slot) ||
            (3 === slot && 2 > stage.children[i].character.slot)
          ) {
            stage.addChildAt(overlay, i);
            break;
          } else if (4 < slot) {
            stage.addChild(overlay);
            break;
          }
  };
  // Tạo lại overlay HTML hiển thị tiến độ training phía trên đầu từng nhân vật.
  visuals.refreshTrainingOverlays = function () {
    const container = $("#canvasContainer");
    container.find(".trainingOverlayTemplate").remove();
    for (let i = 0; i < visuals.characterOverlays.length; i++) {
      let overlay = visuals.characterOverlays[i],
        template = $("#trainingOverlayTemplate").clone();
      template.removeAttr("id");
      let lowResShift = GameFlags.IS_LOW_RES ? -30 : 0;
      template.css({
        position: "absolute",
        top: overlay.y - VisualsManager.toScreenCoordinates(120, CanvasManager.globalScale) + "px",
        left:
          overlay.x -
          VisualsManager.toScreenCoordinates(60, CanvasManager.globalScale) +
          lowResShift +
          "px",
        transform: "scale({0},{0})".format(CanvasManager.globalScaleIgnoringLowResBackground),
      });
      overlay.trainingOverlay = template;
      container.append(template);
      template.hide();
      overlay.resumeTraining();
    }
  };
  // Màn siêu rộng (> 16:9): bóp #gameContainerWrapper về đúng 16:9 và căn giữa.
  visuals.handleUltraWideMonitors = function (width, height) {
    if (width / height > 16 / 9) {
      const excessWidth = (width / (width / height)) * (width / height - 16 / 9);
      $("#gameContainerWrapper").css({
        left: excessWidth / 2 + "px",
        width: width - excessWidth + "px",
      });
      visuals.globalOffsetX = excessWidth / 2;
    } else
      ($("#gameContainerWrapper").css({ left: "0px", width: "100%" }), (visuals.globalOffsetX = 0));
  };
}
// ============================================================================
// Thẻ dự án và đội nhân viên vô danh của 2 phòng lab (level 4).
// Mỗi lab có 1 thẻ trạng thái (clone từ #projectStatusCardTemplate, kèm slider
// ngân sách) và 13 ProjectWorkerVisual; số người "đủ tiền trả lương" phụ thuộc
// affordance = ngân sách / ngưỡng từng ghế.
// ============================================================================
{
  let createProjectCard,
    hwCard,
    refreshHwLab,
    computeAffordance,
    rndCard,
    refreshRndLab,
    updateCardSizes,
    updateProjectCard;

  let visuals = VisualsManager,
    labCrewVisuals = []; // mọi worker visual đang nằm trên stage (cả 2 lab) — để gỡ khi refresh
  visuals.refreshLabCrew = function () {
    labCrewVisuals &&
      (labCrewVisuals.forEach((worker) => {
        worker.parent.removeChild(worker);
      }),
      (labCrewVisuals = []));
    refreshHwLab();
    refreshRndLab();
    4 == GameManager.company.currentLevel &&
      visuals._zoneChanged(GameManager.company.flags.currentZone, false);
  };
  // Clone thẻ dự án từ template + gắn slider ngân sách 0..100%.
  ((createProjectCard = function (sliderValue) {
    const card = $("#projectStatusCardTemplate").clone();
    card[0].id = undefined; // QUIRK gốc: đặt id = undefined thay vì removeAttr — GIỮ
    card.find(".projectBudgetSlider").slider({
      orientation: "horizontal",
      range: "min",
      min: 0,
      max: 100,
      value: sliderValue,
      animate: "fast",
      slide: function (event, ui) {
        let tmpD = $(ui.handle).closest(".projectBudgetSlider"); // tmpD pha 1: phần tử slider
        if (!tmpD.hasClass("projectBudgetSlider")) throw "couldn't find target slider";
        card._gd_sliderValue = ui.value;
        tmpD.slider("value", ui.value);
        tmpD = ui.value; // tmpD pha 2: giá trị slider (0..100)
        card.hasClass("rndCard")
          ? (GameManager.company.flags.rndBudget = tmpD / 100)
          : (GameManager.company.flags.hwBudget = tmpD / 100);
        updateProjectCard(card);
      },
    });
    return card;
  }),
    // thẻ dự án Hardware lab (lazy)
    (refreshHwLab = function () {
      let tmpG, tmpL, maxBudget, deferred, i;

      const company = GameManager.company;
      if (!hwCard) {
        tmpG = company.flags.hwBudget; // tmpG pha 1: tỉ lệ ngân sách HW (0..1)
        undefined == tmpG && (tmpG = 0);
        hwCard = createProjectCard(100 * tmpG);
        hwCard.addClass("projectCardLeft").addClass("hwCard");
        hwCard.find(".projectCardLabel").text("Hardware lab".localize());
        hwCard.clickExcl(function () {
          visuals.scrollToZone(0, true);
        });
        hwCard.insertBefore("#consoleMaintenanceContainer");
        hwCard._gd_projectVisible = true;
      }
      if (4 > company.currentLevel || !company.flags.hwLabUnlocked) hwCard.hide();
      else {
        hwCard.show();
        // QUIRK gốc: updateProjectCard chỉ nhận 1 tham số — đối số thứ 2 bị bỏ qua.
        updateProjectCard(hwCard, GameManager.currentHwProject);
        company.hwCrew || (company.hwCrew = []);
        // 13 worker (0..12); ghế 3 và 7 vẽ SAU (đẩy xuống lớp dưới cùng của lượt add).
        for (
          tmpL = company.hwCrew,
            maxBudget = GameManager.getMaxHwBudget(),
            tmpG = CanvasManager.leftScreen.characterStage,
            deferred = [],
            i = 0;
          12 >= i;
          i++
        ) {
          // tmpL pha 1: mảng hwCrew; tmpG pha 2: characterStage màn trái
          tmpL.length < i + 1 &&
            (tmpL.push(new runtimeGlobals.ProjectWorkerVisual()),
            (tmpL[i].zone = 0),
            tmpL[i].setPosition(i),
            tmpL[i].loadAnimations());
          let worker = tmpL[i];
          worker.getCurrentProject = function () {
            return GameManager.currentHwProject;
          };
          {
            const visual = worker;
            const threshold = (maxBudget / 12) * (i + 1);
            visual.getAffordanceFactor = function () {
              return computeAffordance(maxBudget * company.flags.hwBudget, threshold);
            };
          }
          3 == i || 7 == i
            ? deferred.push(worker)
            : (tmpG.addChild(worker), labCrewVisuals.push(worker));
        }
        i = 0;
        for (tmpL = deferred.length; i < tmpL; i++)
          (tmpG.addChild(deferred[i]), labCrewVisuals.push(deferred[i])); // tmpL pha 2: số worker hoãn
        visuals.putConsoleToPedestal();
      }
    }));
  // Đặt ảnh console lên bệ trưng bày trong Hardware lab. Ưu tiên: dự án console
  // đang làm → console custom đã có → game đang dev trên console "thật" → game cũ nhất gần đây.
  visuals.putConsoleToPedestal = function () {
    let tmpB = GameManager.company; // tmpB pha 1: company
    if (4 === tmpB.currentLevel && tmpB.flags.hwLabUnlocked) {
      visuals.consoleContainer &&
        CanvasManager.leftScreen.backgroundOverlayStage.contains(visuals.consoleContainer) &&
        CanvasManager.leftScreen.backgroundOverlayStage.removeChild(visuals.consoleContainer);
      let tmpC = undefined, // tmpC pha 1: nguồn ảnh console ({iconUri} hoặc platform)
        tmpD = undefined; // tmpD: biến đa dụng (list console custom → game → chỉ số lặp → ảnh → scale)
      if (GameManager.currentHwProject && "custom console" === GameManager.currentHwProject.id)
        tmpC = { iconUri: GameManager.currentHwProject.iconUri };
      else if (
        ((tmpD = tmpB.licencedPlatforms.filter((platform) => {
          return platform.isCustom;
        })),
        tmpD.length)
      )
        tmpC = tmpD.last();
      else if (
        (tmpD = tmpB.currentGame) &&
        0 < tmpD.platforms.length &&
        "PC" != tmpD.platforms[0].id &&
        "C64" != tmpD.platforms[0].id &&
        "GameBoy" != tmpD.platforms[0].id &&
        "GameGear" != tmpD.platforms[0].id &&
        "PSP" != tmpD.platforms[0].id &&
        "NDS" != tmpD.platforms[0].id &&
        "iOS" != tmpD.platforms[0].id &&
        "Android" != tmpD.platforms[0].id &&
        "VR" != tmpD.platforms[0].id &&
        "SteamDeck" != tmpD.platforms[0].id
      )
        tmpC = tmpB.currentGame.platforms[0];
      else
        for (tmpD = tmpB.gameLog.length - 1; 0 < tmpD; tmpD--) {
          let platforms = tmpB.gameLog[tmpD].platforms;
          if (
            "PC" != platforms[0].id &&
            "C64" != platforms[0].id &&
            "GameBoy" != platforms[0].id &&
            "GameGear" != platforms[0].id &&
            "PSP" != platforms[0].id &&
            "NDS" != platforms[0].id &&
            "iOS" != platforms[0].id &&
            "Android" != platforms[0].id &&
            "VR" != platforms[0].id &&
            "SteamDeck" != platforms[0].id
          ) {
            tmpC = platforms[0];
            break;
          }
        }
      // tmpD pha cuối: ảnh platform → scale; tmpB pha 2: Bitmap; tmpC pha 2: Container trưng bày.
      tmpC &&
        ((tmpD = Platforms.getPlatformImage(tmpC, tmpB.currentWeek)),
        (tmpB = new createjs.Bitmap(tmpD)),
        (tmpC = new createjs.Container()),
        (tmpD = CanvasManager.globalScale),
        (tmpC.scaleX = 0.45 * tmpD),
        (tmpC.scaleY = 0.45 * tmpD),
        (tmpC.x = 2230 * tmpD),
        (tmpC.y = 1104 * tmpD),
        tmpC.addChild(tmpB),
        (visuals.consoleContainer = tmpC),
        CanvasManager.leftScreen.backgroundOverlayStage.addChild(visuals.consoleContainer));
    }
  };
  // Affordance của một ghế: 0 ngân sách → -4 (nghỉ hẳn); ngân sách < ngưỡng → âm dần;
  // >= ngưỡng → tỉ lệ dương (đủ tiền thuê ghế này).
  ((computeAffordance = function (budgetCash, threshold) {
    if (0 === budgetCash) return -4;
    let ratio = budgetCash / threshold;
    1 > ratio && (ratio = -1 + ratio);
    return ratio;
  }),
    // thẻ dự án R&D lab (lazy)
    (refreshRndLab = function () {
      let tmpF, tmpG, maxBudget, deferred, i;

      const company = GameManager.company;
      if (!rndCard) {
        tmpF = company.flags.rndBudget; // tmpF pha 1: tỉ lệ ngân sách R&D (0..1)
        undefined == tmpF && (tmpF = 0);
        rndCard = createProjectCard(100 * tmpF);
        rndCard.addClass("projectCardRight").addClass("rndCard");
        rndCard.find(".projectCardLabel").text("R&D lab".localize());
        rndCard.clickExcl(function () {
          visuals.scrollToZone(2, true);
        });
        $("#gameUIContainer").append(rndCard);
        rndCard._gd_projectVisible = true;
      }
      if (4 > GameManager.company.currentLevel || !company.flags.rndLabUnlocked) rndCard.hide();
      else {
        rndCard.show();
        // QUIRK gốc: đối số thứ 2 bị bỏ qua (như bên Hardware lab).
        updateProjectCard(rndCard, GameManager.currentRnDProject);
        company.rndCrew || (company.rndCrew = []);
        // Khác Hardware lab: ghế hoãn vẽ sau là 5 và 7.
        for (
          tmpG = company.rndCrew,
            maxBudget = GameManager.getMaxRndBudget(),
            tmpF = CanvasManager.rightScreen.characterStage,
            deferred = [],
            i = 0;
          12 >= i;
          i++
        ) {
          // tmpG pha 1: mảng rndCrew; tmpF pha 2: characterStage màn phải
          tmpG.length < i + 1 &&
            (tmpG.push(new runtimeGlobals.ProjectWorkerVisual()),
            (tmpG[i].zone = 2),
            tmpG[i].setPosition(i),
            tmpG[i].loadAnimations());
          let worker = tmpG[i];
          worker.getCurrentProject = function () {
            return GameManager.currentRnDProject;
          };
          {
            const visual = worker;
            const threshold = (maxBudget / 12) * (i + 1);
            visual.getAffordanceFactor = function () {
              return computeAffordance(maxBudget * company.flags.rndBudget, threshold);
            };
          }
          5 === i || 7 === i
            ? deferred.push(worker)
            : (tmpF.addChild(worker), labCrewVisuals.push(worker));
        }
        i = 0;
        for (tmpG = deferred.length; i < tmpG; i++)
          (tmpF.addChild(deferred[i]), labCrewVisuals.push(deferred[i])); // tmpG pha 2: số worker hoãn
      }
    }));
  // Đổi zone hiện hành: bật cờ zoneXActiv cho CanvasManager, thu/mở slider ngân sách
  // trên thẻ lab tương ứng, và báo Media (story "lần đầu vào lab").
  visuals._zoneChanged = function (zone, animated) {
    const speed = animated ? "normal" : 0;
    CanvasManager.zone0Activ = 0 === zone;
    CanvasManager.zone1Activ = 1 === zone;
    CanvasManager.zone2Activ = 2 === zone;
    2 != zone &&
      rndCard &&
      (rndCard.find(".projectBudgetSlider").slideUp(speed),
      rndCard.find(".projectCardLabel").slideDown(speed));
    2 == zone &&
      rndCard &&
      (rndCard.find(".projectBudgetSlider").slideDown(speed),
      rndCard.find(".projectCardLabel").slideUp(speed));
    0 != zone &&
      hwCard &&
      (hwCard.find(".projectBudgetSlider").slideUp(speed),
      hwCard.find(".projectCardLabel").slideDown(speed));
    0 == zone &&
      hwCard &&
      (hwCard.find(".projectBudgetSlider").slideDown(speed),
      hwCard.find(".projectCardLabel").slideUp(speed));
    updateCardSizes();
    2 == zone
      ? Media.enterRndLab(GameManager.company)
      : 0 == zone && Media.enterHwLab(GameManager.company);
  };
  // Màn hình nhỏ + đang có dự án → thêm class "small" để thẻ gọn lại.
  ((updateCardSizes = function () {
    let shouldShrink;
    const isSmall = CanvasManager.isSmallScreen;
    if (rndCard) {
      shouldShrink = isSmall && GameManager.currentRnDProject;
      shouldShrink && !rndCard.hasClass("small")
        ? rndCard.addClass("small")
        : !shouldShrink && rndCard.hasClass("small") && rndCard.removeClass("small");
    }
    hwCard &&
      ((shouldShrink = isSmall && GameManager.currentHwProject) && !hwCard.hasClass("small")
        ? hwCard.addClass("small")
        : !shouldShrink && hwCard.hasClass("small") && hwCard.removeClass("small"));
  }),
    // Cập nhật nội dung một thẻ dự án (icon/tên/tiến độ/điểm/chi phí/slider) — chỉ ghi DOM khi đổi.
    (updateProjectCard = function (card) {
      if (card) {
        let tmpB = GameManager.company; // tmpB pha 1: company
        if (tmpB) {
          let budgetPercent = 100 * tmpB.flags.hwBudget,
            monthlyCost = GameManager.getLabCostPerMonth(0),
            project = GameManager.currentHwProject;
          card.hasClass("rndCard") &&
            ((project = GameManager.currentRnDProject),
            (monthlyCost = GameManager.getLabCostPerMonth(2)),
            (budgetPercent = 100 * tmpB.flags.rndBudget));
          // QUIRK gốc: ".projectPointsRemaining" hiển thị startPoints - remainingPoints,
          // tức số điểm ĐÃ LÀM chứ không phải còn lại — GIỮ. tmpB pha 2: phần tử tiêu đề.
          !project && card._gd_projectVisible
            ? (card.find(".projectStatusContainer").slideUp(), (card._gd_projectVisible = false))
            : project &&
              (card._gd_projectVisible ||
                (card.find(".projectStatusContainer").slideDown(), (card._gd_projectVisible = true)),
              card._gd_iconUrl != project.iconUri &&
                (card.find(".projectIcon").attr("src", project.iconUri),
                (card._gd_iconUrl = project.iconUri)),
              card._gd_title != project.name &&
                ((tmpB = card.find(".projectTitle")),
                UI.maxFont("bold", tmpB, 20, project.name),
                (card._gd_title = project.name)),
              card._gd_progress != project.progress &&
                (card
                  .find(".projectProgress")
                  .stop()
                  .transit({
                    width: 100 * project.progress + "%",
                  }),
                (card._gd_progress = project.progress)),
              card._gd_pointsRemaining != project.remainingPoints &&
                (card
                  .find(".projectPointsRemaining")
                  .text(project.startPoints - project.remainingPoints),
                (card._gd_pointsRemaining = project.remainingPoints)));
          card._gd_budget !== monthlyCost &&
            (card
              .find(".projectBudgetValue")
              .text("{0} per month".localize().format(UI.getShortNumberString(monthlyCost))),
            (card._gd_budget = monthlyCost));
          Math.round(card._gd_sliderValue) != Math.round(budgetPercent) &&
            (card.find(".projectBudgetSlider").slider({ value: budgetPercent }),
            (card._gd_sliderValue = budgetPercent));
          updateCardSizes();
        }
      }
    }));
  visuals.updateProjectStatusCards = function () {
    GameManager.company.flags.hwLabUnlocked && updateProjectCard(hwCard);
    GameManager.company.flags.rndLabUnlocked && updateProjectCard(rndCard);
  };
}
