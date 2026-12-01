/**
 * SaveGameData — header nhẹ của một slot save (hiện ở màn hình Load/Save).
 * Chỉ chứa metadata: tên công ty, tiền, fan, tuần, thời điểm lưu, có mod không,
 * chế độ pirate — KHÔNG phải toàn bộ save. parseFromHeaderData dựng từ JSON header.
 */
"use strict";
import { publishRuntime } from "../runtime/compatibility.js";

let SaveGameData = function (slot, companyName, cash, fans, currentWeek, saveTime, mods, pirateMode) {
  this.slot = slot;
  this.companyName = companyName;
  this.cash = cash;
  this.fans = fans;
  this.currentWeek = currentWeek;
  this.saveTime = saveTime;
  this.mods = mods;
  this.pirateMode = pirateMode;
};
// Dựng SaveGameData từ chuỗi/object header đã lưu trong DataStore (null nếu rỗng)
SaveGameData.parseFromHeaderData = function (slot, headerData) {
  if ("string" == typeof headerData || headerData instanceof String)
    headerData = JSON.parse(headerData);
  if (!headerData) return null;
  headerData.mods || (headerData.mods = false);
  return new SaveGameData(
    slot,
    headerData.name,
    headerData.cash,
    headerData.fans,
    headerData.currentWeek,
    headerData.date,
    headerData.mods,
    headerData.pirateMode
  );
};

publishRuntime({
  get SaveGameData() {
    return SaveGameData;
  },
  set SaveGameData(value) {
    SaveGameData = value;
  },
});

export { SaveGameData };
