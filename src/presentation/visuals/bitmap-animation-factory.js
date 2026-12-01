/**
 * Ba thành phần animation nhân vật (BitmapAnimationFactory và BitmapAnimationX khai báo
 * CHUNG MỘT câu var, nối bằng dấu phẩy — giữ nguyên cấu trúc):
 * 1) BitmapAnimationFactory — lắp animation nhân vật từ các LỚP sprite (chair → pants →
 *    hand → body → head) theo hướng ngồi (bộ BackC… hoặc FrontC…) và variant body/head;
 *    màn hình máy tính theo level (screen) và tách trà (teaCup, level 2 có sprite riêng).
 * 2) BitmapAnimationX — mở rộng createjs.BitmapAnimation: chạy chuỗi storyboard
 *    (["start","loop","end","#stop"]), targetFPS riêng từng animation, tick theo
 *    GameManager.gameTime (onFire nhân đôi tốc độ), baseImage ghép nền qua canvas cache,
 *    save/load trạng thái cho save game.
 * 3) CharacterNameVisual — nhãn tên nhân vật vẽ nghiêng cạnh bàn làm việc.
 *    Constructor được công bố qua cầu nối runtime.
 *
 * QUIRK GIỮ NGUYÊN:
 * - _createAnimation: lớp quần (pants) và tay (hand) chọn theo chỉ số HEAD (headVariant),
 *   chỉ body theo bodyVariant — đúng nguyên bản (bộ sprite đánh số theo đầu).
 * - createScreenAnimation trả undefined nếu không phải hướng NW hoặc level ngoài 1-4.
 * - draw() đệ quy tối đa 10 lần chờ spriteSheet tính frame; quá 10 → return undefined.
 * - CharacterNameVisual: nhân vật id 0 (người chơi) hiện tên rỗng.
 * - Nhiều biến/tham số bị minifier tái sử dụng — đặt tên tmpX + comment từng giai đoạn.
 */

