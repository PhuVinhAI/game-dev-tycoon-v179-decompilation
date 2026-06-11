/**
 * CircularProgressVisual — vòng tròn tiến độ (CreateJS Shape) dùng cho nút
 * boost nhân vật: cung nền (bgColor) + cung tiến độ (fgColor) theo độ 0-360.
 * Chỉ vẽ lại khi invalidate() được gọi (cờ invalid, kiểm tra mỗi tick).
 */
var CircularProgressVisual = function() { this.maxValue = this.angleArc = 360;
  this.minValue = 0;
  this.bgColor = "red";
  this.fgColor = "blue";
  this.radius = 20;
  this.lineWidth = 10;
  this.updateValue(0);
  this.startAngle = 1.5 * Math.PI;
  createjs.Shape.apply(this, arguments) };
(function() {
  CircularProgressVisual.prototype = new createjs.Shape;
  var proto = CircularProgressVisual.prototype;
  proto.onTick = function() { this.invalid && (this._redraw(), this.invalid = !1) };
  proto.invalidate = function() { this.invalid = !0 };
  // Đặt giá trị theo độ (0-360); 0 hoặc 360 = cung tròn khép kín tại startAngle
  proto.updateValue = function(degrees) { this.value = degrees;
    this.endAngle = 0 === degrees || 360 === degrees ? this.startAngle : (this.value - 90) / 180 * Math.PI };
  var TWO_PI = 2 * Math.PI;
  proto._redraw = function() {
    var graphics = this.graphics;
    graphics.clear();
    graphics.setStrokeStyle(this.lineWidth);
    this.bgColor && (graphics.beginStroke(this.bgColor), graphics.arc(this.radius, this.radius, this.radius,
      0, TWO_PI));
    graphics.beginStroke(this.fgColor);
    graphics.arc(this.radius, this.radius, this.radius, this.startAngle, this.endAngle)
  }
})();
