/**
 * Conference — hội chợ game (E3 hoặc convention riêng ở booth 4): hộp thoại chọn gian
 * hàng (royalSlider, chỉ hiện booth có description) và animation hội chợ — bảng flip
 * đếm khách chạy 10 nhịp 1.2s, đám đông (sprite) hiện dần theo số khách, tên công ty/
 * tên game (text co chữ) + icon platform đặt theo layout từng booth. Hiệu ứng kinh tế
 * CHỐT khi ĐÓNG dialog: cộng hypePoints game đang dev, nhân doanh số game đang bán
 * (hoặc cộng theo confAmount), cộng unitsSold console custom, cộng fan, ghi conferenceHype.
 *
 * QUIRK GIỮ NGUYÊN:
 * - notification.buttonText chứa SỐ KHÁCH (number), không phải nhãn nút.
 * - _showGameConferenceAnimation: dòng windowTitle dùng booth.id TRƯỚC, `if (booth)`
 *   đứng SAU — guard vô dụng (booth undefined thì đã throw ở dòng trên).
 * - createGameTitleText: title khai báo 2 lần trong cùng câu var (`= ""` rồi gán thật).
 * - createCrowdSprite: tham số height nhận vào nhưng KHÔNG dùng; booth 3 đảo hai phía
 *   (x lớn hơn ngưỡng phải → sprite nhìn TRÁI, vượt ngưỡng trái → nhìn PHẢI).
 * - Click trên window trong lúc animation tăng tốc tween 0.9 → 1.4 (không hạ lại khi
 *   nhả chuột — chỉ reset ở tween kết thúc).
 */

import { UI } from "../init.js";
import { GameManager } from "../../../core/game-manager.js";
import { PlatformShim } from "../../../core/platform-shim.js";
import { Sound } from "../../../core/sound.js";
import { Platforms } from "../../../domain/content/platforms.js";
import { FlippingCounter } from "../widgets/flipping-counter.js";
import { Sales } from "../../../domain/simulation/sales.js";

