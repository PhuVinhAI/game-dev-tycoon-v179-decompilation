/**
 * LanguageMgr — đồng bộ ngôn ngữ Steam → ngôn ngữ game.
 * Map tên ngôn ngữ Steam (vd "brazilian") sang mã locale của game (vd "ptbr").
 * Tự chạy init() ngay khi load file (dòng cuối).
 * Phụ thuộc: GameManager, DataStore, GameFlags, Steam, Localization.
 */
var LanguageMgr = {};
(function() {
  var mgr = LanguageMgr;
  mgr.map = { brazilian: "ptbr", bulgarian: "en", czech: "cs", danish: "en", dutch: "nl", english: "en", finnish: "en", french: "fr", german: "de", greek: "el", hungarian: "hu", italian: "it", japanese: "en", koreana: "en", norwegian: "en", polish: "pl", portuguese: "en", romanian: "en", russian: "ru", schinese: "zhcn", spanish: "es", swedish: "sv", tchinese: "zhcn", thai: "en", turkish: "tr", ukrainian: "uk" };
  mgr.gameLanguage = GameManager.getPreferredLanguage();
  mgr.steamGameLanguage = "english";
  mgr.storedSteamGameLanguage = DataStore.getValue("steamlanguage");
  // Nếu chạy bản Steam: lấy ngôn ngữ hiện tại từ Steam, lưu lại khi có thay đổi
  // và map sang locale game; cuối cùng áp dụng vào Localization.
  mgr.init = function() { GameFlags.IS_STEAM && (Steam.isAvailable() && (mgr.steamGameLanguage = Steam.getCurrentGameLanguage(), mgr.steamGameLanguage != mgr.storedSteamGameLanguage && (mgr.storedSteamGameLanguage = mgr.steamGameLanguage, DataStore.setValue("steamlanguage", mgr.storedSteamGameLanguage), mgr.gameLanguage != mgr.map[mgr.storedSteamGameLanguage] && (mgr.gameLanguage = mgr.map[mgr.storedSteamGameLanguage]))), GameManager.setPreferredLanguage(mgr.gameLanguage));
    Localization.setLanguage(GameManager.getPreferredLanguage()) }
})();
LanguageMgr.init();
