/**
 * PointsDisplayVisual — bóng tròn hiển thị điểm (design/tech/research) trong
 * lúc phát triển game: hình tròn màu + số điểm ở giữa + nhãn caption bên dưới.
 * pulse(): hiệu ứng lóe sáng lan ra khi cộng điểm. Text được cache khi bật
 * chế độ performance (SettingsGameplay.isTextCacheEnabled).
 */

import { UI } from "../ui/init.js";
import { SettingsGameplay } from "../../core/settings-gameplay.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let PointsDisplayVisual = function (color, textColor, caption) {
  this.initialize();
  this.innerContainer = new createjs.Container();
  this.mainShape = new createjs.Shape();
  this.innerContainer.addChild(this.mainShape);
  const fontFamily = UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans";
  this.text = new createjs.Text("0", "14pt {0}".format(fontFamily), textColor);
  this.text.textAlign = "center";
  this.text.textBaseline = "middle";
  this.text.lineHeight = this.text.getMeasuredLineHeight();
  SettingsGameplay.isTextCacheEnabled()
    ? (this.text.cache(-50, -50, 100, 100), (this.textIsCached = true))
    : (this.text.uncache(), (this.textIsCached = false));
  this.innerContainer.addChild(this.text);
  this.points = 0;
  this.size = 120;
  this.addChild(this.innerContainer);
  this.color = color;
  this.captionBorder = new createjs.Shape();
  this.innerContainer.addChild(this.captionBorder);
  this.captionText = new createjs.Text(caption, "10pt {0}".format(fontFamily), textColor);
  this.captionText.textBaseline = "alphabetic";
  this.captionText.direction = "rtl";
  this.captionText.lineHeight = this.captionText.getMeasuredLineHeight();
  this.captionText.lineWidth = this.captionText.getMeasuredWidth();
  this.innerContainer.addChild(this.captionText);
  this.isInvalid = true;
};
(function () {
  PointsDisplayVisual.prototype = new createjs.Container();
  const proto = PointsDisplayVisual.prototype;
  proto.updatePoints = function (points) {
    this.points = points;
  };
  // Hiệu ứng lóe: ellipse gradient phóng to → thu về, xong gọi onComplete
  proto.pulse = function (onComplete) {
    const pulseShape = new createjs.Shape();
    pulseShape.alpha = 0;
    const graphics = pulseShape.graphics;
    graphics.clear();
    const radius = this.size / 4;
    graphics.beginRadialGradientFill(
      [this.color, this.color, this.color, "white", this.color, "transparent"],
      [0, 0.8, 0.85, 0.86, 0.9, 1],
      radius,
      radius,
      0,
      radius,
      radius,
      radius
    );
    graphics.drawEllipse(0, 0, this.size / 2, this.size / 2);
    graphics.closePath();
    this.addChildAt(pulseShape, 0);
    const offset = (0.4 * this.size) / 4;
    pulseShape.scaleX = 1.4;
    pulseShape.scaleY = 1.4;
    pulseShape.x = -offset;
    pulseShape.y = -offset;
    createjs.Tween.get(pulseShape).to({ alpha: 0.8 }, 100).wait(200).to({ alpha: 0 }, 100);
    createjs.Tween.get(pulseShape)
      .to({ scaleX: 1, scaleY: 1, x: 0, y: 0 }, 400)
      .call(function () {
        pulseShape.parent.removeChild(pulseShape);
        onComplete && onComplete();
      });
  };
  // Mỗi tick: vẽ lại nếu invalid + đồng bộ số điểm vào text (cache lại nếu cần)
  proto.onTick = function () {
    this.isInvalid &&
      (this.drawMainShape(), (this.text.y = this.size / 4), (this.text.x = this.size / 4));
    this.text.text != Math.floor(this.points) &&
      ((this.text.text = Math.floor(this.points)),
      SettingsGameplay.isTextCacheEnabled()
        ? (this.textIsCached || (this.text.cache(-50, -50, 100, 100), (this.textIsCached = true)),
          this.text.updateCache())
        : this.text.uncache());
    this.isInvalid = false;
  };
  // Vẽ bóng tròn chính + khung caption bo góc bên dưới
  proto.drawMainShape = function () {
    const mainGraphics = this.mainShape.graphics;
    mainGraphics.clear();
    mainGraphics.beginFill(this.color);
    mainGraphics.setStrokeStyle(2);
    mainGraphics.beginStroke("black");
    mainGraphics.drawEllipse(0, 0, this.size / 2, this.size / 2);
    mainGraphics.closePath();
    const captionWidth = this.captionText.lineWidth || this.captionText.getMeasuredWidth(),
      captionHeight = this.captionText.lineHeight || this.captionText.getMeasuredLineHeight(),
      borderGraphics = this.captionBorder.graphics;
    borderGraphics.clear();
    borderGraphics.beginFill(this.color);
    borderGraphics.setStrokeStyle(1);
    borderGraphics.beginStroke("black");
    const captionX = this.size / 4 - captionWidth / 2,
      captionY = this.size / 2 + 5;
    borderGraphics.drawRoundRect(captionX - 5, captionY, captionWidth + 10, captionHeight + 10, 2);
    borderGraphics.closePath();
    0 === this.captionText.cacheID &&
      ((this.captionText.x = captionX),
      (this.captionText.y = captionY + 10 + captionHeight / 2),
      SettingsGameplay.isTextCacheEnabled()
        ? this.captionText.cache(0, -15, 100, 25)
        : this.captionText.uncache());
  };
})();

publishRuntime({
  get PointsDisplayVisual() {
    return PointsDisplayVisual;
  },
  set PointsDisplayVisual(value) {
    PointsDisplayVisual = value;
  },
});

export { PointsDisplayVisual };
