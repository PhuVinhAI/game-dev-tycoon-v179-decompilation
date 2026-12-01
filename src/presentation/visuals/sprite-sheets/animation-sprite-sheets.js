/**
 * AnimationSpriteSheets — catalog định nghĩa sprite sheet cho mọi animation nhân vật/
 * thiết bị (images, frames, animations, targetFPS, baseImage) — SpriteSheetX và
 * BitmapAnimationX đọc các định nghĩa này theo tên.
 *
 * File này chỉ khai báo namespace/API chung. Hai file data lowres/hires tự bọc IIFE
 * riêng và tự kiểm tra PlatformShim.ISLOWRES, nên không còn fragment vắt qua file.
 *
 * QUIRK GIỮ NGUYÊN: getAllImages trả mảng RỖNG — ảnh animation không được preload
 * qua ResourceManager (FlippingCounter.getAllImages thì trả danh sách thật).
 */

import { publishRuntime } from "../../../runtime/compatibility.js";

let AnimationSpriteSheets = {};
(function () {
  const a = AnimationSpriteSheets;
  a.getAllImages = function () {
    return [];
  };
})();

publishRuntime({
  get AnimationSpriteSheets() {
    return AnimationSpriteSheets;
  },
  set AnimationSpriteSheets(value) {
    AnimationSpriteSheets = value;
  },
});

export { AnimationSpriteSheets };
