/**
 * GameFlags — global feature toggles and balance constants.
 * Extracted from monolith (Phase 2). Must load before polyfills (String.log uses ghg6).
 */
var GameFlags = {
  ghg6: !0,
  TUTORIAL_DISABLED: !1,
  CONFERENCE_DISABLED: !1,
  GAME_OVER_DISABLED: !1,
  BUBBLE_SOUND_AT_SPAWN_TIME: !0,
  BUBBLE_SOUND_AT_END_OF_ANIMATION: !0,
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
  TEXT_CACHING: !1,
  MAIN_MISSIONS_PER_GAME: 9,
  RANDOMIZE_TOPICS: !0,
  SHOW_FPS: !0,
  GROUP_POINTS: !0,
  SKIP_FRAME: !1,
  ESC_MENU: !1,
  RCLICK_MENU: !1,
  ARM_VERSION: !1,
  LIMIT_SPAWN_SOUNDS: !1,
  LIMIT_SOUND_INSTANCE: !1,
  IS_LOW_RES: !1,
  ghg7: !1,
  SLOWDOWN_BASEIMAGE: !1,
  IS_STEAM: !1,
  G782: !1,
  // Steam build overrides (duplicate keys in original — preserved)
  // DEV FORK: ghg6=!0 enables keyboard debug (`, 1-5 speed, S/L save/reload)
  ghg6: !0,
  TUTORIAL_DISABLED: !1,
  CONFERENCE_DISABLED: !1,
  GAME_OVER_DISABLED: !1,
  SHOW_FPS: !1,
  ESC_MENU: !0,
  IS_STEAM: !0,
};
GameFlags = Object.freeze(GameFlags);
