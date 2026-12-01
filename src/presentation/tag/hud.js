import { runtimeGlobals } from "../../runtime/compatibility.js";
import { MOD_DIR, tagMod } from "./state.js";
import { tmPrettyCash, tmPrettyCashHtml, tmPrettyDelta, tmPrettyDeltaHtml } from "./format.js";
import { applyReviewCircle } from "./review-circle.js";

function installCanvasHud() {
  // Màu nền gradient theo chế độ tối/sáng
  function getBackgroundGradientColors() {
    return TechTycoon.getDataStore("TAGMod").settings["dark-mode"]
      ? ["#363940", "#474b53"]
      : ["#f2f2f2", "#e5eef3"];
  }

  // Màu chữ chính theo chế độ tối/sáng
  function getPrimaryTextColor() {
    return TechTycoon.getDataStore("TAGMod").settings["dark-mode"] ? "#c1cedf" : "#4c5660";
  }

  runtimeGlobals.DESIGN_POINTS_COLOR = "#c22e5e";
  runtimeGlobals.TECHNOLOGY_POINTS_COLOR = "#1c9aa6";
  runtimeGlobals.RESEARCH_POINTS_COLOR = "#0080bf";
  runtimeGlobals.BUGS_COLOR = "#f25721";

  const BUGS_GRADIENT_COLORS = ["#f7941d", "#ed1c24"];
  const DESIGN_GRADIENT_COLORS = ["#f64646", "#951a74"];
  const TECHNOLOGY_GRADIENT_COLORS = ["#1abc9c", "#1e79b0"];
  const RESEARCH_GRADIENT_COLORS = ["#00b1ff", "#004977"];

  // Thanh trạng thái game — vẽ lại giao diện theo theme TAG
  GameStatusBar.prototype.redraw = function () {
    this.width = 300;
    this.textContainerHeight = 86;
    const graphics = this.mainShape.graphics;
    graphics.beginLinearGradientFill(
      getBackgroundGradientColors(),
      [0, 1],
      0,
      0,
      0,
      this.textContainerHeight
    );
    graphics.drawRoundRect(0, 0, this.width, this.textContainerHeight, 9);
    this.mainShape.shadow =
      this.mainShape.shadow || new createjs.Shadow("rgba(0, 0, 0, 0.30)", 0, 3, 7);
    graphics.closePath();
    this.progressBar.y = this.textContainerHeight - 30;
    this.progressBar.x = 35;
    this.progressBar.height = 24;
    this.progressBar.width = 225;
    this.progressBar.color = "#00aeef";
    this.gameName.font = "18pt 'Roboto', sans-serif";
    this.gameName.color = getPrimaryTextColor();
    this.gameDetailText.font = "8pt 'Roboto', sans-serif";
    this.gameDetailText.color = "#8a9398";
    this.gameDetailText.y = this.textContainerHeight - 35;
    this.stateText.font = "10pt 'Roboto', sans-serif";
    this.stateText.shadow = null;
    this.stateText.y = this.textContainerHeight - 13;
    this.stateText.x = this.width / 2;
  };

  GameStatusBar.prototype.startDevelopment = function () {
    createjs.Tween.get(this.designPoints).to({ alpha: 1 }, 400);
    createjs.Tween.get(this.technologyPoints).to({ alpha: 1 }, 400);
    createjs.Tween.get(this.bugs).to({ alpha: 1 }, 400);
    createjs.Tween.get(this.gameName).to({ alpha: 1 }, 400);
    this.stateText.shadow = null;
    this.stateText.color = "DimGray";
    createjs.Tween.get(this.stateText).to({ alpha: 1 }, 400);
    this.gameName.font = "18pt 'Roboto', sans-serif";
    this.gameName.color = getPrimaryTextColor();
    this.gameDetailText.font = "10pt 'Roboto', sans-serif";
    this.gameDetailText.color = "#8a9398";
    this.stateText.font = "10pt 'Roboto', sans-serif";
    this.stateText.shadow = null;
  };

  // Thu nhỏ font tên game khi vượt chiều rộng thanh trạng thái
  GameStatusBar.prototype.updateGameNameText = function (gameNameText) {
    let nameLabel;

    const childIndex = this.children.indexOf(this.gameName);
    this.removeChild(this.gameName);
    let fontSize = 18;
    do {
      let fontStyle = "{0}pt {1}".format(fontSize, "Roboto");
      nameLabel = new createjs.Text(gameNameText, fontStyle, getPrimaryTextColor());
      fontSize -= 2;
    } while (1.1 * nameLabel.getMeasuredWidth() > this.width && 10 < fontSize);
    nameLabel.textAlign = "center";
    nameLabel.textBaseline = "middle";
    nameLabel.lineHeight = nameLabel.getMeasuredLineHeight();
    nameLabel.y = this.textContainerHeight / 4;
    nameLabel.x = 30 + (this.width - 60) / 2;
    nameLabel.maxWidth = this.width - 60;
    this.gameName = nameLabel;
    this.addChildAt(this.gameName, childIndex);
  };

  GameStatusBar.prototype.updateProgress = function (progress, animate, duration) {
    duration || (duration = 400);
    if (progress && !isNaN(progress)) {
      if (animate && 0 < progress) {
        createjs.Tween.get(this.progressBar).to({ progress: progress }, duration);
      } else {
        this.progressBar.progress = progress;
      }
      if (0 === this.progressBar.alpha) {
        createjs.Tween.get(this.progressBar).to({ alpha: 1 }, duration);
        this.stateText.color = "white";
        this.stateText.shadow = new createjs.Shadow("rgba(0, 0, 0, 0.3)", 0, 1, 1);
      }
    } else if (1 === this.progressBar.alpha) {
      createjs.Tween.get(this.progressBar).to({ alpha: 0 }, duration);
      this.stateText.shadow = null;
      this.stateText.color = "DimGray";
    }
  };

  // Hiệu ứng nhấp nháy khi điểm thay đổi
  PointsDisplayVisual.prototype.pulse = function (callback) {
    createjs.Tween.get(this.mainShape)
      .to({ scaleX: 1.2, scaleY: 1.2 }, 100)
      .to({ scaleX: 1, scaleY: 1 }, 100)
      .call(function () {
        callback && callback();
      });
  };

  PointsDisplayVisual.prototype.onTick = function () {
    if (this.isInvalid) {
      this.drawMainShape();
      this.text.y = 36;
      this.text.x = 34;
    }
    if (this.text.text != Math.floor(this.points)) {
      this.text.text = Math.floor(this.points);
      if (SettingsGameplay.isTextCacheEnabled()) {
        this.textIsCached || (this.text.cache(-50, -50, 100, 100), (this.textIsCached = true));
        this.text.updateCache();
      }
    }
    this.isInvalid = false;
  };

  // Vẽ hình tròn điểm (Design/Tech/Research/Bugs) theo loại
  PointsDisplayVisual.prototype.drawMainShape = function () {
    this.size = 55;
    this.mainShape.regX = this.size / 2;
    this.mainShape.regY = this.size / 2;
    let graphics = this.mainShape.graphics;
    if ((graphics.clear(), this.captionText.text == "Bugs".localize())) {
      this.theGradient = BUGS_GRADIENT_COLORS;
      if (10 < "Research".localize().length) {
        this.x -= 20;
      }
    } else if (this.captionText.text == "Design".localize()) {
      this.theGradient = DESIGN_GRADIENT_COLORS;
      this.innerContainer.x = -8;
    } else if (this.captionText.text == "Technology".localize()) {
      this.theGradient = TECHNOLOGY_GRADIENT_COLORS;
    } else if (this.captionText.text == "Research".localize()) {
      this.theGradient = RESEARCH_GRADIENT_COLORS;
      this.innerContainer.x = -18;
      if (10 < "Research".localize().length) {
        this.x += 20;
      }
    } else if (this.captionText.text == "Remaining".localize()) {
      this.theGradient = TECHNOLOGY_GRADIENT_COLORS;
      this.innerContainer.x = -18;
      this.x += this.size / 4;
      this.y += this.size / 4;
    }
    this.removeChild(this.text);
    this.removeChild(this.mainShape);
    this.captionBorder.y = 47;
    this.captionText.color = "white";
    this.captionText.font = "600 9pt 'Roboto', sans-serif";
    this.captionText.x = (this.size + 14) / 2 - this.captionText.getMeasuredWidth() / 2;
    this.captionText.y = 40;
    if (this.outerShape) {
      this.outerShape.graphics.clear();
    } else {
      this.outerShape = new createjs.Shape();
      const outerShapeIndex = this.children.indexOf(this.mainShape);
      this.innerContainer.addChildAt(this.outerShape, outerShapeIndex + 1);
    }
    this.outerShape.graphics.beginLinearGradientFill(
      getBackgroundGradientColors(),
      [0, 1],
      0,
      0,
      0,
      90
    );
    this.outerShape.graphics.drawEllipse(0, 0, this.size + 13.75, this.size + 13.75);
    this.outerShape.shadow =
      this.outerShape.shadow || new createjs.Shadow("rgba(0, 0, 0, 0.30)", 0, 5, 10);
    graphics.beginLinearGradientFill(this.theGradient, [0, 1], 0, 0, 0, 90);
    graphics.drawEllipse(0, 0, this.size, this.size);
    this.mainShape.shadow =
      this.mainShape.shadow || new createjs.Shadow("rgba(0, 0, 0, 0.50)", 0, 1, 2);
    graphics.closePath();
    this.text.font = "600 14pt 'Roboto', sans-serif";
    this.text.color = "white";
    this.mainShape.x = this.size / 2 + 7;
    this.mainShape.y = this.size / 2 + 7;
    const captionBorderWidth = 20 + this.captionText.getMeasuredWidth();
    const captionBorderHeight = 12 + this.captionText.getMeasuredHeight();
    graphics = this.captionBorder.graphics;
    graphics.clear();
    graphics.beginLinearGradientFill(getBackgroundGradientColors(), [0, 1], 0, 0, 0, 90);
    this.captionText.color = getPrimaryTextColor();
    const captionBorderX = this.captionText.x - 10;
    const captionBorderY = this.captionText.y - 6;
    graphics.drawRoundRect(captionBorderX, captionBorderY, captionBorderWidth, captionBorderHeight, 5);
    graphics.closePath();
    this.captionBorder.shadow =
      this.captionBorder.shadow || new createjs.Shadow("rgba(0, 0, 0, 0.50)", 0, 1, 2);
    if (0 === this.captionText.cacheID) {
      this.captionText.y = captionBorderY + 52 + captionBorderHeight / 2;
      if (SettingsGameplay.isTextCacheEnabled()) {
        this.captionText.cache(0, -15, 100, 25);
      }
    }
    this.innerContainer.addChild(this.text);
  };

  // Thanh hype — gradient đỏ-cam
  HypePointsVisual.prototype._redraw = function () {
    this.width = 220;
    this.height = 40;
    this.text.x = this.width / 2;
    this.text.y = this.height / 2 - 2 + 5;
    this.text.font = "13px Roboto";
    const barWidth = this.width;
    const barHeight = this.height;
    const borderGraphics = this.border.graphics;
    borderGraphics.clear();
    borderGraphics.beginLinearGradientFill(["#ed1c24", "#f26522"], [0, 1], 0, 0, 0, 90);
    this.border.shadow = this.border.shadow || new createjs.Shadow("rgba(0, 0, 0, 0.30)", 0, 3, 7);
    borderGraphics.drawRoundRect(0, 0, barWidth, barHeight, 5);
    borderGraphics.closePath();
  };

  ProgressBarVisual.prototype.onTick = function () {
    if (0 != this.alpha) {
      let barWidth = this.width;
      let barHeight = this.height;
      const graphics = this.graphics;
      graphics.clear();
      graphics.beginFill("#8a9398");
      graphics.drawRoundRect(0, 0, barWidth, barHeight, 6);
      graphics.beginFill(this.color);
      let fillOffsetY = 0;
      if (this.isHorizontal) {
        barWidth *= this.progress.clamp(0, 1);
      } else {
        const fillHeight = barHeight * this.progress.clamp(0, 1);
        fillOffsetY = barHeight - fillHeight;
        barHeight = fillHeight;
      }
      graphics.drawRoundRect(0, fillOffsetY, barWidth, barHeight, 6);
      graphics.closePath();
    }
  };

  // Hiệu ứng bay điểm bug khi sửa lỗi
  CharacterOverlay.prototype.spawnBugRemovePoint = function (pointId, unusedArg, duration, delay) {
    delay || (delay = 0);
    const random = new MersenneTwister(pointId);
    const bugShape = new createjs.Shape();
    bugShape.alpha = 0;
    const spawnOrigin = this._getSpawnPointOrigin();
    bugShape.x = spawnOrigin.x + 10 * random.random() * random.randomSign();
    bugShape.y = spawnOrigin.y - 40 + -20 * random.random();
    bugShape.regX = 5;
    bugShape.regY = 5;
    bugShape.scaleX = 0;
    bugShape.scaleY = 0;
    runtimeGlobals.BUGS_COLOR;
    const shapeGraphics = bugShape.graphics;
    shapeGraphics.beginLinearGradientFill(BUGS_GRADIENT_COLORS, [0, 1], 0, 0, 0, 90);
    shapeGraphics.beginStroke("white");
    shapeGraphics.setStrokeStyle(1);
    shapeGraphics.drawCircle(5, 5, 10);
    shapeGraphics.closePath();
    this.addChild(bugShape);
    const overlaySelf = this;
    const fadeDuration = duration / 8;
    const moveDuration = duration / 2;
    const capturedGameId = GameManager.gameId;
    GameManager.increaseSpawnedPoints();
    const tweens = [];
    const overlayRef = this;
    tweens.push(
      createjs.Tween.get(bugShape)
        .wait(delay)
        .to({ y: spawnOrigin.y - 80 - 60 * random.random() }, moveDuration, createjs.Ease.backIn)
        .call(function () {
          if (capturedGameId == GameManager.gameId) {
            GameManager.decreaseBugs(1);
            VisualsManager.updatePoints();
            if (1 == GameManager.company.flags.currentZone) {
              Sound.playSoundOnce("bugDecrease", 0.2);
            }
            overlayRef.character.removeSpawnedPoint(pointId);
            GameManager.decreaseSpawnedPoints();
            VisualsManager.pulsePointsDisplay("br");
          }
        })
    );
    tweens.push(
      createjs.Tween.get(bugShape)
        .wait(delay)
        .to({ alpha: 1 }, fadeDuration)
        .wait(moveDuration - 2 * fadeDuration)
        .to({ alpha: 0 }, fadeDuration)
        .call(function () {
          overlaySelf.removeChild(bugShape);
        })
    );
    tweens.push(
      createjs.Tween.get(bugShape)
        .wait(delay)
        .to({ scaleX: 1, scaleY: 1 }, 2 * fadeDuration, createjs.Ease.backOut)
    );
    return tweens;
  };

  // Hiệu ứng bay điểm (design/tech/research/bug) về thanh điểm
  CharacterOverlay.prototype.spawnPoint = function (pointId, pointType, duration, delay) {
    let pointContainer;

    if (
      (delay || (delay = 0),
      this.spawnPointVisuals && this.spawnPointVisuals.gameId == GameManager.gameId)
    ) {
      if (GameFlags.GROUP_POINTS && pointType in this.spawnPointVisuals) {
        if ((pointContainer = this.spawnPointVisuals[pointType])) {
          pointContainer.weight++;
          const currentScaleX = pointContainer.targetScaleX;
          const currentScaleY = pointContainer.targetScaleY;
          pointContainer.targetScaleX = Math.min(2, currentScaleX + 0.2);
          pointContainer.targetScaleY = Math.min(2, currentScaleY + 0.2);
          const scaleTween = createjs.Tween.get(pointContainer);
          if (
            ((scaleTween.isScaleTween = true),
            scaleTween
              .set({ scaleX: currentScaleX, scaleY: currentScaleY })
              .to({ scaleX: pointContainer.targetScaleX, scaleY: pointContainer.targetScaleY }, 100),
            pointContainer.ids.push(pointId),
            !pointContainer.textShape)
          ) {
            pointContainer.textShape = new createjs.Text(
              pointContainer.weight,
              "10pt {0}".format("Roboto"),
              "white"
            );
            pointContainer.textShape.textAlign = "center";
            pointContainer.textShape.textBaseline = "middle";
            pointContainer.textShape.x = 5;
            pointContainer.textShape.y = 6;
            pointContainer.addChild(pointContainer.textShape);
          }
          pointContainer.textShape.text = pointContainer.weight;
          GameManager.increaseSpawnedPoints();
          return [scaleTween];
        }
      }
    } else {
      this.spawnPointVisuals = { gameId: GameManager.gameId };
    }
    const random = new MersenneTwister(pointId);
    pointContainer = new createjs.Container();
    pointContainer.alpha = 0;
    const spawnOrigin = this._getSpawnPointOrigin();
    spawnOrigin.x += this.x;
    spawnOrigin.y += this.y;
    pointContainer.x = spawnOrigin.x + 10 * random.random() * random.randomSign();
    pointContainer.y = spawnOrigin.y + -20 * random.random();
    pointContainer.regX = 5;
    pointContainer.regY = 5;
    pointContainer.scaleX = 0;
    pointContainer.scaleY = 0;
    pointContainer.targetScaleX = 1;
    pointContainer.targetScaleY = 1;
    const pointColor =
      "t" === pointType || "e" === pointType
        ? runtimeGlobals.TECHNOLOGY_POINTS_COLOR
        : "d" === pointType
          ? runtimeGlobals.DESIGN_POINTS_COLOR
          : "b" === pointType
            ? runtimeGlobals.BUGS_COLOR
            : runtimeGlobals.RESEARCH_POINTS_COLOR;
    if (1 == GameManager.company.flags.currentZone) {
      Sound.playSpawnSound(pointType);
    }
    const circleShape = new createjs.Shape();
    pointContainer.addChild(circleShape);
    const shapeGraphics = circleShape.graphics;
    let gradientColors = [];
    switch (pointColor) {
      case runtimeGlobals.DESIGN_POINTS_COLOR:
        gradientColors = DESIGN_GRADIENT_COLORS;
        break;
      case runtimeGlobals.TECHNOLOGY_POINTS_COLOR:
        gradientColors = TECHNOLOGY_GRADIENT_COLORS;
        break;
      case runtimeGlobals.RESEARCH_POINTS_COLOR:
        gradientColors = RESEARCH_GRADIENT_COLORS;
        break;
      case runtimeGlobals.BUGS_COLOR:
        gradientColors = BUGS_GRADIENT_COLORS;
        break;
      default:
        gradientColors = TECHNOLOGY_GRADIENT_COLORS;
    }
    shapeGraphics.beginLinearGradientFill(gradientColors, [0, 1], 0, 0, 0, 90);
    shapeGraphics.beginStroke("white");
    shapeGraphics.setStrokeStyle(1);
    shapeGraphics.drawCircle(5, 5, 10);
    shapeGraphics.closePath();
    CanvasManager.characterStage.addChild(pointContainer);
    pointContainer.weight = 1;
    pointContainer.ids = [pointId];
    this.spawnPointVisuals[pointType] = pointContainer;
    const characterStage = CanvasManager.characterStage;
    const targetPosition = VisualsManager.getGlobalLocationOfPointsDisplay(pointType);
    const fadeDuration = duration / 8;
    const moveDuration = duration / 2;
    const capturedGameId = GameManager.gameId;
    GameManager.increaseSpawnedPoints();
    const tweens = [];
    const overlayRef = this;
    tweens.push(
      createjs.Tween.get(pointContainer)
        .wait(delay)
        .to({ y: spawnOrigin.y - 80 - 20 * random.random() }, moveDuration, createjs.Ease.backOut)
        .call(function () {
          delete overlayRef.spawnPointVisuals[pointType];
        })
        .to({ x: targetPosition.x, y: targetPosition.y }, duration - moveDuration, createjs.Ease.quadIn)
        .call(function () {
          if (capturedGameId == GameManager.gameId) {
            const pointWeight = pointContainer.weight;
            VisualsManager.pulsePointsDisplay(pointType);
            if ("t" === pointType) {
              if (GameManager.company.currentGame) {
                GameManager.company.currentGame.technologyPoints += pointWeight;
              } else if (GameManager.currentContract) {
                GameManager.currentContract.visualTRemaining -= pointWeight;
              }
            } else if ("d" === pointType) {
              if (GameManager.company.currentGame) {
                GameManager.company.currentGame.designPoints += pointWeight;
              } else if (GameManager.currentContract) {
                GameManager.currentContract.visualDRemaining -= pointWeight;
              }
            } else if ("r" === pointType) {
              GameManager.company.researchPoints += pointWeight;
            } else if ("e" === pointType) {
              GameManager.increaseDisplayEnginePoints(overlayRef.character, pointWeight);
            } else if ("b" === pointType && GameManager.company.currentGame) {
              GameManager.company.currentGame.bugs += pointWeight;
            }
            if (1 == GameManager.company.flags.currentZone) {
              Sound.playSpawnSound(pointType, true);
            }
            VisualsManager.updatePoints();
            for (let loopIndex = 0; loopIndex < pointContainer.ids.length; loopIndex++) {
              let spawnedPointId = pointContainer.ids[loopIndex];
              overlayRef.character.removeSpawnedPoint(spawnedPointId);
              GameManager.decreaseSpawnedPoints();
            }
            if (
              "r" != pointType &&
              GameManager.currentFeature &&
              "preparation" != GameManager.currentFeature.id
            ) {
              Tutorial.gamePoints();
            }
          }
        })
    );
    tweens.push(
      createjs.Tween.get(pointContainer)
        .wait(delay)
        .to({ alpha: 1 }, fadeDuration)
        .wait(duration - 2 * fadeDuration)
        .to({ alpha: 0 }, fadeDuration)
        .call(function () {
          characterStage.removeChild(pointContainer);
        })
    );
    tweens.push(
      createjs.Tween.get(pointContainer)
        .wait(delay)
        .to({ scaleX: 1, scaleY: 1 }, 2 * fadeDuration, createjs.Ease.backOut)
    );
    return tweens;
  };
}

