/**
 * GameState — enum vòng đời một tựa game đang phát triển.
 * notStarted → concept (lên ý tưởng) → development (đang code)
 * → publishing (chờ phát hành) → released (đã ra mắt).
 * Giá trị số được lưu trong save game — KHÔNG đổi.
 */
"use strict";
import { publishRuntime } from "../../runtime/compatibility.js";

let GameState = { notStarted: 0, concept: 1, development: 2, publishing: 3, released: 4 };

publishRuntime({
  get GameState() {
    return GameState;
  },
  set GameState(value) {
    GameState = value;
  },
});

export { GameState };
