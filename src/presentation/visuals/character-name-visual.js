/**
 * CharacterNameVisual vẽ nhãn tên nghiêng cạnh bàn làm việc của nhân vật.
 * Global này cố ý implicit như bản gốc. Phụ thuộc createjs, UI font flag,
 * Missions, VisualsManager, CanvasManager và CharacterOrientation.
 */
CharacterNameVisual = function(character) { createjs.Container.apply(this, arguments);
  this.character = character;
  this.init() };
(function() {
  CharacterNameVisual.prototype = new createjs.Container;
  // Vẽ tên (id 0 = người chơi → rỗng) + nhãn "(tên mission)" nếu là chuyên gia; do-while
  // giảm cỡ chữ từ 24 tới khi vừa 280px thiết kế, vẽ thật ở 32pt rồi bù scale = cỡ/32;
  // nghiêng skewY -30 / skewX -60 theo mặt bàn, vị trí theo hướng ngồi.
  CharacterNameVisual.prototype.init = function() {
    this.removeAllChildren();
    // tmpB: bề rộng tối đa (280 thiết kế) → tỉ lệ scale (cỡ chữ vừa / 32).
    // tmpF: cỡ chữ đang dò → màu chữ (HSL xám 34).
    // tmpD: chuỗi font → Text đo thử → hậu tố expert ("\n(mission)") → Text vẽ thật.
    var displayName = 0 === this.character.id ? "" : this.character.name,
      tmpB = VisualsManager.toScreenCoordinates(280, CanvasManager.globalScaleIgnoringLowResBackground),
      fontFamily = UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans",
      tmpF = 24;
    do var tmpD = "bold {0}pt {1}".format(tmpF, fontFamily),
      tmpD = new createjs.Text(displayName, tmpD, "black"),
      tmpF = tmpF - 2; while (tmpD.getMeasuredWidth() > tmpB && 10 < tmpF);
    tmpB = tmpF / 32;
    tmpF = createjs.Graphics.getHSL(0, 0, 34);
    tmpD = this.character.flags.expert ?
      "{0}({1})".format("" != displayName ? "\n" : "", Missions.getMissionWithId(this.character.flags.expert).name) : "";
    // QUIRK: textBaseline = "alphabetical" — giá trị không hợp lệ (chuẩn là "alphabetic") — giữ.
    tmpD = new createjs.Text(displayName + tmpD, "bold 32pt {0}".format(fontFamily), tmpF);
    tmpD.textAlign = "center";
    tmpD.textBaseline = "alphabetical";
    this.addChildAt(tmpD, 0);
    this.scaleX = tmpB * CanvasManager.globalScale;
    this.scaleY = tmpB * CanvasManager.globalScale;
    switch (this.character.getOrientation()) {
      case CharacterOrientation.NW:
        this.skewY = -30;
        this.skewX = -60;
        this.x = VisualsManager.toScreenCoordinates(170, CanvasManager.globalScale);
        this.y = VisualsManager.toScreenCoordinates(230,
          CanvasManager.globalScale);
        break;
      case CharacterOrientation.SE:
        this.skewY = -30, this.skewX = -60, this.x = VisualsManager.toScreenCoordinates(-50, CanvasManager.globalScale), this.y = VisualsManager.toScreenCoordinates(90, CanvasManager.globalScale)
    }
  }
})();
