/**
 * ProgressBarVisual — thanh tiến độ CreateJS (Shape) vẽ lại mỗi tick:
 * nền xám bo góc + phần fill theo this.progress (0-1).
 * isHorizontal = true: fill ngang từ trái; false: fill dọc từ đáy lên.
 */
var ProgressBarVisual = function() { this.initialize() };
(function() { ProgressBarVisual.prototype = new createjs.Shape; var proto = ProgressBarVisual.prototype;
  proto.width = 100;
  proto.height = 20;
  proto.progress = 0;
  proto.color = "darkblue";
  proto.isHorizontal = !0;
  proto.onTick = function() { if (0 != this.alpha) { var barWidth = this.width,
        barHeight = this.height,
        graphics = this.graphics;
      graphics.clear();
      graphics.beginFill("#A0A0A0");
      graphics.drawRoundRect(0, 0, barWidth, barHeight, 2);
      graphics.beginFill(this.color); var fillY = 1,
        barWidth = barWidth - 2,
        barHeight = barHeight - 2; if (this.isHorizontal) barWidth *= this.progress.clamp(0, 1);
      else { var filled = barHeight * this.progress.clamp(0, 1),
        fillY = barHeight - filled + 1,
        barHeight = filled; }
      graphics.drawRoundRect(1, fillY, barWidth, barHeight, 2);
      graphics.closePath() } } })();
