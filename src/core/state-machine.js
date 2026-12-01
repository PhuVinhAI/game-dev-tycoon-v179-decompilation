/**
 * State — enum trạng thái của máy trạng thái game (GameManager.state).
 * Luồng chính: GameStarting → Idle → CreateGame → GameDefinition
 *              → PickWorkItems → ExecuteWorkItems → ReleaseGame
 * Cầu nối runtime công bố `State` cho các script mở rộng.
 */

import { publishRuntime } from "../runtime/compatibility.js";

let State = {
  GameStarting: "GameStarting",
  Idle: "Idle",
  CreateGame: "CreateGame",
  GameDefinition: "GameDefinition",
  PickWorkItems: "PickWorkItems",
  ExecuteWorkItems: "ExecuteWorkItems",
  ReleaseGame: "ReleaseGame",
};

publishRuntime({
  get State() {
    return State;
  },
  set State(value) {
    State = value;
  },
});

export { State };
