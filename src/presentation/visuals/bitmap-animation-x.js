/**
 * BitmapAnimationX mở rộng createjs.BitmapAnimation với storyboard, save/load,
 * và cache khi vẽ frame.
 * Phụ thuộc GameManager.gameTime để tick theo thời gian game thay vì thời gian
 * thật. Được dùng bởi CharacterOverlay, ProjectWorkerVisual và factory animation.
 */
var BitmapAnimationX = function(spriteSheetDef,
    speedFactor) { this.speedFactor = 1;
    speedFactor && (this.speedFactor = speedFactor);
    createjs.BitmapAnimation.apply(this, arguments);
    this.targetFPS = spriteSheetDef.targetFPS;
    spriteSheetDef.baseImage && (!0 === GameFlags.SLOWDOWN_BASEIMAGE ? window.setTimeout(function(target) { target.baseImage = new Image;
      target.baseImage.src = spriteSheetDef.baseImage }, 1, this) : (this.baseImage = new Image, this.baseImage.src = spriteSheetDef.baseImage)) };
(function() {
  BitmapAnimationX.prototype = new createjs.BitmapAnimation;
  var proto = BitmapAnimationX.prototype;
  proto.setAlpha = function(alpha) { this.alpha = alpha };
  proto.setPaused = function(paused) { this.paused = paused };
  // Gói trạng thái phát (frame/animation/storyboard/paused/alpha) — key = format save.
  proto.saveState = function() { var state = {};
    state.currentFrame = this.currentAnimationFrame;
    state.currentAnimation = this.currentAnimation;
    state.storyBoard = this.currentStoryBoard;
    state.paused = this.paused;
    state.alpha = this.alpha; return state };
  proto.loadState = function(state) {
    state && (this.currentStoryBoard = state.storyBoard, this.currentAnimationFrame = state.currentFrame, this._animation = this.spriteSheet.getAnimation(state.currentAnimation),
      this.currentAnimation = state.currentAnimation, this._normalizeFrame(), this.paused = state.paused, this.alpha = state.alpha)
  };
  // Phát chuỗi animation nối tiếp (vd ["start","loop"] hay ["end","#stop"]).
  // QUIRK tái sử dụng tham số: storyBoard (mảng) → entry đầu tiên.
  proto.playStoryBoard = function(storyBoard) {
    (this.currentStoryBoard = storyBoard) && storyBoard.length ? (storyBoard = storyBoard[0], "#stop" == storyBoard ? this._stopAnimation() : this.gotoAndPlay(storyBoard)) : this.stop() };
  // "#stop": đứng yên ở frame cuối của animation hiện tại.
  proto._stopAnimation = function() { var lastFrame = this._animation.frames.last();
    this.gotoAndStop(lastFrame) };
  // createjs gọi khi một animation chạy hết: nhả entry storyboard kế tiếp; khi storyboard
  // cạn (hoặc chỉ còn "#stop") thì báo onAnimationEnded (CharacterOverlay.endedAnimation).
  proto.onAnimationEnd = function(animation, endedName) {
    if (this.currentStoryBoard && 0 < this.currentStoryBoard.length && (this.currentStoryBoard.splice(0, 1), 0 < this.currentStoryBoard.length)) {
      var nextEntry = this.currentStoryBoard[0];
      "#stop" == nextEntry ? this._stopAnimation() : this.gotoAndPlay(nextEntry)
    }
    if (this.onAnimationEnded && this.currentStoryBoard && (0 == this.currentStoryBoard.length || 1 == this.currentStoryBoard.length && "#stop" === this.currentStoryBoard[0])) this.onAnimationEnded(animation, endedName)
  };
  // Tick theo gameTime thay vì đồng hồ thật (tự dừng khi pause game).
  // tmpA: (1) số ms trôi qua (onFire nhân đôi) → (2) số frame cần tiến theo targetFPS × speedFactor.
  proto._tick = function() {
    if (!this.paused && this._lastFrameTime && this._animation) {
      var tmpA = GameManager.gameTime - this._lastFrameTime;
      this.onFire && (tmpA *= 2);
      tmpA = Math.floor(tmpA * this.speedFactor / (1E3 / this.targetFPS[this._animation.name]));
      if (0 < tmpA) {
        for (var i = 0; i < tmpA; i++) this._advanceCount++,
          this.advance();
        this._lastFrameTime = GameManager.gameTime
      }
    } else this._lastFrameTime = GameManager.gameTime
  };
  // Vẽ frame hiện tại; nếu có baseImage thì ghép nền + frame vào canvas cache theo frameNr.
  // tmpC (tham số): (1) cờ ignoreCache của createjs → (2) rect của frame.
  // tmpF (tham số): luôn undefined từ ngoài → context 2d của canvas cache.
  // retryDepth: đệ quy chờ spriteSheet._calculateFrames, tối đa 10 lần.
  proto.draw = function(ctx, tmpC, tmpF, retryDepth) {
    if (this.DisplayObject_draw(ctx, tmpC)) return !0;
    this._normalizeFrame();
    var frame = this.spriteSheet.getFrame(this.currentFrame);
    if (null == frame) { if (10 < retryDepth) return;
      this.spriteSheet._calculateFrames(); return this.draw(ctx, tmpC, tmpF, retryDepth ? ++retryDepth : 1) } tmpC = frame.rect;
    if (this.baseImage) return this.baseImage.complete && frame.image.complete && (this.cachedFrame || (this.cachedFrame = document.createElement("canvas"), this.cachedFrame.width =
      this.baseImage.naturalWidth, this.cachedFrame.height = this.baseImage.naturalHeight), this.cachedFrame.frameNr !== this.currentFrame && (tmpF = this.cachedFrame.getContext("2d"), tmpF.clearRect(0, 0, this.cachedFrame.width, this.cachedFrame.height), tmpF.drawImage(this.baseImage, 0, 0), tmpF.drawImage(frame.image, tmpC.x, tmpC.y, tmpC.width, tmpC.height, -frame.regX, -frame.regY, tmpC.width, tmpC.height), this.cachedFrame.frameNr = this.currentFrame), this.cachedFrame && 0 < this.cachedFrame.width && 0 < this.cachedFrame.height && ctx.drawImage(this.cachedFrame, 0, 0)), !0;
    frame.image.complete &&
      ctx.drawImage(frame.image, tmpC.x, tmpC.y, tmpC.width, tmpC.height, -frame.regX, -frame.regY, tmpC.width, tmpC.height);
    return !0
  }
})();
