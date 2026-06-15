/**
 * BitmapAnimationFactory lắp animation nhân vật từ nhiều lớp sprite sheet.
 * Phụ thuộc AnimationSpriteSheets, SpriteSheetX, BitmapAnimationX,
 * CompositeBitmapAnimation, CharacterOrientation, VisualsManager và CanvasManager.
 */
var BitmapAnimationFactory = {
    // Cổng chính: tạo animation theo key (thinking/typing/sitBack/drawNotepad/screen),
    // scale theo globalScale (riêng screen tự scale bên trong).
    createAnimation: function(animationKey, speedFactor, orientation, bodyVariant, headVariant) {
      var animation, scale = CanvasManager.globalScale;
      switch (animationKey) {
        case "thinking":
          animation = BitmapAnimationFactory.createThinkingAnimation(speedFactor, orientation, bodyVariant, headVariant);
          animation.scaleX = scale;
          animation.scaleY = scale;
          break;
        case "typing":
          animation = BitmapAnimationFactory.createTypingAnimation(speedFactor, orientation, bodyVariant, headVariant);
          animation.scaleX = scale;
          animation.scaleY = scale;
          break;
        case "sitBack":
          animation = BitmapAnimationFactory.createIdleAnimation(speedFactor, orientation, bodyVariant, headVariant);
          animation.scaleX = scale;
          animation.scaleY = scale;
          break;
        case "drawNotepad":
          animation = BitmapAnimationFactory.createNotepadAnimation(speedFactor, orientation, bodyVariant, headVariant);
          animation.scaleX = scale;
          animation.scaleY =
            scale;
          break;
        case "screen":
          animation = BitmapAnimationFactory.createScreenAnimation(speedFactor, orientation)
      }
      return animation
    },
    // Tách trà cho nhân vật ngồi hướng SE (level 2 dùng sprite riêng).
    createTeaCupAnimation: function(speedFactor) { return 2 === GameManager.company.currentLevel ? new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.teaCupImageLevel2), speedFactor) : new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.teaCupImage), speedFactor) },
    // Màn hình máy tính nhấp nháy sau lưng nhân vật — chỉ hướng NW, offset riêng từng level.
    createScreenAnimation: function(speedFactor, orientation) {
      var scale = CanvasManager.globalScale;
      if (orientation === CharacterOrientation.NW) {
        if (1 === GameManager.company.currentLevel) {
          var screenAnim = new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.typingScreenL1),
            speedFactor);
          screenAnim.x = VisualsManager.toScreenCoordinates(12, scale);
          screenAnim.scaleX = scale;
          screenAnim.scaleY = scale;
          return screenAnim
        }
        if (2 === GameManager.company.currentLevel) return screenAnim = new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.typingScreenL2), speedFactor), screenAnim.x = VisualsManager.toScreenCoordinates(-1, scale), screenAnim.y = VisualsManager.toScreenCoordinates(-17, scale), screenAnim.scaleX = scale, screenAnim.scaleY = scale, screenAnim;
        if (3 === GameManager.company.currentLevel) return screenAnim = new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.typingScreenL3), speedFactor), screenAnim.x = VisualsManager.toScreenCoordinates(-16, scale), screenAnim.y = VisualsManager.toScreenCoordinates(-35,
          scale), screenAnim.scaleX = scale, screenAnim.scaleY = scale, screenAnim;
        if (4 === GameManager.company.currentLevel) return screenAnim = new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets.typingScreenL4), speedFactor), screenAnim.x = VisualsManager.toScreenCoordinates(-4, scale), screenAnim.y = VisualsManager.toScreenCoordinates(-39, scale), screenAnim.scaleX = scale, screenAnim.scaleY = scale, screenAnim
      }
    },
    createThinkingAnimation: function(speedFactor, orientation, bodyVariant, headVariant) { return this._createAnimation(speedFactor, orientation, bodyVariant, headVariant, "thinking") },
    createNotepadAnimation: function(speedFactor, orientation, bodyVariant, headVariant) { return this._createAnimation(speedFactor, orientation, bodyVariant, headVariant, "notepad") },
    createIdleAnimation: function(speedFactor, orientation, bodyVariant, headVariant) {
      return this._createAnimation(speedFactor,
        orientation, bodyVariant, headVariant, "idle")
    },
    createTypingAnimation: function(speedFactor, orientation, bodyVariant, headVariant) { return this._createAnimation(speedFactor, orientation, bodyVariant, headVariant, "typing") },
    // Lắp composite 5 lớp theo hướng ngồi: chair → pants (head > 8 dùng C9) → hand (theo
    // bảng chỉ số head: 4/7→C4, 5/8→C5, 9/11→C9, 10→C10, 12→C12, còn lại C1) → body
    // (theo bodyVariant, mặc định 1) → head (theo headVariant, mặc định 1).
    // tmpB (tham số): (1) hướng ngồi NW/SE → (2) CompositeBitmapAnimation đang lắp.
    _createAnimation: function(speedFactor, tmpB, bodyVariant, headVariant, prefix) {
      tmpB === CharacterOrientation.NW ? (tmpB = new CompositeBitmapAnimation, tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC1_chair"]), speedFactor)), 8 < headVariant ? tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC9_pants"]), speedFactor)) : tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC1_pants"]), speedFactor)), 4 ===
        headVariant || 7 === headVariant ? tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC4_hand"]), speedFactor)) : 5 === headVariant || 8 === headVariant ? tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC5_hand"]), speedFactor)) : 9 === headVariant || 11 === headVariant ? tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC9_hand"]), speedFactor)) : 10 === headVariant ? tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC10_hand"]), speedFactor)) : 12 === headVariant ? tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix +
          "BackC12_hand"]), speedFactor)) : tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC1_hand"]), speedFactor)), void 0 === bodyVariant && (bodyVariant = 1), tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC" + bodyVariant + "_body"]), speedFactor)), void 0 === headVariant && (headVariant = 1), tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "BackC" + headVariant + "_head"]), speedFactor))) : (tmpB = new CompositeBitmapAnimation, tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC1_chair"]), speedFactor)), 8 < headVariant ? tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix +
        "FrontC9_pants"]), speedFactor)) : tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC1_pants"]), speedFactor)), 4 === headVariant || 7 === headVariant ? tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC4_hand"]), speedFactor)) : 5 === headVariant || 8 === headVariant ? tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC5_hand"]), speedFactor)) : 9 === headVariant || 11 === headVariant ? tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC9_hand"]), speedFactor)) : 10 === headVariant ? tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix +
        "FrontC10_hand"]), speedFactor)) : 12 === headVariant ? tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC12_hand"]), speedFactor)) : tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC1_hand"]), speedFactor)), void 0 === bodyVariant && (bodyVariant = 1), tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC" + bodyVariant + "_body"]), speedFactor)), void 0 === headVariant && (headVariant = 1), tmpB.addAnimation(new BitmapAnimationX(new SpriteSheetX(AnimationSpriteSheets[prefix + "FrontC" + headVariant + "_head"]), speedFactor)));
      return tmpB
    }
  };