import { CanvasManager } from "./canvas-manager.js";
import { GameManager } from "../../core/game-manager.js";
import { SpriteSheetX } from "./sprite-sheets/sprite-sheet-x.js";
import { AnimationSpriteSheets } from "./sprite-sheets/animation-sprite-sheets.js";
import { CharacterOrientation } from "../../domain/models/character.js";
import { VisualsManager } from "./point-colors.js";
import { GameFlags } from "../../boot/game-flags.js";
import { UI } from "../ui/init.js";
import { Missions } from "../../domain/simulation/missions.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let BitmapAnimationFactory, BitmapAnimationX;
((BitmapAnimationFactory = {
  // Cổng chính: tạo animation theo key (thinking/typing/sitBack/drawNotepad/screen),
  // scale theo globalScale (riêng screen tự scale bên trong).
  createAnimation: function (animationKey, speedFactor, orientation, bodyVariant, headVariant) {
    let animation,
      scale = CanvasManager.globalScale;
    switch (animationKey) {
      case "thinking":
        animation = BitmapAnimationFactory.createThinkingAnimation(
          speedFactor,
          orientation,
          bodyVariant,
          headVariant
        );
        animation.scaleX = scale;
        animation.scaleY = scale;
        break;
      case "typing":
        animation = BitmapAnimationFactory.createTypingAnimation(
          speedFactor,
          orientation,
          bodyVariant,
          headVariant
        );
        animation.scaleX = scale;
        animation.scaleY = scale;
        break;
      case "sitBack":
        animation = BitmapAnimationFactory.createIdleAnimation(
          speedFactor,
          orientation,
          bodyVariant,
          headVariant
        );
        animation.scaleX = scale;
        animation.scaleY = scale;
        break;
      case "drawNotepad":
        animation = BitmapAnimationFactory.createNotepadAnimation(
          speedFactor,
          orientation,
          bodyVariant,
          headVariant
        );
        animation.scaleX = scale;
        animation.scaleY = scale;
        break;
      case "screen":
        animation = BitmapAnimationFactory.createScreenAnimation(speedFactor, orientation);
    }
    return animation;
  },
  // Tách trà cho nhân vật ngồi hướng SE (level 2 dùng sprite riêng).
  createTeaCupAnimation: function (speedFactor) {
    return 2 === GameManager.company.currentLevel
      ? new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.teaCupImageLevel2), speedFactor)
      : new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.teaCupImage), speedFactor);
  },
  // Màn hình máy tính nhấp nháy sau lưng nhân vật — chỉ hướng NW, offset riêng từng level.
  createScreenAnimation: function (speedFactor, orientation) {
    let screenAnim;

    const scale = CanvasManager.globalScale;
    if (orientation === CharacterOrientation.NW) {
      if (1 === GameManager.company.currentLevel) {
        screenAnim = new BitmapAnimationX(
          new SpriteSheetX(AnimationSpriteSheets.typingScreenL1),
          speedFactor
        );
        screenAnim.x = VisualsManager.toScreenCoordinates(12, scale);
        screenAnim.scaleX = scale;
        screenAnim.scaleY = scale;
        return screenAnim;
      }
      if (2 === GameManager.company.currentLevel)
        return (
          (screenAnim = new BitmapAnimationX(
            new SpriteSheetX(AnimationSpriteSheets.typingScreenL2),
            speedFactor
          )),
          (screenAnim.x = VisualsManager.toScreenCoordinates(-1, scale)),
          (screenAnim.y = VisualsManager.toScreenCoordinates(-17, scale)),
          (screenAnim.scaleX = scale),
          (screenAnim.scaleY = scale),
          screenAnim
        );
      if (3 === GameManager.company.currentLevel)
        return (
          (screenAnim = new BitmapAnimationX(
            new SpriteSheetX(AnimationSpriteSheets.typingScreenL3),
            speedFactor
          )),
          (screenAnim.x = VisualsManager.toScreenCoordinates(-16, scale)),
          (screenAnim.y = VisualsManager.toScreenCoordinates(-35, scale)),
          (screenAnim.scaleX = scale),
          (screenAnim.scaleY = scale),
          screenAnim
        );
      if (4 === GameManager.company.currentLevel)
        return (
          (screenAnim = new BitmapAnimationX(
            new SpriteSheetX(AnimationSpriteSheets.typingScreenL4),
            speedFactor
          )),
          (screenAnim.x = VisualsManager.toScreenCoordinates(-4, scale)),
          (screenAnim.y = VisualsManager.toScreenCoordinates(-39, scale)),
          (screenAnim.scaleX = scale),
          (screenAnim.scaleY = scale),
          screenAnim
        );
    }
  },
  createThinkingAnimation: function (speedFactor, orientation, bodyVariant, headVariant) {
    return this._createAnimation(speedFactor, orientation, bodyVariant, headVariant, "thinking");
  },
  createNotepadAnimation: function (speedFactor, orientation, bodyVariant, headVariant) {
    return this._createAnimation(speedFactor, orientation, bodyVariant, headVariant, "notepad");
  },
  createIdleAnimation: function (speedFactor, orientation, bodyVariant, headVariant) {
    return this._createAnimation(speedFactor, orientation, bodyVariant, headVariant, "idle");
  },
  createTypingAnimation: function (speedFactor, orientation, bodyVariant, headVariant) {
    return this._createAnimation(speedFactor, orientation, bodyVariant, headVariant, "typing");
  },
  // Lắp composite 5 lớp theo hướng ngồi: chair → pants (head > 8 dùng C9) → hand (theo
  // bảng chỉ số head: 4/7→C4, 5/8→C5, 9/11→C9, 10→C10, 12→C12, còn lại C1) → body
  // (theo bodyVariant, mặc định 1) → head (theo headVariant, mặc định 1).
  // tmpB (tham số): (1) hướng ngồi NW/SE → (2) CompositeBitmapAnimation đang lắp.
  _createAnimation: function (speedFactor, tmpB, bodyVariant, headVariant, prefix) {
    tmpB === CharacterOrientation.NW
      ? ((tmpB = new runtimeGlobals.CompositeBitmapAnimation()),
        tmpB.addAnimation(
          new BitmapAnimationX(
            new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC1_chair"]),
            speedFactor
          )
        ),
        8 < headVariant
          ? tmpB.addAnimation(
              new BitmapAnimationX(
                new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC9_pants"]),
                speedFactor
              )
            )
          : tmpB.addAnimation(
              new BitmapAnimationX(
                new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC1_pants"]),
                speedFactor
              )
            ),
        4 === headVariant || 7 === headVariant
          ? tmpB.addAnimation(
              new BitmapAnimationX(
                new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC4_hand"]),
                speedFactor
              )
            )
          : 5 === headVariant || 8 === headVariant
            ? tmpB.addAnimation(
                new BitmapAnimationX(
                  new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC5_hand"]),
                  speedFactor
                )
              )
            : 9 === headVariant || 11 === headVariant
              ? tmpB.addAnimation(
                  new BitmapAnimationX(
                    new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC9_hand"]),
                    speedFactor
                  )
                )
              : 10 === headVariant
                ? tmpB.addAnimation(
                    new BitmapAnimationX(
                      new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC10_hand"]),
                      speedFactor
                    )
                  )
                : 12 === headVariant
                  ? tmpB.addAnimation(
                      new BitmapAnimationX(
                        new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC12_hand"]),
                        speedFactor
                      )
                    )
                  : tmpB.addAnimation(
                      new BitmapAnimationX(
                        new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC1_hand"]),
                        speedFactor
                      )
                    ),
        undefined === bodyVariant && (bodyVariant = 1),
        tmpB.addAnimation(
          new BitmapAnimationX(
            new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC" + bodyVariant + "_body"]),
            speedFactor
          )
        ),
        undefined === headVariant && (headVariant = 1),
        tmpB.addAnimation(
          new BitmapAnimationX(
            new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC" + headVariant + "_head"]),
            speedFactor
          )
        ))
      : ((tmpB = new runtimeGlobals.CompositeBitmapAnimation()),
        tmpB.addAnimation(
          new BitmapAnimationX(
            new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC1_chair"]),
            speedFactor
          )
        ),
        8 < headVariant
          ? tmpB.addAnimation(
              new BitmapAnimationX(
                new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC9_pants"]),
                speedFactor
              )
            )
          : tmpB.addAnimation(
              new BitmapAnimationX(
                new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC1_pants"]),
                speedFactor
              )
            ),
        4 === headVariant || 7 === headVariant
          ? tmpB.addAnimation(
              new BitmapAnimationX(
                new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC4_hand"]),
                speedFactor
              )
            )
          : 5 === headVariant || 8 === headVariant
            ? tmpB.addAnimation(
                new BitmapAnimationX(
                  new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC5_hand"]),
                  speedFactor
                )
              )
            : 9 === headVariant || 11 === headVariant
              ? tmpB.addAnimation(
                  new BitmapAnimationX(
                    new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC9_hand"]),
                    speedFactor
                  )
                )
              : 10 === headVariant
                ? tmpB.addAnimation(
                    new BitmapAnimationX(
                      new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC10_hand"]),
                      speedFactor
                    )
                  )
                : 12 === headVariant
                  ? tmpB.addAnimation(
                      new BitmapAnimationX(
                        new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC12_hand"]),
                        speedFactor
                      )
                    )
                  : tmpB.addAnimation(
                      new BitmapAnimationX(
                        new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC1_hand"]),
                        speedFactor
                      )
                    ),
        undefined === bodyVariant && (bodyVariant = 1),
        tmpB.addAnimation(
          new BitmapAnimationX(
            new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC" + bodyVariant + "_body"]),
            speedFactor
          )
        ),
        undefined === headVariant && (headVariant = 1),
        tmpB.addAnimation(
          new BitmapAnimationX(
            new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC" + headVariant + "_head"]),
            speedFactor
          )
        ));
    return tmpB;
  },
}),
  // BitmapAnimationX(spriteSheetDef, speedFactor) — spriteSheetDef truyền tiếp cho
  // createjs.BitmapAnimation qua arguments; baseImage (nếu có) nạp ngay hoặc trễ 1ms
  // qua setTimeout khi bật cờ SLOWDOWN_BASEIMAGE (workaround hiệu năng; instance được
  // truyền làm đối số thứ 3 của setTimeout).
  (BitmapAnimationX = function (spriteSheetDef, speedFactor) {
    this.speedFactor = 1;
    speedFactor && (this.speedFactor = speedFactor);
    createjs.BitmapAnimation.apply(this, arguments);
    this.targetFPS = spriteSheetDef.targetFPS;
    spriteSheetDef.baseImage &&
      (true === GameFlags.SLOWDOWN_BASEIMAGE
        ? window.setTimeout(
            function (target) {
              target.baseImage = new Image();
              target.baseImage.src = spriteSheetDef.baseImage;
            },
            1,
            this
          )
        : ((this.baseImage = new Image()), (this.baseImage.src = spriteSheetDef.baseImage)));
  }));