function installStatusBar() {
  let trendContainer;

  // Thanh trạng thái dưới cùng — ngày, fans, tiền, thu/chi
  $("body").append(
    (
      '<div id="tagBottomBar"> <div class="tagStatusBarItem"> <div class="tagTimeFans"><div class="tagTimeAll"><img class="timeIcon" src="' +
      MOD_DIR +
      'Img/SVG/tag-clock.svg" width="28px"/><div id="tagDate">Y1 M1 W1</div><div class="tm-weekly-ticks"></div></div><div class="tagFansAll"><img class="fansIcon" src="' +
      MOD_DIR +
      'Img/SVG/tag-fansIcon.svg" width="28px"/><div id="tagFans"><div class="tm-fans-text">5328</div></div></div></div> </div> <div class="tagStatusBarItem"> <div class="tagMoneyAll"><div class="creditsIcon">Cr.</div><div id="tagMoney"><div class="tm-money-text">800M</div></div></div> <div class="tagIncomeAll"><img src="' +
      MOD_DIR +
      'Img/SVG/tag-moneyGain.svg" class="profitIcon"/><div id="tagIncome">800M</div></div> <div class="tagLossAll"><img src="' +
      MOD_DIR +
      'Img/SVG/tag-moneyLoss.svg" class="profitIcon"/><div id="tagLoss">800M</div></div> </div> <div class="tagStatusBarItem tagInfoStatsButt tm-icon tm-icon-levels tm-icon-lg" onclick="tagMod.showInfoStats()"><span>{0}</span></div> <div class="tagStatusBarItem tagStaffButt tm-icon tm-icon-people tm-icon-lg" onclick="UI.showStaffList()"><span>{1}</span></div></div>'
    ).format("Info & Stats".localize(), "Staff".localize())
  );
  $("#speedIndicator").detach().appendTo("#tagBottomBar .tagTimeAll");
  $("#statusBar").remove();

  const updateFansDisplay = function (fans) {
    const fansText = UI.getShortNumberString(fans);
    $("#tagFans .tm-fans-text").text(fansText);
  };

  const updateMoneyDisplay = function (cash) {
    let moneyText;
    if (1e6 <= Math.abs(cash)) {
      moneyText = "{0}M".localize().format(UI.getLongNumberString(Math.roundToDecimals(cash / 1e6, 1)));
    } else {
      const cashLocale = "{0}".localize().format(cash.toLocaleString());
      moneyText = cashLocale.substr(0, cashLocale.length - 3);
    }
    $("#tagMoney .tm-money-text").text(moneyText);
  };

  const updateIncomeDisplay = function (revenue) {
    $("#tagIncome").text(UI.getShortNumberString(revenue));
  };

  const updateLossDisplay = function (cost) {
    $("#tagLoss").text(UI.getShortNumberString(cost));
  };

  const lastValues = {};

  function updateIfChanged(source, key, updater) {
    if (lastValues[key] != source[key]) {
      updater(source[key]);
      lastValues[key] = source[key];
    }
  }

  // Hiệu ứng delta (+/-) khi giá trị thay đổi
  function showHudDelta(container, delta, unusedArg) {
    let colorClass = "green";
    if (delta < 0) {
      colorClass = "red";
    }
    container.append(
      '<div class="tm-hud-delta ' +
        colorClass +
        '">' +
        (0 < delta ? "+" : "") +
        UI.getShortNumberString(delta) +
        "</div>"
    );
    const deltaElement = container.find(".tm-hud-delta");
    setTimeout(function () {
      deltaElement.addClass("tm-hud-delta-end-pos");
    }, 0);
    setTimeout(function () {
      deltaElement.remove();
    }, 3e3);
  }

  UI.updateStatusBar = function (companyUpdate) {
    let updateData;
    let cashDelta;
    let company;
    if (companyUpdate) {
      cashDelta = (updateData = companyUpdate).cashLog.sum(function (entry) {
        return entry.amount;
      });
      if (0 != cashDelta) {
        showHudDelta($("#tagMoney"), cashDelta, 0);
      }
      if (
        5e3 <
        Math.abs(
          updateData.cashLog.sum(function (entry) {
            return entry.amount;
          })
        )
      ) {
        Sound.playSoundOnce("cash", 0.2);
      }
      updateData.cashLog.length = 0;
      if (updateData.fansChange) {
        showHudDelta($("#tagFans"), updateData.fansChange, 0);
        updateData.fans += updateData.fansChange;
        updateData.fansChange = 0;
      }
      updateIfChanged(companyUpdate, "cash", updateMoneyDisplay);
      if (null == companyUpdate.tmMonthlyRevenue) {
        companyUpdate.tmMonthlyRevenue = tagMod.queryStatMonth("revenue");
        companyUpdate.tmMonthlyCost = tagMod.queryStatMonth("cost");
      }
      updateIfChanged(companyUpdate, "tmMonthlyRevenue", updateIncomeDisplay);
      updateIfChanged(companyUpdate, "tmMonthlyCost", updateLossDisplay);
      const currentDate = companyUpdate.getCurrentDate();
      if (null == lastValues.date || lastValues.date != tagMod.dateToInt(currentDate)) {
        lastValues.date = tagMod.dateToInt(currentDate);
        const dateText = "Y{0} M{1} W{2}"
          .localize("date display")
          .format(currentDate.year, currentDate.month, currentDate.week);
        $("#tagDate").text(dateText);
      }
      updateIfChanged(companyUpdate, "fans", updateFansDisplay);
      UI.updateGameSpeedIndicator();
      company = companyUpdate;
      trendContainer || (trendContainer = $("#trendContainer"));
      if (company && company.flags.trends) {
        if (trendContainer.trend != company.flags.trends.currentTrend) {
          trendContainer.trend = company.flags.trends.currentTrend;
        }
        if (trendContainer.trend && trendContainer.trend.label) {
          trendContainer.text(trendContainer.trend.label).addClass("statusBar").show();
        } else {
          trendContainer.removeClass("statusBar").hide();
        }
      } else {
        trendContainer.hide();
      }
    }
  };

  // Cập nhật chấm tick theo tuần trong tháng
  GameManager.addTickListener(function () {
    if (null != GameManager.company) {
      const tickCount = (Math.floor(4 * GameManager.company.currentWeek) % 4) + 1;
      if (lastValues.nTicks !== tickCount) {
        const ticksContainer = $(".tm-weekly-ticks");
        ticksContainer.empty();
        for (let tickIndex = 0; tickIndex < tickCount; tickIndex++) {
          ticksContainer.append('<div class="tm-weekly-ticks-tick"></div>');
        }
        lastValues.nTicks = tickCount;
      }
    }
  }, true);
}

