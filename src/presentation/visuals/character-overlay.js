/**
 * CharacterOverlay — lớp createjs.Container hiển thị MỘT nhân viên trên sân khấu:
 * các lớp animation (screen/typing/thinking/sitBack/drawNotepad + notepad hoặc tách
 * trà tuỳ hướng ngồi, pong easter egg ở level 1), thanh tiến độ nghiên cứu, thanh
 * efficiency dọc, vòng tròn boost, bong bóng thoại, hiệu ứng điểm bay (t/d/r/e/b)
 * và overlay đào tạo kỹ năng (panel DOM do VisualsManager.refreshTrainingOverlays gắn
 * vào this.trainingOverlay). Trạng thái animation save/load qua character.visualData.
 *
 * QUIRK GIỮ NGUYÊN:
 * - saveState ghi pong vào key "pong" nhưng loadState đọc "pongAnimation" → trạng thái
 *   pong không bao giờ được khôi phục.
 * - spawnBugRemovePoint: tham số thứ 2 (call site truyền point.type) bị ghi đè ngay làm RNG.
 * - Nhiều biến/tham số bị minifier tái sử dụng nhiều nghĩa — giữ nguyên cấu trúc,
 *   đặt tên tmpX + comment từng giai đoạn (saySomething, spawnPoint, animateTrainingProgress…).
 */
// Khởi tạo overlay cho một nhân viên: tốc độ animation = 0.8 + 0.2 × speedFactor của nhân vật;
// progress bar nghiên cứu (ẩn sẵn), efficiency bar dọc (chỉ hiện khi efficiency < 1),
// vòng boost; nạp lại visualData nếu save có, bật hiệu ứng cháy nếu đang onFire.

