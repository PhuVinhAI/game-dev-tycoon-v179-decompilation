/**
 * SpriteSheetX — mở rộng createjs.SpriteSheet, thêm 2 thuộc tính:
 * targetFPS (tốc độ khung hình mong muốn) và baseImage (ảnh nguồn).
 */
var SpriteSheetX = function(config) { createjs.SpriteSheet.apply(this, arguments);
  this.targetFPS = config.targetFPS;
  this.baseImage = config.baseImage };
(function() { SpriteSheetX.prototype = new createjs.SpriteSheet })();