function installSalesCards() {
  let salesCards = [];
  const salesTweens = [];
  const salesChartWidth = 207;
  const salesChartHeight = 100;
  const maxSalesBars = 40;

  // Biểu đồ doanh số của TAG thay card bán game mặc định, nhưng giữ chữ ký hàm của core.
  UI.addSalesCard = function (
    id,
    title,
    currentSalesCash,
    totalSalesCash,
    unitsSold,
    currentSalesRank,
    salesCashLog,
    nextSalesCash,
    unitPrice,
    nextMaintenance,
    maintenanceLog,
    royaltyRate
  ) {
    if (currentSalesCash < totalSalesCash && currentSalesCash > 0 && salesCashLog.length === 0) {
      salesCashLog.push(currentSalesCash);
    }

    if (salesCashLog.length === 1) {
      addFirstSalesBar(
        id,
        title,
        currentSalesRank,
        unitsSold,
        nextSalesCash,
        unitPrice,
        nextMaintenance,
        royaltyRate
      );
    } else if (salesCashLog.length > 1) {
      rebuildSalesCard(id, title, currentSalesRank, unitsSold, salesCashLog, unitPrice, maintenanceLog);
    }
  };

  function createSalesCard(id, title, currentSalesRank, unitsSold) {
    const container = $("#gameSalesContainer");
    const card = $("#gameSalesCardTemplate").clone();
    card.removeAttr("id");
    card.rankElement = card.find(".gameSalesRankLabel");
    card.unitsElement = card.find(".gameSalesUnitsLabel");
    card.find(".gameNameLabel").text(title);
    updateSalesCardLabels(card, currentSalesRank, unitsSold, {
      currentRankText: "",
      currentUnitsText: "",
    });
    container.append(card);

    const canvas = card.find(".gameSalesCardCanvas");
    const stage = new createjs.Stage(canvas[0]);
    stage.canvas.height = salesChartHeight;
    stage.canvas.width = salesChartWidth;
    card.on("click", function (event) {
      UI.salesContainerClick(event, id);
    });

    return {
      id: id,
      stage: stage,
      card: card,
      currentSalesRank: currentSalesRank,
      unitsSold: unitsSold,
      shapes: [],
      maintenanceShapes: [],
    };
  }

  function addFirstSalesBar(
    id,
    title,
    currentSalesRank,
    unitsSold,
    nextSalesCash,
    unitPrice,
    nextMaintenance,
    royaltyRate
  ) {
    const salesCard = createSalesCard(id, title, currentSalesRank, unitsSold);
    const salesShape = createSalesShape(unitPrice != Sales.consoleUnitPrice);
    salesCard.stage.addChild(salesShape);
    salesShape.y = salesChartHeight;
    salesShape.width = salesChartWidth;
    salesCard.shapes = [salesShape];
    salesCards.push(salesCard);

    const weekRemainder =
      1 - (GameManager.company.currentWeek - Math.floor(GameManager.company.currentWeek));
    salesTweens.push(
      createjs.Tween.get(salesShape).to({ y: 0, height: salesChartHeight }, 7500 * weekRemainder)
    );

    let projectedUnitsSold = unitsSold;
    if (nextSalesCash) {
      projectedUnitsSold = royaltyRate
        ? unitsSold + nextSalesCash / royaltyRate / unitPrice
        : unitsSold + nextSalesCash / unitPrice;
    }
    salesTweens.push(
      createjs.Tween.get(salesCard).wait(500).to({ unitsSold: projectedUnitsSold }, 7500)
    );

    if (nextMaintenance) {
      const maintenanceShape = createSalesShape("maintenance");
      const maintenanceRatio = nextMaintenance / unitPrice / projectedUnitsSold;
      salesCard.stage.addChild(maintenanceShape);
      maintenanceShape.y = salesChartHeight;
      maintenanceShape.width = salesChartWidth;
      salesCard.maintenanceShapes = [maintenanceShape];
      salesTweens.push(
        createjs.Tween.get(maintenanceShape).to(
          {
            y: salesChartHeight - salesChartHeight * maintenanceRatio,
            height: salesChartHeight * maintenanceRatio,
          },
          7500
        )
      );
    }
  }

  function rebuildSalesCard(
    id,
    title,
    currentSalesRank,
    unitsSold,
    salesCashLog,
    unitPrice,
    maintenanceLog
  ) {
    trimInitialSalesLog(salesCashLog, maintenanceLog);

    const salesCard = createSalesCard(id, title, currentSalesRank, unitsSold);
    const maxSalesCash =
      salesCashLog.max(function (value) {
        return value;
      }) || 1;
    const barCount = salesCashLog.length;
    const salesShapes = [];

    for (let index = 0; index < barCount; index++) {
      let salesShape = createSalesShape(unitPrice != Sales.consoleUnitPrice);
      let salesHeight = salesChartHeight * (salesCashLog[index] / maxSalesCash);
      configureSalesBar(salesShape, index, barCount, salesHeight);
      salesShapes.push(salesShape);

      if (maintenanceLog) {
        let maintenanceShape = createSalesShape("maintenance");
        let maintenanceHeight = salesChartHeight * (maintenanceLog[index] / unitPrice / maxSalesCash);
        configureSalesBar(maintenanceShape, index, barCount, maintenanceHeight);
        salesCard.maintenanceShapes.push(maintenanceShape);
        addLayeredSalesBars(
          salesCard.stage,
          salesShape,
          maintenanceShape,
          salesCashLog[index],
          maintenanceLog[index]
        );
      } else {
        salesCard.stage.addChild(salesShape);
      }
    }

    salesCard.stage.update();
    salesCard.shapes = salesShapes;
    salesCards.push(salesCard);
  }

  function trimInitialSalesLog(salesCashLog, maintenanceLog) {
    if (salesCashLog.length < maxSalesBars) return;

    salesCashLog.splice(0, 1);
    if (maintenanceLog) {
      maintenanceLog.splice(0, 1);
    }
  }

  function createSalesShape(type) {
    const shape = new createjs.Shape();
    shape.alpha = 1;
    shape.x = 0;

    const graphics = shape.graphics;
    if (type === "maintenance") {
      graphics.beginLinearGradientFill(["#e74c3c", "#ab3226"], [0, 1], 0, 0, 0, 90);
    } else if (type) {
      graphics.beginLinearGradientFill(["#57d68d", "#27ae60"], [0, 1], 0, 0, 0, 90);
    } else {
      graphics.beginLinearGradientFill(["#1abc9c", "#5cace2"], [0, 1], 0, 0, 0, 90);
    }

    graphics.drawRect(0, 0, salesChartWidth, salesChartHeight);
    graphics.closePath();
    return shape;
  }

  function configureSalesBar(shape, index, barCount, barHeight) {
    shape.scaleX = 1 / barCount - 0.01;
    shape.x = (salesChartWidth / barCount) * index;
    shape.y = salesChartHeight - barHeight;
    shape.scaleY = barHeight / salesChartHeight;
  }

  function addLayeredSalesBars(stage, salesShape, maintenanceShape, salesValue, maintenanceValue) {
    if (salesValue > maintenanceValue) {
      stage.addChild(salesShape);
      stage.addChild(maintenanceShape);
    } else {
      stage.addChild(maintenanceShape);
      stage.addChild(salesShape);
    }
  }

  function updateSalesCardLabels(card, currentSalesRank, unitsSold, cachedText) {
    let rankText = "";
    if (currentSalesRank > 0) {
      rankText = "Rank: ".localize() + currentSalesRank;
    }

    const unitsText = "Units: ".localize() + UI.getShortNumberString(Math.floor(unitsSold));
    if (cachedText.currentRankText != rankText) {
      card.rankElement.text(rankText);
      cachedText.currentRankText = rankText;
    }
    if (cachedText.currentUnitsText != unitsText) {
      card.unitsElement.text(unitsText);
      cachedText.currentUnitsText = unitsText;
    }
  }

  UI.updateSalesCard = function (
    id,
    unitsSold,
    nextSalesCash,
    salesCashLog,
    unitPrice,
    currentSalesRank,
    nextMaintenance,
    maintenanceLog,
    royaltyRate
  ) {
    if (nextSalesCash === undefined) {
      nextSalesCash = 0;
    }

    const salesCard = salesCards.first(function (card) {
      return card.id === id;
    });
    if (!salesCard) return;

    salesCard.currentSalesRank = currentSalesRank;
    trimUpdatedSalesLog(salesCard, salesCashLog, maintenanceLog);

    const stage = salesCard.stage;
    const maxSalesCash =
      salesCashLog.max(function (value) {
        return value;
      }) || 1;
    const barCount = salesCashLog.length;
    const barWidth = salesChartWidth / barCount;
    const isGameSales = unitPrice != Sales.consoleUnitPrice;
    const barScaleX = 1 / barCount - 0.01;

    for (let index = 0; index < salesCard.shapes.length; index++) {
      let salesHeight = salesChartHeight * (salesCashLog[index] / maxSalesCash);
      salesTweens.push(
        createjs.Tween.get(salesCard.shapes[index]).to(
          {
            scaleX: barScaleX,
            x: (salesChartWidth / barCount) * index,
            y: salesChartHeight - salesHeight,
            scaleY: salesHeight / salesChartHeight,
          },
          500
        )
      );
    }

    const newSalesShape = createSalesShape(isGameSales);
    newSalesShape.y = salesChartHeight;
    newSalesShape.x = salesChartWidth - barWidth;
    newSalesShape.scaleX = barScaleX;
    salesCard.shapes.push(newSalesShape);

    const newSalesHeight = salesChartHeight * (salesCashLog.last() / maxSalesCash);
    salesTweens.push(
      createjs.Tween.get(newSalesShape)
        .wait(500)
        .to(
          {
            y: salesChartHeight - newSalesHeight,
            scaleY: newSalesHeight / salesChartHeight,
          },
          7500
        )
    );

    royaltyRate || (royaltyRate = 1);
    salesTweens.push(
      createjs.Tween.get(salesCard)
        .wait(500)
        .to(
          {
            unitsSold: unitsSold + nextSalesCash / royaltyRate / unitPrice,
          },
          7500
        )
    );

    if (maintenanceLog) {
      updateMaintenanceSalesBars(salesCard, maintenanceLog, maxSalesCash, barCount, barScaleX);
      addNewMaintenanceSalesBar(
        stage,
        salesCard,
        newSalesShape,
        salesCashLog,
        maintenanceLog,
        maxSalesCash,
        barWidth,
        barScaleX
      );
    } else {
      stage.addChild(newSalesShape);
    }
  };

  function trimUpdatedSalesLog(salesCard, salesCashLog, maintenanceLog) {
    if (salesCashLog.length < maxSalesBars) return;

    salesCard.stage.removeChild(salesCard.shapes[0]);
    salesCard.shapes.remove(salesCard.shapes[0]);
    salesCashLog.splice(0, 1);

    if (maintenanceLog) {
      salesCard.stage.removeChild(salesCard.maintenanceShapes[0]);
      salesCard.maintenanceShapes.remove(salesCard.maintenanceShapes[0]);
      maintenanceLog.splice(0, 1);
    }
  }

  function updateMaintenanceSalesBars(salesCard, maintenanceLog, maxSalesCash, barCount, barScaleX) {
    for (let index = 0; index < salesCard.maintenanceShapes.length; index++) {
      let maintenanceHeight = salesChartHeight * (maintenanceLog[index] / maxSalesCash);
      salesTweens.push(
        createjs.Tween.get(salesCard.maintenanceShapes[index]).to(
          {
            scaleX: barScaleX,
            x: (salesChartWidth / barCount) * index,
            y: salesChartHeight - maintenanceHeight,
            scaleY: maintenanceHeight / salesChartHeight,
          },
          500
        )
      );
    }
  }

  function addNewMaintenanceSalesBar(
    stage,
    salesCard,
    newSalesShape,
    salesCashLog,
    maintenanceLog,
    maxSalesCash,
    barWidth,
    barScaleX
  ) {
    const maintenanceShape = createSalesShape("maintenance");
    maintenanceShape.y = salesChartHeight;
    maintenanceShape.x = salesChartWidth - barWidth;
    maintenanceShape.scaleX = barScaleX;

    addLayeredSalesBars(
      stage,
      newSalesShape,
      maintenanceShape,
      salesCashLog.last(),
      maintenanceLog.last()
    );
    salesCard.maintenanceShapes.push(maintenanceShape);

    const maintenanceHeight = salesChartHeight * (maintenanceLog.last() / maxSalesCash);
    salesTweens.push(
      createjs.Tween.get(maintenanceShape)
        .wait(500)
        .to(
          {
            y: salesChartHeight - maintenanceHeight,
            scaleY: maintenanceHeight / salesChartHeight,
          },
          7500
        )
    );
  }

  UI.clearSalesCards = function () {
    salesCards.forEach((card) => {
      UI.removeSalesCard(card.id, false);
    });
    $("#gameSalesContainer").empty();
    salesCards = [];
  };

  UI.removeSalesCard = function (id, animate) {
    const salesCard = salesCards.first(function (card) {
      return card.id === id;
    });
    if (salesCard) {
      salesCard.card.off("click");
      salesCard.card.slideUp("slow", function () {
        $(this).remove();
      });
      salesCards.remove(salesCard);
    }
  };

  GameManager.addTickListener(function (delta, isPaused) {
    let index;

    if (!salesTweens || salesTweens.length === 0 || isPaused) return;

    for (index = 0; index < salesTweens.length; index++) {
      salesTweens[index].tick(delta, false);
    }

    for (index = 0; index < salesCards.length; index++) {
      salesCards[index].stage.update();
      updateSalesCardLabels(
        salesCards[index].card,
        salesCards[index].currentSalesRank,
        salesCards[index].unitsSold,
        salesCards[index]
      );
    }
  }, true);

  const enhancedSalesCards = [];

  function getEnhancedSalesCard(id) {
    const card = enhancedSalesCards.find((item) => {
      return item.id == id;
    });
    return card ? card.$card : null;
  }

  function getGameOrConsoleById(id) {
    let product = GameManager.company.gameLog.find((game) => {
      return game.id == id;
    });
    if (product == null) {
      product = GameManager.company.licencedPlatforms.find((platform) => {
        return platform.isCustom === true && platform.id == id;
      });
    }
    return product;
  }

  function clearEnhancedSalesCardInterval(id) {
    const card = enhancedSalesCards.find((item) => {
      return item.id == id;
    });
    if (card != null) {
      clearInterval(card.updateInterval);
    }
  }

  function refreshEnhancedSalesCard(id) {
    const product = getGameOrConsoleById(id);
    const card = getEnhancedSalesCard(id);
    if (product == null || card == null) {
      clearEnhancedSalesCardInterval(id);
      return;
    }

    const revenue = product.revenue || product.currentSalesCash || 0;
    const costs = product.costs || tagMod.getConsoleCost(product) || 0;
    const profit = revenue - costs;

    if (product.reviews != null) {
      const averageScore = product.reviews.average(function (review) {
        return review.score;
      });
      card.find(".tm-sales-card-rating .tagReviewRatingNum").text(averageScore);
      applyReviewCircle(card.find(".tm-sales-card-rating .tagReviewAverageScore"), averageScore, true);
    } else {
      card.find(".tm-sales-card-rating").html('<img src="' + product.iconUri + '" />');
    }

    if (product.topic != null) {
      card.find(".tm-sales-card-subtitle").text(tagMod.getGameTopicGenreString(product));
    } else {
      card.find(".tm-sales-card-subtitle").text(tagMod.getConsoleGenerationString(product));
    }

    card.find(".tm-sales-card-item-profit .tm-sales-card-item-value").html(tmPrettyCashHtml(profit));
    card.find(".tm-sales-card-item-revenue .tm-sales-card-item-value").html(tmPrettyCash(revenue));
    card.find(".tm-sales-card-item-cost .tm-sales-card-item-value").html(tmPrettyCashHtml(costs, true));

    if (product.fansChanged != null) {
      card.find(".tm-sales-card-item-fans").show();
      card
        .find(".tm-sales-card-item-fans .tm-sales-card-item-value")
        .html(tmPrettyDeltaHtml(product.fansChanged));
    } else {
      card.find(".tm-sales-card-item-fans").hide();
    }

    if (product.hypePoints != null) {
      card.find(".tm-sales-card-item-hype").show();
      card
        .find(".tm-sales-card-item-hype .tm-sales-card-item-value")
        .html('<span class="yellow">' + tmPrettyDelta(Math.floor(product.hypePoints)) + "</span>");
    } else {
      card.find(".tm-sales-card-item-hype").hide();
    }

    refreshGenerateReportButton(id);
  }

  function refreshGenerateReportButton(id) {
    const product = getGameOrConsoleById(id);
    if (product != null) {
      const card = getEnhancedSalesCard(id);
      const hasAvailableStaff = GameManager.company.staff.find(tagMod.staffAvailableToWork) != null;
      const reportButton = card.find(".btn-generate-report");

      if (product.canDoPostMortem != null && product.canDoPostMortem()) {
        if (hasAvailableStaff) {
          reportButton.removeClass("disabledButton");
        } else if (!reportButton.hasClass("disabledButton")) {
          reportButton.addClass("disabledButton");
        }
      } else {
        reportButton.remove();
      }
    } else {
      clearEnhancedSalesCardInterval(id);
    }
  }

  const baseAddSalesCard = UI.addSalesCard;
  const baseUpdateSalesCard = UI.updateSalesCard;
  const baseRemoveSalesCard = UI.removeSalesCard;

  // Phần mở rộng hiển thị lợi nhuận, chi phí, hype và nút tạo báo cáo trên card bán game.
  UI.addSalesCard = function () {
    baseAddSalesCard.apply(UI, arguments);

    const id = arguments[0];
    const salesCashLog = arguments[6];
    if (salesCashLog.length === 0) return;

    const cards = $("#gameSalesContainer .gameSalesCard");
    if (cards.length === 0) return;

    const card = cards.slice(cards.length - 1);
    removeEnhancedSalesCard(id);
    enhancedSalesCards.push({
      id: id,
      $card: card,
      updateInterval: setInterval(function () {
        refreshGenerateReportButton(id);
      }, 1000),
    });

    card
      .find(".gameNameLabel")
      .before(
        '<div class="tm-sales-card-rating"><div class="tagReviewAverageScore"><div class="tagReviewCircleOuter"><div class="tagReviewRatingTrack"><div class="tagReviewRatingNum">0</div><div class="tagReviewRating"></div></div></div></div></div>'
      )
      .after('<div class="tm-sales-card-subtitle"></div>');
    card.append(createSalesCardItem("profit", "Profit".localize()));
    card.append(createSalesCardItem("revenue", "Revenue".localize()));
    card.append(createSalesCardItem("cost", "Cost to Make".localize()));
    card.append(createSalesCardItem("fans", "Fans Gained".localize()));
    card.append(createSalesCardItem("hype", "Hype".localize()));
    card.append(
      '<div class="tm-sales-card-actions"><button type="button" class="btn-tm-action btn-tm-action-primary btn-generate-report tag-glyph-action tag-glyph-report" data-id="' +
        id +
        '">{0}</button></div>'.format("Generate Report".localize())
    );

    const product = getGameOrConsoleById(id);
    if (product != null && product.developmentCosts != null) {
      product._tmIsConsole = true;
      card.addClass("tm-sales-card-console");
      $(".hwCard .projectStatusContainer").after(card);
    }

    card.on(
      "click",
      ".gameNameLabel, .tm-sales-card-rating, .tm-sales-card-subtitle",
      function (event) {
        event.stopPropagation();
        card.toggleClass("tm-closed");
      }
    );
    refreshEnhancedSalesCard(id);
  };

  function createSalesCardItem(type, label) {
    return (
      '<div class="tm-sales-card-item tm-sales-card-item-' +
      type +
      '">' +
      '<div class="tm-sales-card-item-label">' +
      label +
      ":</div>" +
      '<div class="tm-sales-card-item-value"></div>' +
      "</div>"
    );
  }

  UI.updateSalesCard = function () {
    baseUpdateSalesCard.apply(UI, arguments);
    refreshEnhancedSalesCard(arguments[0]);
  };

  UI.removeSalesCard = function () {
    const id = arguments[0];
    baseRemoveSalesCard.apply(UI, arguments);
    removeEnhancedSalesCard(id);
  };

  function removeEnhancedSalesCard(id) {
    for (let index = 0; index < enhancedSalesCards.length; index++) {
      if (enhancedSalesCards[index].id == id) {
        clearInterval(enhancedSalesCards[index].updateInterval);
        enhancedSalesCards.splice(index, 1);
        break;
      }
    }
  }

  $("body").on("click", ".btn-generate-report", function (event) {
    const button = $(event.currentTarget);
    if (GameManager.company.staff.find(tagMod.staffAvailableToWork) == null) {
      button.addClass("disabledButton");
    }
    if (button.hasClass("disabledButton")) return;

    const product = getGameOrConsoleById(button.data("id"));
    if (product == null) return;

    $("#gameHistoryDialog").dialog("close");
    Sound.click();
    startGameReport(product, function () {
      button.remove();
    });
  });

  function startGameReport(game, callback) {
    function selectStaff(staffMember) {
      GameManager.flags.selectedGameId = game.id;
      GameManager.uiSettings.selectedChar = staffMember.id;
      staffMember.flags.postMortemGameId = game.id;

      const training = Training.postMortem;
      training.duration = training.baseDuration * General.getGameSizeDurationFactor(game.gameSize);
      GameManager.research(training, "training");
      GameManager.resume(true);
      callback && callback();
    }

    if (GameManager.company.staff.length == 1) {
      selectStaff(GameManager.company.staff[0]);
    } else {
      UI.showStaffList({
        title: "Select Staff".localize(),
        acceptCallback: selectStaff,
        acceptLabel: "Select".localize(),
        staffAvailable: tagMod.staffAvailableToWork,
      });
    }
  }

  tagMod.patch(
    UI,
    "salesContainerClick",
    function (event, id) {
      event.screenX = event.clientX;
      event.screenY = event.clientY;
    },
    function () {}
  );
}

