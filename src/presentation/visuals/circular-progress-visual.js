/**
 * CircularProgressVisual — vòng tròn tiến độ (CreateJS Shape) dùng cho nút
 * boost nhân vật: cung nền (bgColor) + cung tiến độ (fgColor) theo độ 0-360.
 * Chỉ vẽ lại khi invalidate() được gọi (cờ invalid, kiểm tra mỗi tick).
 */

import { publishRuntime } from "../../runtime/compatibility.js";

let CircularProgressVisual = function () {
  this.maxValue = this.angleArc = 360;
  this.minValue = 0;
  this.bgColor = "red";
  this.fgColor = "blue";
  this.radius = 20;
  this.lineWidth = 10;
  this.updateValue(0);
  this.startAngle = 1.5 * Math.PI;
  createjs.Shape.apply(this, arguments);
};
(function () {
  CircularProgressVisual.prototype = new createjs.Shape();
  const proto = CircularProgressVisual.prototype;
  proto.onTick = function () {
    this.invalid && (this._redraw(), (this.invalid = false));
  };
  proto.invalidate = function () {
    this.invalid = true;
  };
  // Đặt giá trị theo độ (0-360); 0 hoặc 360 = cung tròn khép kín tại startAngle
  proto.updateValue = function (degrees) {
    this.value = degrees;
    this.endAngle =
      0 === degrees || 360 === degrees ? this.startAngle : ((this.value - 90) / 180) * Math.PI;
  };
  const TWO_PI = 2 * Math.PI;
  proto._redraw = function () {
    const graphics = this.graphics;
    graphics.clear();
    graphics.setStrokeStyle(this.lineWidth);
    this.bgColor &&
      (graphics.beginStroke(this.bgColor),
      graphics.arc(this.radius, this.radius, this.radius, 0, TWO_PI));
    graphics.beginStroke(this.fgColor);
    graphics.arc(this.radius, this.radius, this.radius, this.startAngle, this.endAngle);
  };
})();

publishRuntime({
  get CircularProgressVisual() {
    return CircularProgressVisual;
  },
  set CircularProgressVisual(value) {
    CircularProgressVisual = value;
  },
});

export { CircularProgressVisual };
