/**
 * HypePointsVisual — hộp đỏ hiển thị điểm hype (vd "Hype 400") trên canvas
 * (CreateJS Container gồm khung bo góc + text trắng căn giữa).
 */

import { UI } from "../ui/init.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let HypePointsVisual = function () {
  this.initialize();
  this.width = 150;
  this.height = 30;
  this.border = new createjs.Shape();
  this.addChild(this.border);
  this.text = new createjs.Text(
    "Hype 400",
    "14pt {0}".format(UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans"),
    "white"
  );
  this.text.textAlign = "center";
  this.text.textBaseline = "middle";
  this.text.x = this.width / 2;
  this.text.y = this.height / 2 - 2;
  this.text.maxWidth = this.width - 10;
  this.addChild(this.text);
  this._redraw();
};
(function () {
  HypePointsVisual.prototype = new createjs.Container();
  const proto = HypePointsVisual.prototype;
  proto.updateText = function (value) {
    this.text.text = value;
  };
  proto._redraw = function () {
    const width = this.width,
      height = this.height,
      graphics = this.border.graphics;
    graphics.clear();
    const fillColor = createjs.Graphics.getRGB(204, 0, 51, 0.7);
    graphics.beginFill(fillColor);
    graphics.setStrokeStyle(2);
    graphics.beginStroke("black");
    graphics.drawRoundRect(0, 0, width, height, 2);
    graphics.closePath();
  };
})();

publishRuntime({
  get HypePointsVisual() {
    return HypePointsVisual;
  },
  set HypePointsVisual(value) {
    HypePointsVisual = value;
  },
});

export { HypePointsVisual };
