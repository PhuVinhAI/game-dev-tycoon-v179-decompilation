/**
 * ProgressBarVisual — thanh tiến độ CreateJS (Shape) vẽ lại mỗi tick:
 * nền xám bo góc + phần fill theo this.progress (0-1).
 * isHorizontal = true: fill ngang từ trái; false: fill dọc từ đáy lên.
 */

import { publishRuntime } from "../../runtime/compatibility.js";

let ProgressBarVisual = function () {
  this.initialize();
};
(function () {
  ProgressBarVisual.prototype = new createjs.Shape();
  const proto = ProgressBarVisual.prototype;
  proto.width = 100;
  proto.height = 20;
  proto.progress = 0;
  proto.color = "darkblue";
  proto.isHorizontal = true;
  proto.onTick = function () {
    let barWidth, barHeight, graphics, fillY, filled;
    if (0 != this.alpha) {
      ((barWidth = this.width), (barHeight = this.height), (graphics = this.graphics));
      graphics.clear();
      graphics.beginFill("#A0A0A0");
      graphics.drawRoundRect(0, 0, barWidth, barHeight, 2);
      graphics.beginFill(this.color);
      ((fillY = 1), (barWidth = barWidth - 2), (barHeight = barHeight - 2));
      if (this.isHorizontal) barWidth *= this.progress.clamp(0, 1);
      else {
        ((filled = barHeight * this.progress.clamp(0, 1)),
          (fillY = barHeight - filled + 1),
          (barHeight = filled));
      }
      graphics.drawRoundRect(1, fillY, barWidth, barHeight, 2);
      graphics.closePath();
    }
  };
})();

publishRuntime({
  get ProgressBarVisual() {
    return ProgressBarVisual;
  },
  set ProgressBarVisual(value) {
    ProgressBarVisual = value;
  },
});

export { ProgressBarVisual };
