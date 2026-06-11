/**
 * AnimationSpriteSheets — catalog định nghĩa sprite sheet cho mọi animation nhân vật/
 * thiết bị (images, frames, animations, targetFPS, baseImage) — SpriteSheetX và
 * BitmapAnimationX đọc các định nghĩa này theo tên.
 *
 * FRAGMENT — KHÔNG tự parse một mình được (xem REFACTOR_CHECKLIST):
 * file này MỞ IIFE và mở nhánh `if (PlatformShim.ISLOWRES) {` rồi DỪNG;
 * animation-sprite-sheets-lowres.js là thân nhánh if (data 1366px),
 * animation-sprite-sheets-hires.js mở đầu bằng `} else {` (data full-res) và ĐÓNG
 * cả if lẫn IIFE. Thứ tự 3 file trong build/parts.json là bắt buộc; chỉ verify
 * được qua bundle build.
 *
 * Alias `a` KHÔNG ĐƯỢC ĐỔI TÊN: hai file data lowres/hires (nằm trong cùng IIFE)
 * gán trực tiếp `a.<tênSprite> = {...}` — đổi tên ở đây là vỡ cả hai file data.
 *
 * QUIRK GIỮ NGUYÊN: getAllImages trả mảng RỖNG — ảnh animation không được preload
 * qua ResourceManager (FlippingCounter.getAllImages thì trả danh sách thật).
 */
var AnimationSpriteSheets = {};
(function() {
  var a = AnimationSpriteSheets;
  a.getAllImages = function() { return [] };
  if (PlatformShim.ISLOWRES) {