(function () {
  BitmapAnimationX.prototype = new createjs.BitmapAnimation();
  const proto = BitmapAnimationX.prototype;
  proto.setAlpha = function (alpha) {
    this.alpha = alpha;
  };
  proto.setPaused = function (paused) {
    this.paused = paused;
  };
  // Gói trạng thái phát (frame/animation/storyboard/paused/alpha) — key = format save.
  proto.saveState = function () {
    const state = {};
    state.currentFrame = this.currentAnimationFrame;
    state.currentAnimation = this.currentAnimation;
    state.storyBoard = this.currentStoryBoard;
    state.paused = this.paused;
    state.alpha = this.alpha;
    return state;
  };
  proto.loadState = function (state) {
    state &&
      ((this.currentStoryBoard = state.storyBoard),
      (this.currentAnimationFrame = state.currentFrame),
      (this._animation = this.spriteSheet.getAnimation(state.currentAnimation)),
      (this.currentAnimation = state.currentAnimation),
      this._normalizeFrame(),
      (this.paused = state.paused),
      (this.alpha = state.alpha));
  };
  // Phát chuỗi animation nối tiếp (vd ["start","loop"] hay ["end","#stop"]).
  // QUIRK tái sử dụng tham số: storyBoard (mảng) → entry đầu tiên.
  proto.playStoryBoard = function (storyBoard) {
    (this.currentStoryBoard = storyBoard) && storyBoard.length
      ? ((storyBoard = storyBoard[0]),
        "#stop" == storyBoard ? this._stopAnimation() : this.gotoAndPlay(storyBoard))
      : this.stop();
  };
  // "#stop": đứng yên ở frame cuối của animation hiện tại.
  proto._stopAnimation = function () {
    const lastFrame = this._animation.frames.last();
    this.gotoAndStop(lastFrame);
  };
  // createjs gọi khi một animation chạy hết: nhả entry storyboard kế tiếp; khi storyboard
  // cạn (hoặc chỉ còn "#stop") thì báo onAnimationEnded (CharacterOverlay.endedAnimation).
  proto.onAnimationEnd = function (animation, endedName) {
    if (
      this.currentStoryBoard &&
      0 < this.currentStoryBoard.length &&
      (this.currentStoryBoard.splice(0, 1), 0 < this.currentStoryBoard.length)
    ) {
      const nextEntry = this.currentStoryBoard[0];
      "#stop" == nextEntry ? this._stopAnimation() : this.gotoAndPlay(nextEntry);
    }
    if (
      this.onAnimationEnded &&
      this.currentStoryBoard &&
      (0 == this.currentStoryBoard.length ||
        (1 == this.currentStoryBoard.length && "#stop" === this.currentStoryBoard[0]))
    )
      this.onAnimationEnded(animation, endedName);
  };
  // Tick theo gameTime thay vì đồng hồ thật (tự dừng khi pause game).
  // tmpA: (1) số ms trôi qua (onFire nhân đôi) → (2) số frame cần tiến theo targetFPS × speedFactor.
  proto._tick = function () {
    if (!this.paused && this._lastFrameTime && this._animation) {
      let tmpA = GameManager.gameTime - this._lastFrameTime;
      this.onFire && (tmpA *= 2);
      tmpA = Math.floor((tmpA * this.speedFactor) / (1e3 / this.targetFPS[this._animation.name]));
      if (0 < tmpA) {
        for (let i = 0; i < tmpA; i++) (this._advanceCount++, this.advance());
        this._lastFrameTime = GameManager.gameTime;
      }
    } else this._lastFrameTime = GameManager.gameTime;
  };
  // Vẽ frame hiện tại; nếu có baseImage thì ghép nền + frame vào canvas cache theo frameNr.
  // tmpC (tham số): (1) cờ ignoreCache của createjs → (2) rect của frame.
  // tmpF (tham số): luôn undefined từ ngoài → context 2d của canvas cache.
  // retryDepth: đệ quy chờ spriteSheet._calculateFrames, tối đa 10 lần.
  proto.draw = function (ctx, tmpC, tmpF, retryDepth) {
    if (this.DisplayObject_draw(ctx, tmpC)) return true;
    this._normalizeFrame();
    const frame = this.spriteSheet.getFrame(this.currentFrame);
    if (null == frame) {
      if (10 < retryDepth) return;
      this.spriteSheet._calculateFrames();
      return this.draw(ctx, tmpC, tmpF, retryDepth ? ++retryDepth : 1);
    }
    tmpC = frame.rect;
    if (this.baseImage)
      return (
        this.baseImage.complete &&
          frame.image.complete &&
          (this.cachedFrame ||
            ((this.cachedFrame = document.createElement("canvas")),
            (this.cachedFrame.width = this.baseImage.naturalWidth),
            (this.cachedFrame.height = this.baseImage.naturalHeight)),
          this.cachedFrame.frameNr !== this.currentFrame &&
            ((tmpF = this.cachedFrame.getContext("2d")),
            tmpF.clearRect(0, 0, this.cachedFrame.width, this.cachedFrame.height),
            tmpF.drawImage(this.baseImage, 0, 0),
            tmpF.drawImage(
              frame.image,
              tmpC.x,
              tmpC.y,
              tmpC.width,
              tmpC.height,
              -frame.regX,
              -frame.regY,
              tmpC.width,
              tmpC.height
            ),
            (this.cachedFrame.frameNr = this.currentFrame)),
          this.cachedFrame &&
            0 < this.cachedFrame.width &&
            0 < this.cachedFrame.height &&
            ctx.drawImage(this.cachedFrame, 0, 0)),
        true
      );
    frame.image.complete &&
      ctx.drawImage(
        frame.image,
        tmpC.x,
        tmpC.y,
        tmpC.width,
        tmpC.height,
        -frame.regX,
        -frame.regY,
        tmpC.width,
        tmpC.height
      );
    return true;
  };
})();
// Nhãn tên của nhân viên trên canvas.
let CharacterNameVisual = function (character) {
  createjs.Container.apply(this, arguments);
  this.character = character;
  this.init();
};
(function () {
  CharacterNameVisual.prototype = new createjs.Container();
  // Vẽ tên (id 0 = người chơi → rỗng) + nhãn "(tên mission)" nếu là chuyên gia; do-while
  // giảm cỡ chữ từ 24 tới khi vừa 280px thiết kế, vẽ thật ở 32pt rồi bù scale = cỡ/32;
  // nghiêng skewY -30 / skewX -60 theo mặt bàn, vị trí theo hướng ngồi.
  CharacterNameVisual.prototype.init = function () {
    let displayName, tmpB, fontFamily, tmpF, tmpD;

    this.removeAllChildren();
    // tmpB: bề rộng tối đa (280 thiết kế) → tỉ lệ scale (cỡ chữ vừa / 32).
    // tmpF: cỡ chữ đang dò → màu chữ (HSL xám 34).
    // tmpD: chuỗi font → Text đo thử → hậu tố expert ("\n(mission)") → Text vẽ thật.
    ((displayName = 0 === this.character.id ? "" : this.character.name),
      (tmpB = VisualsManager.toScreenCoordinates(
        280,
        CanvasManager.globalScaleIgnoringLowResBackground
      )),
      (fontFamily = UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans"),
      (tmpF = 24));
    do
      ((tmpD = "bold {0}pt {1}".format(tmpF, fontFamily)),
        (tmpD = new createjs.Text(displayName, tmpD, "black")),
        (tmpF = tmpF - 2));
    while (tmpD.getMeasuredWidth() > tmpB && 10 < tmpF);
    tmpB = tmpF / 32;
    tmpF = createjs.Graphics.getHSL(0, 0, 34);
    tmpD = this.character.flags.expert
      ? "{0}({1})".format(
          "" != displayName ? "\n" : "",
          Missions.getMissionWithId(this.character.flags.expert).name
        )
      : "";
    // Dùng giá trị chuẩn để Chromium mới không cảnh báo CanvasTextBaseline.
    tmpD = new createjs.Text(displayName + tmpD, "bold 32pt {0}".format(fontFamily), tmpF);
    tmpD.textAlign = "center";
    tmpD.textBaseline = "alphabetic";
    this.addChildAt(tmpD, 0);
    this.scaleX = tmpB * CanvasManager.globalScale;
    this.scaleY = tmpB * CanvasManager.globalScale;
    switch (this.character.getOrientation()) {
      case CharacterOrientation.NW:
        this.skewY = -30;
        this.skewX = -60;
        this.x = VisualsManager.toScreenCoordinates(170, CanvasManager.globalScale);
        this.y = VisualsManager.toScreenCoordinates(230, CanvasManager.globalScale);
        break;
      case CharacterOrientation.SE:
        ((this.skewY = -30),
          (this.skewX = -60),
          (this.x = VisualsManager.toScreenCoordinates(-50, CanvasManager.globalScale)),
          (this.y = VisualsManager.toScreenCoordinates(90, CanvasManager.globalScale)));
    }
  };
})();

publishRuntime({
  get BitmapAnimationFactory() {
    return BitmapAnimationFactory;
  },
  set BitmapAnimationFactory(value) {
    BitmapAnimationFactory = value;
  },
  get BitmapAnimationX() {
    return BitmapAnimationX;
  },
  set BitmapAnimationX(value) {
    BitmapAnimationX = value;
  },
  get CharacterNameVisual() {
    return CharacterNameVisual;
  },
  set CharacterNameVisual(value) {
    CharacterNameVisual = value;
  },
});

export { BitmapAnimationFactory, BitmapAnimationX, CharacterNameVisual };
