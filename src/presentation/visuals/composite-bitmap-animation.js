/**
 * CompositeBitmapAnimation — bó nhiều BitmapAnimationX (chair/pants/hand/body/head)
 * thành một animation: mọi lệnh điều khiển (gotoAndPlay/stop/storyboard/pause/alpha)
 * phát cho từng lớp, còn vẽ thì ghép tất cả vào MỘT canvas cache (kích thước theo
 * baseImage của lớp 0, chỉ vẽ lại khi đổi frame) — chèn ảnh bàn/bàn phím/PC của
 * this.overlay vào giữa các lớp (che chân nhân vật).
 * Trạng thái đọc từ lớp 0 (saveState) và bơm cho mọi lớp (loadState — tên animation/
 * storyboard không còn tồn tại trong spriteSheet được thay bằng "loop").
 *
 * QUIRK GIỮ NGUYÊN:
 * - Tham số constructor không được dùng (call site đều gọi new không đối số).
 * - addAnimation throw CHUỖI khi speedFactor lệch (các lớp phải tick cùng nhịp).
 * - playStoryBoard/loadState gán cùng THAM CHIẾU mảng storyboard cho mọi lớp; mỗi lớp
 *   tự splice khi animation của nó kết thúc — hình ảnh vẫn đúng vì draw() luôn chép
 *   frame/_animation của lớp 0 sang mọi lớp trước khi vẽ.
 * - draw() return sớm nếu lớp 0 không có baseImage (composite bắt buộc lớp 0 có nền).
 */

import { publishRuntime } from "../../runtime/compatibility.js";