(function () {
  let createGameTitleText,
    createCompanyNameText,
    createFittedText,
    createPlatformIcon,
    finishGameConferenceAnimation,
    createCrowdSprite;

  // Ảnh đám đông: nhìn thẳng (…f) / nhìn phải (…r) / nhìn trái (…l).
  const crowdFrontImages = [
      "./images/superb/conf1f.png",
      "./images/superb/conf2f.png",
      "./images/superb/conf3f.png",
    ],
    crowdRightImages =
      "./images/superb/conff1r.png ./images/superb/conff2r.png ./images/superb/conff3r.png ./images/superb/conff4r.png ./images/superb/confm1r.png ./images/superb/confm2r.png ./images/superb/confm3r.png ./images/superb/confm4r.png".split(
        " "
      ),
    crowdLeftImages =
      "./images/superb/conff1l.png ./images/superb/conff2l.png ./images/superb/conff3l.png ./images/superb/conff4l.png ./images/superb/confm1l.png ./images/superb/confm2l.png ./images/superb/confm3l.png ./images/superb/confm4l.png".split(
        " "
      );
  // Hộp thoại chọn gian hàng 4 tuần trước hội chợ; OK trừ tiền + ghi conferenceStandFactor
  // (thiếu tiền: lắc nút). Đóng dialog là gỡ notification + resume game.
  // tmpG: (1) container slider trong dialog → (2) template #genericBoothTemplate.
  UI.showConferenceBoothList = function (notification, onClosed) {
    let tmpG, i;

    const booths = GameManager.company.booths;
    GameManager.company.conferenceStandFactor = null;
    $(".selectionOverlayContainer").hide();
    const dialog = $("#conferenceBoothPicker"),
      options = {
        disableCheckForNotifications: true,
        close: true,
        onClose: function () {
          GameManager.removeFromActiveNotifications(notification);
          GameManager.resume(true);
          onClosed && onClosed();
        },
      };
    dialog
      .find(".conferenceBoothPickerText")
      .text(
        "The big game convention will take place in four weeks time. Do you want to participate?".localize()
      );
    tmpG = dialog.find(".conferenceBoothSliderContainer");
    tmpG.empty();
    const slider = $('<div class="conferenceBoothVariationContainer royalSlider rsDefaultInv"></div>');
    tmpG.append(slider);
    for (tmpG = $("#genericBoothTemplate"), i = 0; i < booths.length; i++) {
      let booth = booths[i];
      if ("" !== booth.description) {
        let card = tmpG.clone();
        card.find(".boothTitle").text(booth.name);
        card.find(".boothDescription").text(booth.description);
        card
          .find(".boothCashCost")
          .text("Costs: {0}".localize().format(UI.getShortNumberString(booth.cost)));
        slider.append(card);
      }
    }
    PlatformShim.ISWIN8
      ? slider.gdSlider()
      : (options.onOpen = function () {
          slider.gdSlider();
        });
    dialog.find(".okButton").clickExcl(function () {
      Sound.click();
      const selectedTitle = dialog.find(".rsActiveSlide").find(".boothTitle").text(),
        booth = GameManager.company.booths.first(function (candidate) {
          return candidate.name == selectedTitle;
        });
      GameManager.company.cash >= booth.cost
        ? ((GameManager.company.conferenceStandFactor = booth.standFactor),
          GameManager.company.adjustCash(-booth.cost, booth.name),
          UI.closeModal())
        : dialog.find(".centeredButtonWrapper").effect("shake", { times: 2, distance: 5 }, 50);
    });
    UI.showModalContent("#conferenceBoothPicker", options);
  };
  // Tên game trên booth: usePrevious lấy game TRƯỚC game mới nhất (đang dev → gameLog
  // cuối; không dev → lùi thêm 1 trong gameLog). Khung mặc định 150×50 tại (378,369),
  // override theo booth id.
  ((createGameTitleText = function (boothId, usePrevious) {
    let title, maxWidth, maxHeight, x, y;

    ((title = ""),
      (title = GameManager.company.currentGame
        ? usePrevious
          ? GameManager.company.gameLog.last().title
          : GameManager.company.currentGame.title
        : usePrevious
          ? GameManager.company.gameLog[GameManager.company.gameLog.length - 2].title
          : GameManager.company.gameLog.last().title),
      (maxWidth = 150),
      (maxHeight = 50),
      (x = 378),
      (y = 369));
    2 === boothId
      ? usePrevious
        ? ((maxWidth = 90), (maxHeight = 25), (x = 385), (y = 392))
        : ((maxWidth = 140), (maxHeight = 15), (x = 387), (y = 274))
      : 3 === boothId
        ? ((maxWidth = 245), (maxHeight = 33), (x = 372), (y = 234))
        : 4 === boothId &&
          (usePrevious
            ? ((maxWidth = 176), (maxHeight = 40), (x = 379), (y = 304))
            : ((maxWidth = 150), (maxHeight = 15), (x = 378), (y = 252)));
    return createFittedText(title, maxWidth, maxHeight, x, y);
  }),
    // Tên công ty trên booth; booth 3 có vị trí phụ (useAltPosition) cho bảng thứ hai.
    (createCompanyNameText = function (boothId, useAltPosition) {
      let companyName = GameManager.company.name,
        maxWidth = 180,
        maxHeight = 30,
        x = 381,
        y = 256;
      2 === boothId
        ? ((maxWidth = 255), (maxHeight = 35), (x = 382), (y = 237))
        : 3 === boothId
          ? ((maxWidth = 300),
            (maxHeight = 35),
            (x = 373),
            (y = 180),
            useAltPosition && ((maxWidth = 127), (maxHeight = 15), (x = 376), (y = 331)))
          : 4 === boothId && ((maxWidth = 290), (maxHeight = 29), (x = 378), (y = 348));
      return createFittedText(companyName, maxWidth, maxHeight, x, y);
    }),
    // Text co chữ vừa khung: do-while giảm cỡ từ 32pt, vẽ thật ở 32pt rồi bù scale
    // (cùng pattern CharacterNameVisual); màu HSL xám 24, căn giữa.
    // tmpB (tham số): (1) bề rộng tối đa → (2) tỉ lệ scale (cỡ vừa / 32).
    // tmpC (tham số): (1) chiều cao tối đa → (2) màu chữ.
    // tmpD (tham số): (1) toạ độ x → (2) font family.
    // tmpF (tham số): (1) toạ độ y → (2) cỡ chữ đang dò.
    // tmpK: (1) chuỗi font → (2) Text đo thử → (3) Text vẽ thật.
    (createFittedText = function (text, tmpB, tmpC, tmpD, tmpF) {
      let tmpK;
      const container = new createjs.Container();
      container.x = tmpD;
      container.y = tmpF;
      tmpD = UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans";
      tmpF = 32;
      do {
        ((tmpK = "bold {0}pt {1}".format(tmpF, tmpD)), (tmpK = new createjs.Text(text, tmpK, "black")));
        tmpF -= 1;
      } while ((tmpK.getMeasuredWidth() > tmpB || tmpK.getMeasuredLineHeight() > tmpC) && 1 < tmpF);
      tmpB = tmpF / 32;
      tmpC = createjs.Graphics.getHSL(0, 0, 24);
      tmpK = new createjs.Text(text, "bold 32pt {0}".format(tmpD), tmpC);
      tmpK.textAlign = "center";
      tmpK.textBaseline = "middle";
      container.scaleX = tmpB;
      container.scaleY = tmpB;
      container.addChild(tmpK);
      return container;
    }),
    // Icon platform trên booth: ưu tiên console đang phát triển (đã announce) → console
    // custom đã sở hữu → platform của game hiện tại / game gần nhất. useSecond (chỉ khi
    // không phải console custom): lùi gameLog từ cuối tìm icon platform KHÁC icon thứ nhất.
    // tmpC: (1) "" → (2) platform custom (nhánh giữa) → (3) uri icon → (4) Bitmap.
    // tmpD: (1) cờ "icon là console custom" → (2) chỉ số lùi gameLog → (3) Container.
    (createPlatformIcon = function (boothId, useSecond) {
      let tmpC = "",
        tmpD = false;
      GameManager.currentHwProject && GameManager.currentHwProject.announced
        ? ((tmpC = GameManager.currentHwProject.iconUri), (tmpD = true))
        : (tmpC = GameManager.company.licencedPlatforms.last(function (platform) {
              return platform.isCustom;
            }))
          ? ((tmpC = tmpC.iconUri), (tmpD = true))
          : (tmpC = GameManager.company.currentGame
              ? Platforms.getPlatformImage(
                  GameManager.company.currentGame.platforms[0],
                  GameManager.company.currentWeek
                )
              : Platforms.getPlatformImage(
                  GameManager.company.gameLog.last().platforms[0],
                  GameManager.company.currentWeek
                ));
      if (useSecond && !tmpD)
        for (tmpD = GameManager.company.gameLog.length - 1; 0 < tmpD; tmpD--) {
          let candidateImage = Platforms.getPlatformImage(
            GameManager.company.gameLog[tmpD].platforms[0],
            GameManager.company.currentWeek
          );
          if (candidateImage != tmpC) {
            tmpC = candidateImage;
            break;
          }
        }
      tmpC = new createjs.Bitmap(tmpC);
      tmpD = new createjs.Container();
      tmpD.scaleX = 0.2;
      tmpD.scaleY = 0.2;
      3 === boothId
        ? ((tmpD.x = 356), (tmpD.y = 350))
        : 2 === boothId
          ? ((tmpD.y = 315), (tmpD.x = useSecond ? 265 : 460))
          : 4 === boothId &&
            ((tmpD.scaleX = 0.08),
            (tmpD.scaleY = 0.08),
            (tmpD.y = 300),
            (tmpD.x = useSecond ? 236 : 509));
      tmpD.addChild(tmpC);
      return tmpD;
    }));
  // Dialog animation hội chợ: ảnh nền/sàn/tiền cảnh theo booth, stage createjs đặt
  // bảng flip 8 ô + text + icon (booth 3: thêm tên công ty phụ + 1 icon; booth 2/4:
  // thêm tên game trước + 2 icon). Nút OK ẩn tới khi animation chạy xong.
  // tmpB (onOpen): (1) #animationLayer (jQuery) → (2) Container bảng đếm flip.
  // tmpD (onClose): (1) hệ số doanh số (1 + 10% mỗi 1M khách) → (2) số fan cộng thêm.
  // tmpG (onClose): (1) danh sách game đang bán → (2) danh sách console đang bán.
  UI._showGameConferenceAnimation = function (notification, onClosed) {
    let dialog = $("#gameConferenceAnimationDialog"),
      booth = GameManager.company.booths.first(function (candidate) {
        return candidate.standFactor == GameManager.company.conferenceStandFactor;
      });
    // Nếu conferenceStandFactor không khớp booth nào (vd nhảy thời gian hoặc save cũ),
    // fallback về booth đầu để tránh crash đọc booth.id.
    if (!booth) booth = GameManager.company.booths[0] || { id: 1 };
    dialog
      .find(".windowTitle")
      .text(
        4 != booth.id
          ? "Game Convention: E3".localize("heading")
          : "{0} Convention".localize("heading").format(GameManager.company.name)
      );
    if (booth) {
      dialog.find(".conventionImageFloor").attr("src", booth.floorImage);
      dialog.find(".conventionImageBg").attr("src", booth.bgImage);
      const fgImage = dialog.find(".conventionImageFg");
      booth.fgImage ? (fgImage.show(), fgImage.attr("src", booth.fgImage)) : fgImage.hide();
    }
    dialog
      .find(".skipButton")
      .hide()
      .clickExclOnce(function () {
        Sound.click();
        finishGameConferenceAnimation(notification.buttonText);
      });
    dialog.find(".okButton").unbind("click").click(UI.closeConferenceAnimationDialog).hide();
    const self = this;
    UI.showModalContent("#gameConferenceAnimationDialog", {
      disableCheckForNotifications: true,
      onOpen: function () {
        let tmpB = dialog.find("#animationLayer");
        tmpB.empty();
        self.stage = new createjs.Stage(tmpB[0]);
        self.stage.canvas.height = self.stage.canvas.clientHeight;
        self.stage.canvas.width = self.stage.canvas.clientWidth;
        self.flippingBox = new FlippingCounter.FlippingBox(8, 6);
        self.flippingBox.init();
        self.flippingBox.fill("00000000");
        self.flippingBox.container.x = 41;
        self.flippingBox.container.y = 41;
        tmpB = new createjs.Container();
        tmpB.addChild(FlippingCounter.panel);
        tmpB.addChild(self.flippingBox.container);
        tmpB.x = 190;
        tmpB.scaleX = 0.4;
        tmpB.scaleY = 0.4;
        self.stage.addChild(tmpB);
        self.stage.addChild(createCompanyNameText(booth.id));
        self.stage.addChild(createGameTitleText(booth.id));
        if (3 === booth.id)
          (self.stage.addChild(createCompanyNameText(booth.id, true)),
            self.stage.addChild(createPlatformIcon(booth.id)));
        else if (2 === booth.id || 4 === booth.id)
          (self.stage.addChild(createGameTitleText(booth.id, true)),
            self.stage.addChild(createPlatformIcon(booth.id)),
            self.stage.addChild(createPlatformIcon(booth.id, true)));
        UI._startGameConferenceAnimations(notification.buttonText, booth.id);
      },
      onClose: function () {
        let tmpG, i;

        GameManager.removeFromActiveNotifications(notification);
        let visitors = notification.buttonText,
          tmpD = (visitors / 1e6) * 0.1 + 1,
          company = GameManager.company;
        company.currentGame &&
          (company.currentGame.hypePoints += Math.min(200, Math.floor((visitors / 1e6) * 200)));
        for (tmpG = Sales.getGamesToSell(company), i = 0; i < tmpG.length; i++)
          (undefined === tmpG[i].confAmount
            ? (tmpG[i].totalSalesCash *= tmpD)
            : 0 < tmpG[i].confAmount && (tmpG[i].totalSalesCash += tmpG[i].confAmount * (tmpD - 1)),
            (tmpG[i].confAmount = 0));
        tmpG = Sales.getConsolesToSell(company);
        for (i = 0; i < tmpG.length; i++)
          tmpG[i].unitsSold += (1.5 / Sales.consoleUnitPrice) * (visitors / 1e6);
        tmpD = Math.floor((company.fans * (tmpD - Math.floor(tmpD))) / 10);
        0 < tmpD && company.adjustFans(tmpD);
        company.conferenceHype = Math.min(200, Math.floor((visitors / 1e6) * 200));
        onClosed && onClosed();
      },
      close: false,
    });
  };
  UI.closeConferenceAnimationDialog = function () {
    UI.closeModal();
  };
  // Tween hội chợ tick TAY theo gameTime (không dùng Ticker createjs) — nhân hệ số tốc độ.
  let activeTweens = [],
    tweenSpeedFactor = 0.9;
  GameManager.addTickListener(function (elapsedMs) {
    if (activeTweens && 0 < activeTweens.length) {
      elapsedMs *= tweenSpeedFactor;
      for (let i = 0; i < activeTweens.length; i++) activeTweens[i].tick(elapsedMs, false);
      UI.stage.update();
    }
  });
  const speedUpAnimations = function () {
      tweenSpeedFactor = 1.4;
    },
    crowdFrontBitmaps = [],
    crowdRightBitmaps = [],
    crowdLeftBitmaps = [];
  // Chạy animation: bảng flip đếm dần (10 mốc chia 20→1.2 của tổng khách), mỗi 5000
  // khách (booth 3: 2500, booth 4: 2000) thả một tốp sprite fade-in alpha 0.15;
  // tween cuối hiện nút OK + gỡ click tăng tốc.
  // tmpB: (1) nhịp bảng flip (1200ms) → (2) mốc thời gian xuất hiện từng tốp khách.
  // tmpK: (1) biến đếm các vòng for → (2) tween kết thúc.
  UI._startGameConferenceAnimations = function (visitors, boothId) {
    let tmpK, tmpB, sprite;

    if (0 === crowdFrontBitmaps.length) {
      for (tmpK = 0; tmpK < crowdFrontImages.length; tmpK++)
        crowdFrontBitmaps.push(new createjs.Bitmap(crowdFrontImages[tmpK]));
      for (tmpK = 0; tmpK < crowdLeftImages.length; tmpK++)
        crowdLeftBitmaps.push(new createjs.Bitmap(crowdLeftImages[tmpK]));
      for (tmpK = 0; tmpK < crowdRightImages.length; tmpK++)
        crowdRightBitmaps.push(new createjs.Bitmap(crowdRightImages[tmpK]));
    }
    const modalData = $(".simplemodal-data"),
      animationLayer = modalData.find(".animationLayer");
    activeTweens = [];
    FlippingCounter._activeUITweens = activeTweens;
    tweenSpeedFactor = 0.9;
    modalData.find(".skipButton").show();
    $(window).on("click", speedUpAnimations);
    tmpB = 1200;
    activeTweens.push(
      createjs.Tween.get(animationLayer)
        .wait(0)
        .call(function () {
          UI.flippingBox.fill(0);
        })
    );
    activeTweens.push(
      createjs.Tween.get(animationLayer)
        .wait(tmpB)
        .call(function () {
          UI.flippingBox.fill(Math.round(visitors / 20));
        })
    );
    activeTweens.push(
      createjs.Tween.get(animationLayer)
        .wait(2 * tmpB)
        .call(function () {
          UI.flippingBox.fill(Math.round(visitors / 15));
        })
    );
    activeTweens.push(
      createjs.Tween.get(animationLayer)
        .wait(3 * tmpB)
        .call(function () {
          UI.flippingBox.fill(Math.round(visitors / 10));
        })
    );
    activeTweens.push(
      createjs.Tween.get(animationLayer)
        .wait(4 * tmpB)
        .call(function () {
          UI.flippingBox.fill(Math.round(visitors / 9));
        })
    );
    activeTweens.push(
      createjs.Tween.get(animationLayer)
        .wait(5 * tmpB)
        .call(function () {
          UI.flippingBox.fill(Math.round(visitors / 6));
        })
    );
    activeTweens.push(
      createjs.Tween.get(animationLayer)
        .wait(6 * tmpB)
        .call(function () {
          UI.flippingBox.fill(Math.round(visitors / 4));
        })
    );
    activeTweens.push(
      createjs.Tween.get(animationLayer)
        .wait(7 * tmpB)
        .call(function () {
          UI.flippingBox.fill(Math.round(visitors / 2.2));
        })
    );
    activeTweens.push(
      createjs.Tween.get(animationLayer)
        .wait(8 * tmpB)
        .call(function () {
          UI.flippingBox.fill(Math.round(visitors / 1.8));
        })
    );
    activeTweens.push(
      createjs.Tween.get(animationLayer)
        .wait(9 * tmpB)
        .call(function () {
          UI.flippingBox.fill(Math.round(visitors / 1.2));
        })
    );
    activeTweens.push(
      createjs.Tween.get(animationLayer)
        .wait(10 * tmpB)
        .call(function () {
          UI.flippingBox.fill(visitors);
        })
    );
    let canvasWidth = UI.stage.canvas.width,
      canvasHeight = UI.stage.canvas.height,
      visitorsPerStep = 5e3,
      stepIntervalMs = (6e4 * tmpB) / visitors;
    3 === boothId
      ? ((visitorsPerStep /= 2), (stepIntervalMs /= 2))
      : 4 === boothId && ((visitorsPerStep /= 2.5), (stepIntervalMs /= 2.5));
    tmpB = stepIntervalMs;
    for (tmpK = 0; tmpK <= visitors; tmpK += visitorsPerStep) {
      ((tmpB = tmpB + stepIntervalMs),
        (sprite = createCrowdSprite(canvasWidth, canvasHeight, boothId)));
      UI.stage.addChild(sprite);
      activeTweens.push(createjs.Tween.get(sprite).wait(tmpB).to({ alpha: 0.15 }, 500));
    }
    tmpK = createjs.Tween.get(animationLayer)
      .wait(tmpB)
      .call(function () {
        finishGameConferenceAnimation(visitors);
      });
    activeTweens.push(tmpK);
  };
  finishGameConferenceAnimation = function (visitors) {
    const modalData = $(".simplemodal-data");
    $(window).off("click", speedUpAnimations);
    activeTweens = [];
    FlippingCounter._activeUITweens = activeTweens;
    tweenSpeedFactor = 0.9;
    UI.flippingBox && UI.flippingBox.fillInstant
      ? UI.flippingBox.fillInstant(visitors)
      : UI.flippingBox && UI.flippingBox.fill(visitors);
    if (UI.stage) {
      for (let i = 0; i < UI.stage.children.length; i++) {
        let child = UI.stage.children[i];
        1 > child.alpha && (child.alpha = 0.15);
      }
      UI.stage.update();
    }
    modalData.find(".skipButton").hide();
    modalData.find(".okButton").slideDown("fast");
  };
  // Một sprite khách: vị trí ngẫu nhiên theo layout booth, scale theo booth (booth 3/4
  // phóng to khi lệch xa tâm — giả phối cảnh), chọn hình nhìn trái/phải/thẳng theo
  // vùng x so với hai ngưỡng.
  // tmpA (tham số): (1) bề rộng canvas → (2) Bitmap khách (clone từ cache).
  // unusedHeight (tham số): KHÔNG dùng — giữ.
  // tmpF: (1) roll vị trí (booth 3/4) → (2) toạ độ y.
  createCrowdSprite = function (tmpA, unusedHeight, boothId) {
    let x, tmpF, leftBound, rightBound, scale;
    1 === boothId
      ? ((scale = 1),
        (x = 130 + Math.random() * (tmpA - 260 - 62 * scale)),
        (tmpF = 35 * Math.random() + 415 - 176 * scale),
        (leftBound = 283),
        (rightBound = 474))
      : 2 === boothId
        ? ((scale = 0.625),
          (x = 100 + Math.random() * (tmpA - 200 - 62 * scale)),
          (tmpF = 30 * Math.random() + 420 - 176 * scale),
          (leftBound = 233),
          (rightBound = 531))
        : 3 === boothId
          ? ((scale = 0.075),
            (tmpF = Math.random()),
            (x = 113 + tmpF * (tmpA - 205 - 62 * scale)),
            (scale *= 4 * Math.abs(0.46 - tmpF) + 1),
            (tmpF = 412 - 176 * scale),
            (leftBound = 338),
            (rightBound = 413))
          : 4 === boothId &&
            ((scale = 0.15),
            (tmpF = Math.random()),
            (scale *= 4 * Math.abs(0 - tmpF) + 1),
            (x = Math.random() * (tmpA - 62 * scale)),
            (tmpF = 85 * tmpF + 365 - 176 * scale),
            (leftBound = 283),
            (rightBound = 476));
    tmpA = undefined;
    tmpA =
      (3 > boothId && x < leftBound) ||
      (4 === boothId && x < leftBound) ||
      (3 === boothId && x > rightBound)
        ? crowdLeftBitmaps.pickRandom().clone()
        : (3 > boothId && x > rightBound) ||
            (4 === boothId && x > rightBound) ||
            (3 === boothId && x > leftBound)
          ? crowdRightBitmaps.pickRandom().clone()
          : crowdFrontBitmaps.pickRandom().clone();
    tmpA.alpha = 0;
    tmpA.x = x;
    tmpA.y = tmpF;
    tmpA.scaleX = scale;
    tmpA.scaleY = scale;
    return tmpA;
  };
})();
