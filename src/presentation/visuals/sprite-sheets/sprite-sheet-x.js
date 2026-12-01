/**
 * SpriteSheetX — mở rộng createjs.SpriteSheet, thêm 2 thuộc tính:
 * targetFPS (tốc độ khung hình mong muốn) và baseImage (ảnh nguồn).
 */

import { publishRuntime } from "../../../runtime/compatibility.js";

let SpriteSheetX = function (config) {
  createjs.SpriteSheet.apply(this, arguments);
  this.targetFPS = config.targetFPS;
  this.baseImage = config.baseImage;
};
(function () {
  SpriteSheetX.prototype = new createjs.SpriteSheet();
})();

publishRuntime({
  get SpriteSheetX() {
    return SpriteSheetX;
  },
  set SpriteSheetX(value) {
    SpriteSheetX = value;
  },
});

export { SpriteSheetX };
