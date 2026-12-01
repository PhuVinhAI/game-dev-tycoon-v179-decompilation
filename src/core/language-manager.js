/**
 * LanguageMgr — áp dụng ngôn ngữ đã lưu local.
 */

import { Localization } from "./localization.js";
import { GameManager } from "./game-manager.js";
import { publishRuntime } from "../runtime/compatibility.js";

let LanguageMgr = {};
(function () {
  const mgr = LanguageMgr;
  mgr.init = function () {
    Localization.setLanguage(GameManager.getPreferredLanguage());
  };
})();
LanguageMgr.init();

publishRuntime({
  get LanguageMgr() {
    return LanguageMgr;
  },
  set LanguageMgr(value) {
    LanguageMgr = value;
  },
});

export { LanguageMgr };