function installProjectCards() {
  // Đổi icon RnD sang bộ ảnh của TAG Mod
  tagMod.patch(VisualsManager, "updateProjectStatusCards", function () {
    const projectIcon = $(".rndCard").find(".projectIcon");
    let iconSrc = projectIcon.attr("src");
    iconSrc = iconSrc.substr(iconSrc.lastIndexOf("/") + 1);
    projectIcon.attr("src", MOD_DIR + "Img/RnD/" + iconSrc);
  });

  let maintenanceCards = [];
  const maintenanceChartWidth = 207;
  const maintenanceTweens = [];

  // Card bảo trì console — biểu đồ backlog và sửa chữa
  UI.addMaintenanceCard = function (consoleData) {
    if (1 <= consoleData.maintenanceLog.length) {
      if (1 === consoleData.maintenanceLog.length) {
        addFirstMaintenanceCard(consoleData);
      } else {
        rebuildMaintenanceCard(consoleData);
      }
    }
    $(".hwCard").append($("#consoleMaintenanceContainer"));
  };

  function createMaintenanceDividerLine(lineType) {
    const lineShape = new createjs.Shape();
    lineShape.alpha = 1;
    lineShape.x = 8;
    const lineGraphics = lineShape.graphics;
    if (0 == lineType) {
      lineGraphics.beginFill(createjs.Graphics.getRGB(247, 148, 29, 1));
    } else {
      lineGraphics.beginFill(createjs.Graphics.getRGB(231, 76, 60, 1));
    }
    lineGraphics.drawRect(0, 0, maintenanceChartWidth, 0.5);
    lineGraphics.closePath();
    return lineShape;
  }

  function createMaintenanceCard(consoleData) {
    const container = $("#consoleMaintenanceContainer");
    const card = $("#consoleMainCardTemplate").clone();
    card.clickExcl(function () {
      VisualsManager.scrollToZone(0, true);
    });
    card.removeAttr("id");
    card.title = card.find(".title");
    card.points = card.find(".points");
    card.append('<div class="tm-maintenance-card-status"></div>');
    card.status = card.find(".tm-maintenance-card-status");
    updateMaintenanceCardTitle(card, consoleData.name);
    updateMaintenanceBacklogPoints(card, consoleData.maintenancePoints);
    container.append(card);
    const canvas = card.find(".consoleMainCardGroupCanvas");
    const stage = new createjs.Stage(canvas[0]);
    stage.canvas.height = 105;
    stage.canvas.width = 223;
    return {
      id: consoleData.id,
      stage: stage,
      card: card,
      console: consoleData,
    };
  }

  function createMaintenanceBarShape(isMaintenance) {
    const barShape = new createjs.Shape();
    barShape.alpha = 1;
    barShape.x = 8;
    const barGraphics = barShape.graphics;
    if (isMaintenance) {
      barGraphics.beginLinearGradientFill(["#e74c3c", "#ab3226"], [0, 1], 0, 0, 0, 90);
    } else {
      barGraphics.beginLinearGradientFill(["#1abc9c", "#5cace2"], [0, 1], 0, 0, 0, 90);
    }
    barGraphics.drawRect(0, 0, maintenanceChartWidth, 95);
    barGraphics.closePath();
    return barShape;
  }

  function addFirstMaintenanceCard(consoleData) {
    const maintenanceCard = createMaintenanceCard(consoleData);
    let maintenanceBar = createMaintenanceBarShape(true);
    maintenanceCard.stage.addChild(maintenanceBar);
    maintenanceBar.x = 8;
    maintenanceBar.y = 100;
    maintenanceBar.width = maintenanceChartWidth;
    maintenanceBar.scaleY = 0;
    const maintenanceBarHeight = (consoleData.maintenanceLog[0] / 99) * 95;
    maintenanceTweens.push(
      createjs.Tween.get(maintenanceBar).to(
        { y: 100 - maintenanceBarHeight, scaleY: maintenanceBarHeight / 95 },
        300
      )
    );
    maintenanceCard.shapes = [maintenanceBar];
    maintenanceBar = createMaintenanceBarShape(false);
    maintenanceCard.stage.addChild(maintenanceBar);
    maintenanceBar.x = 8;
    maintenanceBar.y = 100;
    maintenanceBar.scaleY = 0;
    maintenanceBar.width = maintenanceChartWidth;
    maintenanceCard.repairShapes = [maintenanceBar];
    const warningLine = createMaintenanceDividerLine(0);
    const criticalLine = createMaintenanceDividerLine(1);
    maintenanceCard.lines = [warningLine, criticalLine];
    updateMaintenanceThresholdLines(maintenanceCard);
    maintenanceCard.stage.addChild(warningLine);
    maintenanceCard.stage.addChild(criticalLine);
    const progressBar = new ProgressBarVisual();
    progressBar.alpha = 1;
    progressBar.progress = 0.5;
    progressBar.width = 20;
    progressBar.height = 65;
    progressBar.x = 10;
    progressBar.y = 33;
    progressBar.isHorizontal = false;
    maintenanceCard.progressBar = progressBar;
    maintenanceCards.push(maintenanceCard);
    if (!consoleData.repairPointsLog) {
      consoleData.repairPointsLog = [0];
    }
  }

  function updateMaintenanceCardTitle(card, consoleName, unusedArg) {
    const titleWidth = UI.getMeasuredWidth(consoleName, 14);
    const fontSize = Math.min((180 / titleWidth) * 14, 14);
    card.title.css("font-size", fontSize + "pt");
    card.title.text(consoleName);
  }

  function updateMaintenanceBacklogPoints(card, maintenancePoints) {
    card.points.html(
      "Backlog: {0}"
        .localize()
        .format('<span class="tm-maintenance-card-points-val">' + maintenancePoints + "</span>")
    );
  }

  function updateMaintenanceThresholdLines(maintenanceCard) {
    maintenanceCard.stage.removeChild(maintenanceCard.lines[0]);
    maintenanceCard.stage.removeChild(maintenanceCard.lines[1]);
    const maxMaintenance = Math.max(
      99,
      maintenanceCard.console.maintenanceLog.max(function (value) {
        return value;
      })
    );
    maintenanceCard.lines[0].y = 100 - (66 / maxMaintenance) * 95;
    maintenanceCard.lines[1].y = 100 - (99 / maxMaintenance) * 95;
    maintenanceCard.stage.addChild(maintenanceCard.lines[0]);
    maintenanceCard.stage.addChild(maintenanceCard.lines[1]);
  }

  function updateMaintenanceStatusLabel(maintenanceCard) {
    const satisfaction = maintenanceCard.console.satisFaction.clamp(0, 1);
    let statusText = "Good".localize();
    let statusClass = "green";
    if (satisfaction <= 0.33) {
      statusText = "Bad".localize();
      statusClass = "red";
    } else if (satisfaction <= 0.66) {
      statusText = "Okay".localize();
      statusClass = "orange";
    }
    maintenanceCard.card.status.html(
      "Status: {0}"
        .localize()
        .format(
          '<span class="tm-maintenance-card-status-val ' + statusClass + '">' + statusText + "</span>"
        )
    );
  }

  function rebuildMaintenanceCard(consoleData) {
    const maintenanceCard = createMaintenanceCard(consoleData);
    const progressBar = new ProgressBarVisual();
    progressBar.alpha = 1;
    progressBar.progress = consoleData.satisFaction.clamp(0, 1);
    updateMaintenanceStatusLabel(maintenanceCard);
    progressBar.color = createjs.Graphics.getHSL(80 * consoleData.satisFaction.clamp(0, 1), 100, 50);
    progressBar.width = 20;
    progressBar.height = 65;
    progressBar.x = 10;
    progressBar.y = 33;
    progressBar.isHorizontal = false;
    maintenanceCard.progressBar = progressBar;
    const maxMaintenance = Math.max(
      99,
      consoleData.maintenanceLog.max(function (value) {
        return value;
      })
    );
    const barCount = consoleData.maintenanceLog.length;
    const maintenanceShapes = [];
    maintenanceCard.maintenanceShapes = [];
    maintenanceCard.repairShapes = [];
    for (let barIndex = 0; barIndex < barCount; barIndex++) {
      let maintenanceBar = createMaintenanceBarShape(true);
      maintenanceBar.scaleX = 1 / barCount;
      maintenanceBar.x = 8 + (maintenanceChartWidth / barCount) * barIndex;
      let barHeight = (consoleData.maintenanceLog[barIndex] / maxMaintenance) * 95;
      maintenanceBar.y = 100 - barHeight;
      maintenanceBar.scaleY = barHeight / 95;
      maintenanceShapes.push(maintenanceBar);
      let repairBar = createMaintenanceBarShape(false);
      repairBar.scaleX = 1 / barCount;
      repairBar.x = 8 + (maintenanceChartWidth / barCount) * barIndex;
      barHeight = (consoleData.repairPointsLog[barIndex] / maxMaintenance) * 95;
      repairBar.y = 100 - barHeight;
      repairBar.scaleY = barHeight / 95;
      maintenanceCard.repairShapes.push(repairBar);
      maintenanceCard.stage.addChild(maintenanceBar);
      maintenanceCard.stage.addChild(repairBar);
    }
    const warningLine = createMaintenanceDividerLine(0);
    const criticalLine = createMaintenanceDividerLine(1);
    maintenanceCard.lines = [warningLine, criticalLine];
    updateMaintenanceThresholdLines(maintenanceCard);
    maintenanceCard.stage.update();
    maintenanceCard.shapes = maintenanceShapes;
    maintenanceCards.push(maintenanceCard);
  }

  UI.updateMaintenanceCard = function (consoleData) {
    let shapeIndex, loopIndex, barHeight, barScaleX;

    let maintenanceCard = maintenanceCards.first(function (card) {
      return card.id === consoleData.id;
    });
    if (!maintenanceCard) {
      UI.addMaintenanceCard(consoleData);
      maintenanceCard = maintenanceCards.first(function (card) {
        return card.id === consoleData.id;
      });
    }
    const cardElement = maintenanceCard.card;
    updateMaintenanceBacklogPoints(cardElement, consoleData.maintenancePoints);
    if (maintenanceCard && maintenanceCard.shapes.length < consoleData.maintenanceLog.length) {
      let newRepairBar;
      const stage = maintenanceCard.stage;
      const maxMaintenance = Math.max(
        99,
        consoleData.maintenanceLog.max(function (value) {
          return value;
        })
      );
      let barCount = consoleData.maintenanceLog.length;
      const barWidth = maintenanceChartWidth / barCount;
      if (30 <= consoleData.maintenanceLog.length) {
        maintenanceCard.stage.removeChild(maintenanceCard.shapes[0]);
        maintenanceCard.shapes.remove(maintenanceCard.shapes[0]);
        consoleData.maintenanceLog.splice(0, 1);
        maintenanceCard.stage.removeChild(maintenanceCard.repairShapes[0]);
        maintenanceCard.repairShapes.remove(maintenanceCard.repairShapes[0]);
        consoleData.repairPointsLog.splice(0, 1);
        barCount--;
      }
      if (consoleData.repairPointsLog.length < consoleData.maintenanceLog.length) {
        consoleData.repairPointsLog.push(0);
        consoleData.repairPoints = 0;
        newRepairBar = createMaintenanceBarShape(false);
        newRepairBar.y = 100;
        newRepairBar.x = 215 - barWidth;
        newRepairBar.scaleX = 1 / barCount;
        newRepairBar.scaleY = 0;
        maintenanceCard.repairShapes.push(newRepairBar);
      }
      for (
        shapeIndex = maintenanceCard.shapes.length, loopIndex = 0;
        loopIndex < shapeIndex;
        loopIndex++
      ) {
        barHeight = (consoleData.maintenanceLog[loopIndex] / maxMaintenance) * 95;
        barScaleX = 1 / barCount;
        maintenanceTweens.push(
          createjs.Tween.get(maintenanceCard.shapes[loopIndex]).to(
            {
              scaleX: barScaleX,
              x: 8 + (maintenanceChartWidth / barCount) * loopIndex,
              y: 100 - barHeight,
              scaleY: barHeight / 95,
            },
            500
          )
        );
      }
      const newMaintenanceBar = createMaintenanceBarShape(true);
      newMaintenanceBar.y = 100;
      newMaintenanceBar.x = 215 - barWidth;
      newMaintenanceBar.scaleX = 1 / barCount;
      newMaintenanceBar.scaleY = 0;
      maintenanceCard.shapes.push(newMaintenanceBar);
      barHeight = (consoleData.maintenanceLog.last() / maxMaintenance) * 95;
      maintenanceTweens.push(
        createjs.Tween.get(newMaintenanceBar)
          .wait(500)
          .to({ y: 100 - barHeight, scaleY: barHeight / 95 }, 300)
      );
      for (loopIndex = 0; loopIndex < maintenanceCard.repairShapes.length; loopIndex++) {
        barHeight = (consoleData.repairPointsLog[loopIndex] / maxMaintenance) * 95;
        barScaleX = 1 / barCount;
        maintenanceTweens.push(
          createjs.Tween.get(maintenanceCard.repairShapes[loopIndex]).to(
            {
              scaleX: barScaleX,
              x: 8 + (maintenanceChartWidth / barCount) * loopIndex,
              y: 100 - barHeight,
              scaleY: barHeight / 95,
            },
            500
          )
        );
      }
      stage.addChild(newMaintenanceBar);
      if (newRepairBar) {
        stage.addChild(newRepairBar);
      }
      updateMaintenanceThresholdLines(maintenanceCard);
    }
  };

  UI.updateRepairPoints = function (consoleData) {
    const maintenanceCard = maintenanceCards.first(function (card) {
      return card.id === consoleData.id;
    });
    if (maintenanceCard) {
      const maxMaintenance = Math.max(
        99,
        consoleData.maintenanceLog.max(function (value) {
          return value;
        })
      );
      consoleData.repairPointsLog[consoleData.repairPointsLog.length - 1] = consoleData.repairPoints;
      const repairBarHeight = (consoleData.repairPointsLog.last() / maxMaintenance) * 95;
      const lastRepairBar = maintenanceCard.repairShapes.last();
      lastRepairBar.y = 100 - repairBarHeight;
      lastRepairBar.scaleY = repairBarHeight / 95;
      updateMaintenanceBacklogPoints(maintenanceCard.card, consoleData.maintenancePoints);
    }
  };

  UI.clearMaintenanceCards = function () {
    maintenanceCards.forEach((card) => {
      UI.removeMaintenanceCard(card.id, false);
    });
    $("#consoleMaintenanceContainer").empty();
    maintenanceCards = [];
  };

  UI.removeMaintenanceCard = function (consoleData, animate) {
    const maintenanceCard = maintenanceCards.first(function (card) {
      return card.id === consoleData.id;
    });
    if (maintenanceCard) {
      maintenanceCard.card.remove();
      maintenanceCards.remove(maintenanceCard);
    }
  };

  function updateConsoleSatisfaction(consoleData, delta) {
    const maintenanceCard = maintenanceCards.first(function (card) {
      return card.id === consoleData.id;
    });
    if (!consoleData.satisFaction) {
      consoleData.satisFaction = 1;
    }
    if (consoleData.maintenancePoints < 33) {
      consoleData.satisFaction += (0.04 * delta) / 500;
    } else if (consoleData.maintenancePoints < 66) {
      consoleData.satisFaction += (0.02 * delta) / 500;
    } else if (99 < consoleData.maintenancePoints) {
      consoleData.satisFaction -= (0.02 * delta) / 350;
    } else if (122 < consoleData.maintenancePoints) {
      consoleData.satisFaction -= (0.04 * delta) / 350;
    }
    consoleData.satisFaction = consoleData.satisFaction.clamp(-0.3, 1.3);
    maintenanceCard.progressBar.progress = consoleData.satisFaction.clamp(0, 1);
    maintenanceCard.progressBar.color = createjs.Graphics.getHSL(
      80 * consoleData.satisFaction.clamp(0, 1),
      100,
      50
    );
  }

  GameManager.addTickListener(function (delta, isPaused) {
    let tweenIndex;

    if (!isPaused && maintenanceTweens && 0 < maintenanceTweens.length && !isPaused) {
      for (tweenIndex = 0; tweenIndex < maintenanceTweens.length; tweenIndex++) {
        let tween = maintenanceTweens[tweenIndex];
        tween._target;
        tween.tick(delta, false);
      }
      for (tweenIndex = 0; tweenIndex < maintenanceCards.length; tweenIndex++) {
        updateConsoleSatisfaction(maintenanceCards[tweenIndex].console, delta);
        maintenanceCards[tweenIndex].stage.update();
        updateMaintenanceStatusLabel(maintenanceCards[tweenIndex]);
      }
    }
  }, true);
}

export function installHud() {
  installCanvasHud();
  installStatusBar();
  installSalesCards();
  installProjectCards();
}