import { ProgressBarVisual } from "./progress-bar-visual.js";
import {
  BUGS_COLOR,
  DESIGN_POINTS_COLOR,
  RESEARCH_POINTS_COLOR,
  TECHNOLOGY_POINTS_COLOR,
  VisualsManager,
} from "./point-colors.js";
import { CanvasManager } from "./canvas-manager.js";
import { CharacterOrientation, CharacterState } from "../../domain/models/character.js";
import { GameManager } from "../../core/game-manager.js";
import { Sound } from "../../core/sound.js";
import { GameFlags } from "../../boot/game-flags.js";
import { UI } from "../ui/init.js";
import { Tutorial } from "../../domain/simulation/tutorial.js";
import { Training } from "../../domain/content/training.js";
import {
  BitmapAnimationFactory,
  BitmapAnimationX,
  CharacterNameVisual,
} from "./bitmap-animation-factory.js";
import { SpriteSheetX } from "./sprite-sheets/sprite-sheet-x.js";
import { AnimationSpriteSheets } from "./sprite-sheets/animation-sprite-sheets.js";
import { Achievements } from "../../domain/simulation/achievements.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let CharacterOverlay = function (character) {
  this.initialize();
  this.character = character;
  this.speedFactor = 0.8 + 0.2 * this.character.speedFactor;
  this.initAnimations();
  this.progressBar = new ProgressBarVisual();
  this.progressBar.alpha = 0;
  this.progressBar.y = VisualsManager.toScreenCoordinates(-30);
  this.addChild(this.progressBar);
  this.efficiencyBar = new ProgressBarVisual();
  this.efficiencyBar.alpha = 1 > character.efficiency ? 1 : 0;
  this.efficiencyBar.progress = 0.3;
  this.efficiencyBar.width = 12;
  this.efficiencyBar.height = 70;
  this.efficiencyBar.isHorizontal = false;
  this.efficiencyBar.x -= VisualsManager.toScreenCoordinates(30);
  this.addChild(this.efficiencyBar);
  this.boostVisual = new runtimeGlobals.CircularProgressVisual();
  this.boostVisual.radius = 20;
  this.boostVisual.x = VisualsManager.toScreenCoordinates(166, CanvasManager.globalScale);
  this.boostVisual.y = VisualsManager.toScreenCoordinates(5, CanvasManager.globalScale);
  this.boostVisual.alpha = 0.8;
  this.addChild(this.boostVisual);
  character.visualData && this.loadState(character.visualData);
  character.onFire && this.setOnFire(true);
};
(function () {
  // proto: ban đầu giữ class để gán prototype, sau gán lại = chính prototype (pattern minifier).
  let proto = CharacterOverlay;
  proto.prototype = new createjs.Container();
  proto = proto.prototype;
  // Bong bóng thoại trên đầu nhân vật: trồi lên dần rồi fade out + trượt ngang sang phải.
  proto.saySomething = function (text, durationMs, offsetY, color) {
    undefined === offsetY && (offsetY = 0);
    color || (color = "black");
    durationMs || (durationMs = 800);
    const bubble = new createjs.Container();
    bubble.x = 25;
    bubble.y = -25 + offsetY;
    // QUIRK tái sử dụng tham số: text (chuỗi) → đối tượng createjs.Text; color → bề rộng đo được.
    text = new createjs.Text(text, "18pt Arial", color);
    text.textBaseline = "top";
    color = text.getMeasuredWidth();
    const lineHeight = text.getMeasuredLineHeight(),
      bubbleShape = new createjs.Shape(),
      graphics = bubbleShape.graphics;
    graphics.beginFill(createjs.Graphics.getRGB(255, 255, 255, 0.8));
    graphics.beginStroke("black");
    graphics.setStrokeStyle(1);
    graphics.drawRoundRect(-4, -4, color + 8, lineHeight + 8, 5);
    graphics.closePath();
    bubble.addChild(bubbleShape);
    bubble.addChild(text);
    bubble.alpha = 0;
    this.addChild(bubble);
    const self = this;
    // text tái sử dụng lần 3: thời lượng fade in/out (1/6 tổng thời lượng).
    text = durationMs / 6;
    createjs.Tween.get(bubble).to({ y: -60 + offsetY }, durationMs);
    createjs.Tween.get(bubble)
      .to({ alpha: 1 }, text)
      .wait(durationMs - 2 * text)
      .to({ alpha: 0, x: 35 }, text)
      .call(function () {
        self.removeChild(bubble);
      });
  };
  // Gốc sinh điểm theo hướng ngồi: NW (nhìn từ sau lưng) gần màn hình, ngược lại lệch dưới-phải.
  proto._getSpawnPointOrigin = function () {
    return this.character.getOrientation() === CharacterOrientation.NW
      ? { x: 25, y: -10 }
      : { x: 130, y: 90 };
  };
  // Sinh điểm trừ bug (chấm BUGS_COLOR bay lên rồi tan tại chỗ — không bay về bảng điểm).
  // Call site truyền (point.id, point.type, point.duration, delay) nhưng QUIRK: tham số thứ 2
  // (type) bị ghi đè ngay làm MersenneTwister — seed theo pointId để vị trí tái lập được.
  proto.spawnBugRemovePoint = function (pointId, rng, durationMs, delayMs) {
    let tmpL, self;

    delayMs || (delayMs = 0);
    rng = new MersenneTwister(pointId);
    const pointShape = new createjs.Shape();
    pointShape.alpha = 0;
    const origin = this._getSpawnPointOrigin();
    pointShape.x = origin.x + 10 * rng.random() * rng.randomSign();
    pointShape.y = origin.y - 40 + -20 * rng.random();
    pointShape.regX = 5;
    pointShape.regY = 5;
    pointShape.scaleX = 0;
    pointShape.scaleY = 0;
    // tmpL: graphics của chấm tròn → (phía dưới) thời lượng fade in/out.
    tmpL = pointShape.graphics;
    tmpL.beginFill(BUGS_COLOR);
    tmpL.beginStroke("black");
    tmpL.setStrokeStyle(0.5);
    tmpL.drawCircle(5, 5, 10);
    tmpL.closePath();
    this.addChild(pointShape);
    ((self = this), (tmpL = durationMs / 8));
    durationMs /= 2; // QUIRK: tham số duration bị chia đôi tại chỗ — nửa đầu là thời gian bay lên.
    const spawnGameId = GameManager.gameId;
    GameManager.increaseSpawnedPoints();
    // QUIRK: self2 là bản sao thừa của self (minifier để lại 2 biến cùng trỏ this).
    const tweens = [],
      self2 = this;
    tweens.push(
      createjs.Tween.get(pointShape)
        .wait(delayMs)
        .to({ y: origin.y - 80 - 60 * rng.random() }, durationMs, createjs.Ease.backIn)
        .call(function () {
          spawnGameId == GameManager.gameId &&
            (GameManager.decreaseBugs(1),
            VisualsManager.updatePoints(),
            1 == GameManager.company.flags.currentZone && Sound.playSoundOnce("bugDecrease", 0.2),
            self2.character.removeSpawnedPoint(pointId),
            GameManager.decreaseSpawnedPoints(),
            VisualsManager.pulsePointsDisplay("br"));
        })
    );
    tweens.push(
      createjs.Tween.get(pointShape)
        .wait(delayMs)
        .to({ alpha: 1 }, tmpL)
        .wait(durationMs - 2 * tmpL)
        .to({ alpha: 0 }, tmpL)
        .call(function () {
          self.removeChild(pointShape);
        })
    );
    tweens.push(
      createjs.Tween.get(pointShape)
        .wait(delayMs)
        .to({ scaleX: 1, scaleY: 1 }, 2 * tmpL, createjs.Ease.backOut)
    );
    return tweens;
  };
  // Sinh điểm bay (t/d/r/e/b) từ nhân vật về bảng điểm; điểm chỉ được CỘNG THẬT khi chấm
  // bay tới đích. Với GameFlags.GROUP_POINTS: điểm cùng loại đang bay được gộp vào chấm
  // hiện có (tăng weight, phóng to, hiện số) thay vì sinh chấm mới.
  proto.spawnPoint = function (pointId, pointType, durationMs, delayMs) {
    let pointVisual, tmpM, tmpG, tmpN, spawnGameId;

    delayMs || (delayMs = 0);
    if (!this.spawnPointVisuals || this.spawnPointVisuals.gameId != GameManager.gameId)
      this.spawnPointVisuals = { gameId: GameManager.gameId };
    else if (GameFlags.GROUP_POINTS && pointType in this.spawnPointVisuals) {
      pointVisual = this.spawnPointVisuals[pointType];
      if (pointVisual) {
        pointVisual.weight++;
        // QUIRK tái sử dụng tham số: durationMs/delayMs tạm giữ scale đích cũ cho tween phóng to.
        durationMs = pointVisual.targetScaleX;
        delayMs = pointVisual.targetScaleY;
        pointVisual.targetScaleX = Math.min(2, durationMs + 0.2);
        pointVisual.targetScaleY = Math.min(2, delayMs + 0.2);
        // tmpM giai đoạn 1 (nhánh gộp): tween phóng to chấm hiện có.
        tmpM = createjs.Tween.get(pointVisual);
        tmpM.isScaleTween = true;
        tmpM
          .set({ scaleX: durationMs, scaleY: delayMs })
          .to({ scaleX: pointVisual.targetScaleX, scaleY: pointVisual.targetScaleY }, 100);
        pointVisual.ids.push(pointId);
        pointVisual.textShape ||
          ((pointVisual.textShape = new createjs.Text(
            pointVisual.weight,
            "10pt {0}".format(UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans"),
            "black"
          )),
          (pointVisual.textShape.textAlign = "center"),
          (pointVisual.textShape.textBaseline = "middle"),
          (pointVisual.textShape.x = 5),
          (pointVisual.textShape.y = 4),
          pointVisual.addChild(pointVisual.textShape));
        pointVisual.textShape.text = pointVisual.weight;
        GameManager.increaseSpawnedPoints();
        return [tmpM];
      }
    }
    // tmpM giai đoạn 2 (nhánh thường): RNG seed theo pointId; pointVisual = container chấm mới.
    tmpM = new MersenneTwister(pointId);
    pointVisual = new createjs.Container();
    pointVisual.alpha = 0;
    const origin = this._getSpawnPointOrigin();
    origin.x += this.x;
    origin.y += this.y;
    pointVisual.x = origin.x + 10 * tmpM.random() * tmpM.randomSign();
    pointVisual.y = origin.y + -20 * tmpM.random();
    pointVisual.regX = 5;
    pointVisual.regY = 5;
    pointVisual.scaleX = 0;
    pointVisual.scaleY = 0;
    pointVisual.targetScaleX = 1;
    pointVisual.targetScaleY = 1;
    // tmpG: màu chấm theo loại điểm → (phía dưới) thời lượng fade in/out.
    tmpG =
      "t" === pointType || "e" === pointType
        ? TECHNOLOGY_POINTS_COLOR
        : "d" === pointType
          ? DESIGN_POINTS_COLOR
          : "b" === pointType
            ? BUGS_COLOR
            : RESEARCH_POINTS_COLOR;
    1 == GameManager.company.flags.currentZone && Sound.playSpawnSound(pointType);
    // tmpN: Shape của chấm → graphics của Shape → (phía dưới) thời lượng bay lên (nửa duration).
    tmpN = new createjs.Shape();
    pointVisual.addChild(tmpN);
    tmpN = tmpN.graphics;
    tmpN.beginFill(tmpG);
    tmpN.beginStroke("black");
    tmpN.setStrokeStyle(0.5);
    tmpN.drawCircle(5, 5, 10);
    tmpN.closePath();
    CanvasManager.characterStage.addChild(pointVisual);
    pointVisual.weight = 1;
    pointVisual.ids = [pointId];
    this.spawnPointVisuals[pointType] = pointVisual;
    const stage = CanvasManager.characterStage;
    // QUIRK tái sử dụng tham số: pointId → toạ độ toàn cục của bảng điểm đích.
    pointId = VisualsManager.getGlobalLocationOfPointsDisplay(pointType);
    ((tmpG = durationMs / 8), (tmpN = durationMs / 2), (spawnGameId = GameManager.gameId));
    GameManager.increaseSpawnedPoints();
    const tweens = [],
      self = this;
    tweens.push(
      createjs.Tween.get(pointVisual)
        .wait(delayMs)
        .to({ y: origin.y - 80 - 20 * tmpM.random() }, tmpN, createjs.Ease.backOut)
        .call(function () {
          delete self.spawnPointVisuals[pointType];
        })
        .to({ x: pointId.x, y: pointId.y }, durationMs - tmpN, createjs.Ease.quadIn)
        .call(function () {
          if (spawnGameId == GameManager.gameId) {
            // tmpA: tổng weight của chấm (số điểm đã gộp) → (cuối hàm) chỉ số vòng lặp gỡ ids.
            let tmpA = pointVisual.weight;
            VisualsManager.pulsePointsDisplay(pointType);
            // Cộng điểm thật vào game/hợp đồng/nghiên cứu tuỳ loại điểm.
            "t" === pointType
              ? GameManager.company.currentGame
                ? (GameManager.company.currentGame.technologyPoints += tmpA)
                : GameManager.currentContract && (GameManager.currentContract.visualTRemaining -= tmpA)
              : "d" === pointType
                ? GameManager.company.currentGame
                  ? (GameManager.company.currentGame.designPoints += tmpA)
                  : GameManager.currentContract &&
                    (GameManager.currentContract.visualDRemaining -= tmpA)
                : "r" === pointType
                  ? (GameManager.company.researchPoints += tmpA)
                  : "e" === pointType
                    ? GameManager.increaseDisplayEnginePoints(self.character, tmpA)
                    : "b" === pointType &&
                      GameManager.company.currentGame &&
                      (GameManager.company.currentGame.bugs += tmpA);
            1 == GameManager.company.flags.currentZone && Sound.playSpawnSound(pointType, true);
            VisualsManager.updatePoints();
            for (tmpA = 0; tmpA < pointVisual.ids.length; tmpA++)
              (self.character.removeSpawnedPoint(pointVisual.ids[tmpA]),
                GameManager.decreaseSpawnedPoints());
            "r" != pointType &&
              GameManager.currentFeature &&
              "preparation" != GameManager.currentFeature.id &&
              Tutorial.gamePoints();
          }
        })
    );
    tweens.push(
      createjs.Tween.get(pointVisual)
        .wait(delayMs)
        .to({ alpha: 1 }, tmpG)
        .wait(durationMs - 2 * tmpG)
        .to({ alpha: 0 }, tmpG)
        .call(function () {
          stage.removeChild(pointVisual);
        })
    );
    tweens.push(
      createjs.Tween.get(pointVisual)
        .wait(delayMs)
        .to({ scaleX: 1, scaleY: 1 }, 2 * tmpG, createjs.Ease.backOut)
    );
    return tweens;
  };
  // Hiện progress bar khi bắt đầu nghiên cứu/đào tạo; nếu là đào tạo kỹ năng thì mở
  // thêm overlay số liệu. QUIRK: tween fade-in chạy như side-effect TRONG điều kiện if
  // (toán tử phẩy) — chỉ vế isTraining quyết định rẽ nhánh.
  proto.startResearching = function () {
    if (
      1 != this.progressBar.alpha &&
      (createjs.Tween.get(this.progressBar).to({ alpha: 1 }, 400),
      this.character.currentResearch.isTraining)
    ) {
      const research = this.character.currentResearch,
        trainingDef = Training.getAllTrainings().first(function (item) {
          return item.id === research.id;
        });
      research.isSkillTraining = trainingDef && trainingDef.isSkillTraining;
      research.isSkillTraining && (this.animateTrainingProgress(), this.trainingOverlay.fadeIn(1200));
    }
  };
  // Ẩn progress bar + overlay đào tạo khi nghiên cứu xong.
  proto.finishResearching = function () {
    createjs.Tween.get(this.progressBar).to({ alpha: 0 }, 400);
    this.trainingOverlay.fadeOut(1200);
  };
  // Mỗi tick: đồng bộ tiến độ nghiên cứu vào progress bar (màu theo progressColor, mặc định
  // darkblue cho research / lightgreen cho training); efficiency bar đổi màu HSL theo mức
  // và alpha trườn dần 0.01/tick (trần 0.8 khi hiện, về 0 khi efficiency đầy).
  proto.onTick = function () {
    this.character.state === CharacterState.Researching &&
      ((this.progressBar.progress = this.character.currentResearch.progress),
      (this.progressBar.color = this.character.currentResearch.progressColor
        ? this.character.currentResearch.progressColor
        : "research" == this.character.currentResearch.type
          ? "darkblue"
          : "lightgreen"));
    const efficiency = this.character.efficiency;
    1 != efficiency
      ? ((this.efficiencyBar.progress = efficiency),
        (this.efficiencyBar.color = createjs.Graphics.getHSL(80 * efficiency, 100, 50)),
        (this.efficiencyBar.alpha = (this.efficiencyBar.alpha + 0.01).clamp(0, 0.8)))
      : 0 != this.efficiencyBar.alpha &&
        (this.efficiencyBar.alpha = (this.efficiencyBar.alpha - 0.01).clamp(0, 1));
  };
  // Dựng mọi lớp animation của nhân vật (bật/tắt bằng alpha): screen (chỉ hướng NW),
  // typing, thinking, sitBack, drawNotepad, ảnh notepad (NW) hoặc tách trà (SE),
  // và pong (easter egg — chỉ khi công ty level 1).
  proto.initAnimations = function () {
    let anim;

    const scale = CanvasManager.globalScale;
    // anim: biến chạy giữ animation đang dựng (screen → typing → thinking → sitBack → drawNotepad → notepad → pong).
    if (this.character.getOrientation() === CharacterOrientation.NW) {
      anim = BitmapAnimationFactory.createAnimation(
        "screen",
        this.speedFactor,
        this.character.getOrientation(),
        this.character.flags.body,
        this.character.flags.head
      );
      anim && this.addChild(anim);
      this.screenAnimation = anim;
    }
    anim = BitmapAnimationFactory.createAnimation(
      "typing",
      this.speedFactor,
      this.character.getOrientation(),
      this.character.flags.body,
      this.character.flags.head
    );
    anim.overlay = this;
    this.addChild(anim);
    this.typingAnimation = anim;
    anim = BitmapAnimationFactory.createAnimation(
      "thinking",
      this.speedFactor,
      this.character.getOrientation(),
      this.character.flags.body,
      this.character.flags.head
    );
    anim.overlay = this;
    this.addChild(anim);
    this.thinkingAnimation = anim;
    anim = BitmapAnimationFactory.createAnimation(
      "sitBack",
      this.speedFactor,
      this.character.getOrientation(),
      this.character.flags.body,
      this.character.flags.head
    );
    anim.overlay = this;
    this.addChild(anim);
    this.sitBackAnimation = anim;
    anim = BitmapAnimationFactory.createAnimation(
      "drawNotepad",
      this.speedFactor,
      this.character.getOrientation(),
      this.character.flags.body,
      this.character.flags.head
    );
    anim.overlay = this;
    this.addChild(anim);
    this.drawNotepadAnimation = anim;
    anim = ""; // QUIRK: gán chuỗi rỗng vô nghĩa — bị ghi đè ngay câu dưới.
    anim =
      this.character.getOrientation() == CharacterOrientation.NW
        ? new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.notepadImage), this.speedFactor)
        : BitmapAnimationFactory.createTeaCupAnimation(this.speedFactor);
    anim.overlay = this;
    anim.scaleX = scale;
    anim.scaleY = scale;
    this.addChild(anim);
    this.notepadImage = anim;
    const self = this;
    this.typingAnimation.onAnimationEnded = function (animation, endedName) {
      self.endedAnimation.call(self, animation, endedName, "typing");
    };
    this.thinkingAnimation.onAnimationEnded = function (animation, endedName) {
      self.endedAnimation.call(self, animation, endedName, "thinking");
    };
    this.sitBackAnimation.onAnimationEnded = function (animation, endedName) {
      self.endedAnimation.call(self, animation, endedName, "sitBack");
    };
    this.drawNotepadAnimation.onAnimationEnded = function (animation, endedName) {
      self.endedAnimation.call(self, animation, endedName, "drawNotepad");
    };
    // Pong đặt theo HIỆU hai toạ độ thiết kế (offset tương đối so với gốc overlay).
    1 === GameManager.company.currentLevel &&
      ((anim = new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.pong))),
      (anim.x =
        VisualsManager.toScreenCoordinates(1321, scale) -
        VisualsManager.toScreenCoordinates(1039, scale)),
      (anim.y =
        VisualsManager.toScreenCoordinates(261, scale) -
        VisualsManager.toScreenCoordinates(539, scale)),
      (anim.scaleX = scale),
      (anim.scaleY = scale),
      this.addChild(anim),
      (this.pongAnimation = anim));
    this.notepadImage.gotoAndStop("all");
    this.sitBackAnimation.gotoAndStop("loop");
    this.screenAnimation && this.screenAnimation.gotoAndStop("loop");
    this.pongAnimation && this.pongAnimation.gotoAndStop("all");
    this.typingAnimation.setAlpha(0);
    this.thinkingAnimation.setAlpha(0);
    this.sitBackAnimation.setAlpha(1);
    this.drawNotepadAnimation.setAlpha(0);
    this.refreshName();
  };
  // Vẽ lại nhãn tên (sau khi đổi tên/thăng cấp) — chèn vào lớp dưới cùng của overlay.
  proto.refreshName = function () {
    const nameVisual = new CharacterNameVisual(this.character);
    nameVisual.alpha = 0.7;
    this.characterNameVisual && this.removeChild(this.characterNameVisual);
    this.characterNameVisual = nameVisual;
    this.addChildAt(this.characterNameVisual, 0);
  };
  // Callback khi BitmapAnimationX chạy xong một storyboard: báo character chuyển trạng thái
  // (loopEnded/animationEnded) hoặc nối tiếp sitBack start → loop khi storyboard cạn.
  proto.endedAnimation = function (animation, endedName, animationKey) {
    "loop" === animation.currentAnimation
      ? this.character.loopEnded()
      : (null === animation.currentAnimation && animation.paused) ||
          "end" === animation.currentAnimation
        ? this.character.animationEnded(animationKey)
        : true === animation.paused
          ? this.character.loopEnded()
          : "sitBack" === animationKey &&
            "start" === endedName &&
            null != animation.currentStoryBoard &&
            0 === animation.currentStoryBoard.length &&
            this.sitBackAnimation.playStoryBoard(["loop"]);
  };
  // Tắt mọi animation (alpha 0, dừng phát) — gọi trước khi bật một animation mới.
  proto.removeAllAnimation = function () {
    this.typingAnimation.setAlpha(0);
    this.thinkingAnimation.setAlpha(0);
    this.sitBackAnimation.setAlpha(0);
    this.drawNotepadAnimation.setAlpha(0);
    this.notepadImage.setAlpha(1);
    this.screenAnimation && this.screenAnimation.setPaused(true);
    this.typingAnimation.stop();
    this.thinkingAnimation.stop();
    this.sitBackAnimation.stop();
    this.drawNotepadAnimation.stop();
  };
  // Bộ start/continue/end cho từng animation: start = bật alpha + storyboard "start,loop";
  // continue = bỏ pause; end = storyboard "end,#stop".
  proto.startThinking = function () {
    this.removeAllAnimation();
    this.thinkingAnimation.setAlpha(1);
    this.thinkingAnimation.playStoryBoard(["start", "loop"]);
  };
  proto.continueThinking = function () {
    this.thinkingAnimation.setPaused(false);
  };
  proto.endThinking = function () {
    this.thinkingAnimation.playStoryBoard(["end", "#stop"]);
  };
  proto.startDrawNotepad = function () {
    this.removeAllAnimation();
    this.notepadImage.setAlpha(0);
    this.drawNotepadAnimation.setAlpha(1);
    this.drawNotepadAnimation.playStoryBoard(["start", "loop"]);
  };
  proto.continueDrawNotepad = function () {
    this.drawNotepadAnimation.setPaused(false);
  };
  proto.endDrawNotepad = function () {
    this.drawNotepadAnimation.playStoryBoard(["end", "#stop"]);
  };
  proto.startSitBack = function () {
    this.removeAllAnimation();
    this.sitBackAnimation.setAlpha(1);
    this.sitBackAnimation.playStoryBoard(["start", "loop"]);
  };
  proto.startSitBackLoop = function () {
    this.removeAllAnimation();
    this.sitBackAnimation.setAlpha(1);
    this.sitBackAnimation.playStoryBoard(["loop"]);
  };
  proto.continueSitBack = function () {
    this.sitBackAnimation.setPaused(false);
  };
  proto.endSitBack = function () {
    this.sitBackAnimation.playStoryBoard(["end", "#stop"]);
  };
  proto.startTyping = function () {
    this.removeAllAnimation();
    this.screenAnimation && this.screenAnimation.setPaused(false);
    this.typingAnimation.setAlpha(1);
    this.typingAnimation.playStoryBoard(["start", "loop"]);
  };
  proto.continueTyping = function () {
    this.screenAnimation && this.screenAnimation.setPaused(false);
    this.typingAnimation.setPaused(false);
  };
  proto.endTyping = function () {
    this.screenAnimation && this.screenAnimation.stop();
    this.typingAnimation.playStoryBoard(["end", "#stop"]);
  };
  // Easter egg level 1: phát animation pong + chuỗi tiếng ping/pong hẹn giờ cứng,
  // kết thúc kích hoạt achievement lvl1EasterEgg.
  proto.playPong = function () {
    if (this.pongAnimation && this.pongAnimation.paused) {
      this.pongAnimation.playStoryBoard(["all", "#stop"]);
      const startGameId = GameManager.gameId,
        playPing = function () {
          startGameId == GameManager.gameId &&
            1 == GameManager.company.flags.currentZone &&
            Sound.playSoundOnce("ping", 0.5);
        },
        playPongSound = function () {
          startGameId == GameManager.gameId &&
            1 == GameManager.company.flags.currentZone &&
            Sound.playSoundOnce("pong", 0.5);
        };
      createjs.Tween.get(this)
        .wait(500)
        .call(playPing)
        .wait(720)
        .call(playPongSound)
        .wait(650)
        .call(playPing)
        .wait(1100)
        .call(playPongSound)
        .wait(300)
        .call(playPing)
        .wait(850)
        .call(playPing)
        .wait(500)
        .call(playPongSound)
        .wait(650)
        .call(playPing)
        .wait(1100)
        .call(playPongSound)
        .wait(200)
        .call(playPing)
        .wait(2e3)
        .call(function () {
          Achievements.activate(Achievements.lvl1EasterEgg);
          GameManager.checkAchievements();
        });
    }
  };
  // Gói trạng thái mọi animation để lưu vào character.visualData (đi vào save game).
  // BUG GỐC GIỮ NGUYÊN: pong lưu vào key "pong" nhưng loadState đọc "pongAnimation"
  // → trạng thái pong không bao giờ được khôi phục.
  proto.saveState = function () {
    const state = {};
    state.typingAnimation = this.typingAnimation.saveState();
    this.screenAnimation && (state.screenAnimation = this.screenAnimation.saveState());
    state.thinkingAnimation = this.thinkingAnimation.saveState();
    state.sitBackAnimation = this.sitBackAnimation.saveState();
    state.drawNotepadAnimation = this.drawNotepadAnimation.saveState();
    state.notepadImage = this.notepadImage.saveState();
    this.pongAnimation && (state.pong = this.pongAnimation.saveState());
    this.character.state === CharacterState.Researching &&
      (state.currentTraining = this.currentTrainingState);
    return state;
  };
  // Khôi phục trạng thái animation từ save (xem bug pong/pongAnimation ở saveState).
  proto.loadState = function (state) {
    state &&
      (this.typingAnimation.loadState(state.typingAnimation),
      this.screenAnimation && this.screenAnimation.loadState(state.screenAnimation),
      this.thinkingAnimation.loadState(state.thinkingAnimation),
      this.sitBackAnimation.loadState(state.sitBackAnimation),
      this.drawNotepadAnimation.loadState(state.drawNotepadAnimation),
      this.notepadImage.loadState(state.notepadImage),
      this.pongAnimation && this.pongAnimation.loadState(state.pongAnimation),
      state.currentTraining && (this.currentTrainingState = state.currentTraining));
  };
  // Khôi phục overlay đào tạo sau khi load save: dựng lại tween số liệu rồi tua tới
  // đúng thời điểm đã trôi (gameTime - start).
  proto.resumeTraining = function () {
    if (undefined == this.currentTrainingState)
      this.character.currentResearch &&
        this.character.currentResearch.isSkillTraining &&
        this.trainingOverlay.show();
    else if (this.character.currentResearch && this.character.currentResearch.isSkillTraining) {
      const trainingState = this.currentTrainingState;
      this.animateTrainingProgress(trainingState.updates);
      const elapsed = GameManager.gameTime - trainingState.start;
      this.trainingTweens.forEach((tween) => {
        tween.setPosition(elapsed);
      });
      this.trainingOverlay.show();
    }
  };
  // Bật/tắt cờ onFire trên mọi animation (hiệu ứng cháy khi nhân viên quá tải).
  proto.setOnFire = function (isOnFire) {
    isOnFire
      ? ((this.typingAnimation.onFire = true),
        this.screenAnimation && (this.screenAnimation.onFire = true),
        (this.thinkingAnimation.onFire = true),
        (this.sitBackAnimation.onFire = true),
        (this.drawNotepadAnimation.onFire = true),
        (this.notepadImage.onFire = true),
        this.pongAnimation && (this.pongAnimation.onFire = true))
      : ((this.typingAnimation.onFire = undefined),
        this.screenAnimation && (this.screenAnimation.onFire = undefined),
        (this.thinkingAnimation.onFire = undefined),
        (this.sitBackAnimation.onFire = undefined),
        (this.drawNotepadAnimation.onFire = undefined),
        (this.notepadImage.onFire = undefined),
        this.pongAnimation && (this.pongAnimation.onFire = undefined));
  };
  // Tick toàn cục (đăng ký 1 lần khi nạp file): với nhân viên đang đào tạo kỹ năng,
  // chép giá trị tween vào DOM mỗi frame — gamedev_text_int → text số nguyên,
  // gamedev_yTilt → transform rotateY.
  GameManager.addTickListener(function (elapsedMs) {
    VisualsManager.characterOverlays.forEach((overlay) => {
      overlay.character.state == CharacterState.Researching &&
        overlay.trainingOverlay &&
        overlay.trainingTweens &&
        overlay.trainingTweens.forEach((tween) => {
          tween = tween._target; // tái sử dụng: tween → phần tử jQuery đích của tween
          undefined != tween.gamedev_text_int && tween.text(Math.floor(tween.gamedev_text_int));
          undefined != tween.gamedev_yTilt &&
            tween.css("transform", "rotateY({0}deg)".format(tween.gamedev_yTilt));
        });
    });
  }, true);
  // Đổ số liệu vào overlay đào tạo: cột phải = chỉ số hiện tại (factor × 500); với mỗi
  // update trong updates: lật nhãn "+x" vào (rotateY 90→0→90) + đếm số chạy lên, xong
  // gọi character.applyTrainingUpdate. Lưu currentTrainingState để resume sau load save.
  proto.animateTrainingProgress = function (updates) {
    let overlayElem, tweens, stats, i, self;

    if (this.trainingOverlay) {
      for (
        overlayElem = this.trainingOverlay,
          tweens = [],
          stats = [
            { p: this.character.designFactor, t: "d" },
            { p: this.character.technologyFactor, t: "t" },
            { p: this.character.speedFactor, t: "s" },
            {
              p: this.character.researchFactor,
              t: "r",
            },
          ],
          i = 0;
        i < stats.length;
        i++
      ) {
        let stat = stats[i],
          column = overlayElem.find(".training{0}.trainingColumnRight".format(stat.t.toUpperCase()));
        if (undefined == column.gamedev_text_int) {
          let baseValue = Math.floor(500 * stat.p);
          column.text(baseValue);
          // QUIRK tái sử dụng: column → entry update cùng loại stat (gắn .o = giá trị gốc làm mốc đếm).
          updates &&
            (column = updates.first(function (update) {
              return update.t === stat.t;
            })) &&
            (column.o = baseValue);
        }
      }
      if (updates) {
        if (0 < updates.length) {
          1 == GameManager.company.flags.currentZone && Sound.playSoundOnce("trainingProgress", 0.1);
          for (self = this, i = 0; i < updates.length; i++) {
            let startGameId = GameManager.gameId;
            (function (update) {
              // tmpB: nhãn "+x" (.trainingGain) → cột số bên phải (.trainingColumnRight).
              let tmpB = overlayElem.find(".trainingGain.training{0}".format(update.t.toUpperCase()));
              tmpB.text("+" + update.p);
              undefined === tmpB.gamedev_yTilt && (tmpB.gamedev_yTilt = 90);
              tweens.push(
                createjs.Tween.get(tmpB)
                  .to({ gamedev_yTilt: 0 }, 400, createjs.Ease.bounceOut)
                  .wait(800)
                  .to({ gamedev_yTilt: 90 }, 400)
              );
              tmpB = overlayElem.find(
                ".training{0}.trainingColumnRight".format(update.t.toUpperCase())
              );
              undefined === tmpB.gamedev_text_int && (tmpB.gamedev_text_int = update.o);
              const countTween = createjs.Tween.get(tmpB)
                .wait(200)
                .to({ gamedev_text_int: update.o + update.p }, 500);
              countTween.call(function () {
                startGameId == GameManager.gameId &&
                  (self.character.applyTrainingUpdate(update),
                  -1 != self.trainingTweens.indexOf(countTween) &&
                    self.trainingTweens.remove(countTween));
              });
              tweens.push(countTween);
            })(updates[i]);
          }
        }
        this.currentTrainingState = { updates: updates, start: GameManager.gameTime };
      }
      this.trainingTweens = tweens;
    }
  };
})();

publishRuntime({
  get CharacterOverlay() {
    return CharacterOverlay;
  },
  set CharacterOverlay(value) {
    CharacterOverlay = value;
  },
});

export { CharacterOverlay };
