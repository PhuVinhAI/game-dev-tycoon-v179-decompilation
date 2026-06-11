/**
 * State — enum trạng thái của máy trạng thái game (GameManager.state).
 * Luồng chính: GameStarting → Idle → CreateGame → GameDefinition
 *              → PickWorkItems → ExecuteWorkItems → ReleaseGame
 * Lưu ý: gán không có `var` (implicit global) — giữ nguyên như bản gốc.
 */
State = { GameStarting: "GameStarting", Idle: "Idle", CreateGame: "CreateGame", GameDefinition: "GameDefinition", PickWorkItems: "PickWorkItems", ExecuteWorkItems: "ExecuteWorkItems", ReleaseGame: "ReleaseGame" };
