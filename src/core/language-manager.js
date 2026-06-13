/**
 * LanguageMgr — áp dụng ngôn ngữ đã lưu local.
 */
var LanguageMgr = {};
(function() {
  var mgr = LanguageMgr;
  mgr.init = function() { Localization.setLanguage(GameManager.getPreferredLanguage()) }
})();
LanguageMgr.init();
