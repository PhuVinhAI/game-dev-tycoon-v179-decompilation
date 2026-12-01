/**
 * GameFlags — cờ tính năng + hằng số cân bằng gameplay toàn cục (đóng băng).
 * Phải load TRƯỚC polyfills (String.log dùng ghg6).
 * - ghg6: chế độ debug/dev (phím tắt: ` pause, 1-5 tốc độ, S/L save-load)
 * - ghg7/IS_STEAM: cờ phân phối cũ, bản local luôn tắt
 * - *_DURATION_FACTOR / *_POINTS_FACTOR: hệ số thời gian & điểm theo cỡ game
 */

import { publishRuntime } from "../runtime/compatibility.js";

let GameFlags = {
  ghg6: true,
  TUTORIAL_DISABLED: false,
  CONFERENCE_DISABLED: false,
  GAME_OVER_DISABLED: false,
  BUBBLE_SOUND_AT_SPAWN_TIME: true,
  BUBBLE_SOUND_AT_END_OF_ANIMATION: true,
  SMALL_GAME_DURATION_FACTOR: 1,
  MEDIUM_GAME_DURATION_FACTOR: 2,
  LARGE_GAME_DURATION_FACTOR: 3,
  AAA_GAME_DURATION_FACTOR: 6,
  MULTIPLATFORM_DURATION_FACTOR: 1.45,
  MULTIPLATFORM_WEIGHTING: 0.7,
  SMALL_GAME_POINTS_FACTOR: 1,
  MEDIUM_GAME_POINTS_FACTOR: 1.2,
  LARGE_GAME_POINTS_FACTOR: 1.4,
  AAA_GAME_POINTS_FACTOR: 1.8,
  CONSOLE_SALES_LENGTH: 144,
  TEXT_CACHING: false,
  MAIN_MISSIONS_PER_GAME: 9,
  RANDOMIZE_TOPICS: true,
  SHOW_FPS: true,
  GROUP_POINTS: true,
  SKIP_FRAME: false,
  ESC_MENU: false,
  RCLICK_MENU: false,
  ARM_VERSION: false,
  LIMIT_SPAWN_SOUNDS: false,
  LIMIT_SOUND_INSTANCE: false,
  IS_LOW_RES: false,
  ghg7: false,
  SLOWDOWN_BASEIMAGE: false,
  IS_STEAM: false,
  G782: false,
};
GameFlags = Object.freeze(GameFlags);

publishRuntime({
  get GameFlags() {
    return GameFlags;
  },
  set GameFlags(value) {
    GameFlags = value;
  },
});

export { GameFlags };