let CompositeBitmapAnimation = function (unused) {
  this._internalAnimations = [];
};
(function () {
  CompositeBitmapAnimation.prototype = new createjs.DisplayObject();
  const proto = CompositeBitmapAnimation.prototype;
  // Hiện khi lớp đầu tiên (chair) có alpha > 0.
  proto.isVisible = function () {
    return 0 < this._internalAnimations[0].alpha;
  };
  // Thêm một lớp; lớp ĐẦU TIÊN nhận onAnimationEnded để chuyển tiếp về composite.
  proto.addAnimation = function (animation) {
    if (0 < this._internalAnimations.length) {
      if (this._internalAnimations[0].speedFactor != animation.speedFactor)
        throw "invalid speedFactor for CompositeBitmapAnimation";
    } else {
      const self = this;
      animation.onAnimationEnded = function (animation, endedName) {
        self.onAnimationEnd(animation, endedName);
      };
    }
    this._internalAnimations.push(animation);
  };
  proto.setAlpha = function (alpha) {
    for (let i = 0; i < this._internalAnimations.length; i++)
      this._internalAnimations[i].setAlpha(alpha);
  };
  // Mọi lớp (baseImage + spriteSheet) và ảnh overlay (bàn/bàn phím/PC) đã nạp xong chưa.
  proto.isAllLoaded = function () {
    for (let i = 0, count = this._internalAnimations.length; i < count; i++)
      if (
        (this._internalAnimations[i].baseImage && !this._internalAnimations[i].baseImage.complete) ||
        !this._internalAnimations[i].spriteSheet.complete
      )
        return false;
    return this.overlay &&
      ((this.overlay.deskImage && !this.overlay.deskImage.complete) ||
        (this.overlay.keyBoardImage && !this.overlay.keyBoardImage.complete) ||
        (this.overlay.pcImage && !this.overlay.pcImage.complete))
      ? false
      : true;
  };
  proto.setPaused = function (paused) {
    this.paused = paused;
    for (let i = 0; i < this._internalAnimations.length; i++)
      this._internalAnimations[i].setPaused(paused);
  };
  // Trạng thái phát đọc từ LỚP 0 (các lớp luôn đồng bộ) — key = format save.
  proto.saveState = function () {
    const state = {};
    state.currentFrame = this._internalAnimations[0].currentAnimationFrame;
    state.currentAnimation = this._internalAnimations[0].currentAnimation;
    state.storyBoard = this._internalAnimations[0].currentStoryBoard;
    state.paused = this._internalAnimations[0].paused;
    state.alpha = this._internalAnimations[0].alpha;
    return state;
  };
  // Bơm trạng thái cho MỌI lớp; tên animation/storyboard không có trong spriteSheet
  // (save từ bản cũ/mod) được thay bằng "loop" cho an toàn.
  // tmpF: object animation tra theo tên → (bên dưới) tên hợp lệ tìm thấy trong _animations.
  proto.loadState = function (state) {
    let tmpF, storyBoard, j, animName;

    if (state)
      for (let i = 0; i < this._internalAnimations.length; i++) {
        this._internalAnimations[i].currentStoryBoard = state.storyBoard;
        this._internalAnimations[i].currentAnimationFrame = state.currentFrame;
        tmpF = this._internalAnimations[i].spriteSheet.getAnimation(state.currentAnimation);
        this._internalAnimations[i]._animation = tmpF;
        this._internalAnimations[i].currentAnimation = state.currentAnimation;
        if (this._internalAnimations[i].currentStoryBoard)
          for (
            storyBoard = this._internalAnimations[i].currentStoryBoard, j = 0;
            j < storyBoard.length;
            j++
          )
            (tmpF = this._internalAnimations[i].spriteSheet._animations.first(function (name) {
              return name === storyBoard[j];
            })) || (storyBoard[j] = "loop");
        if (this._internalAnimations[i].currentAnimation) {
          ((animName = this._internalAnimations[i].currentAnimation),
            (tmpF = this._internalAnimations[i].spriteSheet._animations.first(function (name) {
              return name === animName;
            })));
          tmpF ||
            ((this._internalAnimations[i].currentAnimation = "loop"),
            (this._internalAnimations[i]._animation = this._internalAnimations[
              i
            ].spriteSheet.getAnimation(this._internalAnimations[i].currentAnimation)),
            (this._internalAnimations[i].currentAnimationFrame = 0));
        }
        this._internalAnimations[i]._normalizeFrame();
        this._internalAnimations[i].paused = state.paused;
        this._internalAnimations[i].alpha = state.alpha;
      }
  };
  proto.stop = function () {
    for (let i = 0; i < this._internalAnimations.length; i++) this._internalAnimations[i].stop();
  };
  proto.gotoAndPlay = function (animationName) {
    for (let i = 0; i < this._internalAnimations.length; i++)
      this._internalAnimations[i].gotoAndPlay(animationName);
  };
  proto.gotoAndStop = function (animationName) {
    for (let i = 0; i < this._internalAnimations.length; i++)
      this._internalAnimations[i].gotoAndStop(animationName);
  };
  // Phát chuỗi storyboard: gán CÙNG tham chiếu mảng cho từng lớp rồi chạy entry đầu.
  proto.playStoryBoard = function (storyBoard) {
    for (let i = 0; i < this._internalAnimations.length; i++)
      if ((this._internalAnimations[i].currentStoryBoard = storyBoard) && storyBoard.length) {
        let firstEntry = storyBoard[0];
        "#stop" == firstEntry
          ? this._internalAnimations[i]._stopAnimation()
          : this._internalAnimations[i].gotoAndPlay(firstEntry);
      } else this._internalAnimations[i].stop();
  };
  // Mọi lớp đứng yên ở frame cuối của animation hiện tại.
  proto._stopAnimation = function () {
    for (let i = 0; i < this._internalAnimations.length; i++) {
      let lastFrame = this._internalAnimations[i]._animation.frames.last();
      this._internalAnimations[i].gotoAndStop(lastFrame);
    }
  };
  // Lớp 0 chuyển tiếp về đây; khi storyboard cạn (hoặc chỉ còn "#stop") báo tiếp
  // onAnimationEnded của composite (CharacterOverlay.endedAnimation).
  proto.onAnimationEnd = function (animation, endedName) {
    if (
      this.onAnimationEnded &&
      (0 == animation.currentStoryBoard.length ||
        (1 == animation.currentStoryBoard.length && "#stop" === animation.currentStoryBoard[0]))
    )
      this.onAnimationEnded(animation, endedName);
  };
  proto._tick = function () {
    for (let i = 0; i < this._internalAnimations.length; i++) this._internalAnimations[i]._tick();
  };
  // Ghép mọi lớp vào canvas cache (chỉ khi đổi frame): đồng bộ frame/_animation của
  // từng lớp theo LỚP 0 rồi vẽ chồng; ảnh bàn + bàn phím chèn sau lớp quần (index 1
  // khi >2 lớp; sau lớp 0 khi đúng 2 lớp; sau lớp duy nhất khi 1 lớp), PC vẽ trên cùng.
  proto.draw = function (ctx, ignoreCache) {
    const frameNr = this._internalAnimations[0].currentFrame;
    if (!this.isAllLoaded() || undefined === this._internalAnimations[0].baseImage) return true;
    this.cachedFrame ||
      ((this.cachedFrame = document.createElement("canvas")),
      (this.cachedFrame.width = this._internalAnimations[0].baseImage.naturalWidth),
      (this.cachedFrame.height = this._internalAnimations[0].baseImage.naturalHeight));
    if (this.cachedFrame.frameNr !== frameNr) {
      const cacheContext = this.cachedFrame.getContext("2d");
      cacheContext.clearRect(0, 0, this.cachedFrame.width, this.cachedFrame.height);
      for (let i = 0, count = this._internalAnimations.length; i < count; i++)
        ((this._internalAnimations[i].currentFrame = this._internalAnimations[0].currentFrame),
          (this._internalAnimations[i].currentAnimationFrame =
            this._internalAnimations[0].currentAnimationFrame),
          (this._internalAnimations[i]._animation = this._internalAnimations[0]._animation),
          this._internalAnimations[i].draw(cacheContext, ignoreCache, undefined),
          ((1 === i && 2 < count) || 1 === count || (0 === i && 2 === count)) &&
            this.overlay &&
            (this.overlay.deskImage && cacheContext.drawImage(this.overlay.deskImage, 0, 0),
            this.overlay.keyBoardImage && cacheContext.drawImage(this.overlay.keyBoardImage, 0, 0)));
      this.overlay && this.overlay.pcImage && cacheContext.drawImage(this.overlay.pcImage, 0, 0);
      this.cachedFrame.frameNr = frameNr;
    }
    this.cachedFrame &&
      0 < this.cachedFrame.width &&
      0 < this.cachedFrame.height &&
      ctx.drawImage(this.cachedFrame, this.x, this.y);
    return true;
  };
})();

publishRuntime({
  get CompositeBitmapAnimation() {
    return CompositeBitmapAnimation;
  },
  set CompositeBitmapAnimation(value) {
    CompositeBitmapAnimation = value;
  },
});

export { CompositeBitmapAnimation };
