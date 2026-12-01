/**
 * AnimationSpriteSheets — catalog định nghĩa sprite sheet cho mọi animation nhân vật/
 * thiết bị (images, frames, animations, targetFPS, baseImage) — SpriteSheetX và
 * BitmapAnimationX đọc các định nghĩa này theo tên.
 *
 * Hai module dữ liệu lowres/hires kiểm tra PlatformShim.ISLOWRES trước khi
 * gắn dữ liệu tương ứng vào catalog chung.
 *
 * QUIRK GIỮ NGUYÊN: getAllImages trả mảng RỖNG — ảnh animation không được preload
 * qua ResourceManager (FlippingCounter.getAllImages thì trả danh sách thật).
 */

import { publishRuntime } from "../../../runtime/compatibility.js";

let AnimationSpriteSheets = {};
const a = AnimationSpriteSheets;
a.getAllImages = function () {
  return [];
};

publishRuntime({
  get AnimationSpriteSheets() {
    return AnimationSpriteSheets;
  },
  set AnimationSpriteSheets(value) {
    AnimationSpriteSheets = value;
  },
});

export { AnimationSpriteSheets };
