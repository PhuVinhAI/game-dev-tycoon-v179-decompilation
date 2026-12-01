/**
 * Localization — từ điển i18n + xử lý token ll:{} trong HTML.
 * Key tra cứu = "<chuỗi gốc>°°<comment>" (comment phân biệt ngữ cảnh,
 * vd "Action".localize("genre")). Dữ liệu dịch lấy từ global Languages
 * (i18n/languages.js). Thêm String.prototype.localize cho toàn game.
 * Khi ngôn ngữ là "en" thì active = false → trả nguyên chuỗi gốc.
 */

import { PlatformShim } from "./platform-shim.js";
import { Logger } from "./logger.js";
import { publishRuntime, runtimeGlobals } from "../runtime/compatibility.js";

let Localization = {};
(function () {
  let active;

  const loc = Localization;
  loc.dict = {};
  loc.keys = [];
  String.prototype.localize = function (comment) {
    return loc.localize(this.toString(), comment);
  };
  // Tra bản dịch: thử key đủ (text°°comment) → key không comment → key cùng prefix
  loc.localize = function (text, comment) {
    if (active) {
      let key = text + "\u00b0\u00b0";
      comment && (key += comment);
      let idx = loc.keys.weakIndexOf(key);
      if (
        -1 != idx ||
        (comment && ((key = text + "\u00b0\u00b0"), (idx = loc.keys.weakIndexOf(key)), -1 != idx))
      ) {
        return loc.dict[idx];
      }
      const prefixKey = text + "\u00b0\u00b0";
      const matchKey = loc.keys.first(function (k) {
        return k.startsWith(prefixKey);
      });
      if (undefined != matchKey && ((idx = loc.keys.weakIndexOf(matchKey)), -1 != idx)) {
        return loc.dict[idx];
      }
    }
    return text;
  };
  // Thay các token "ll:{Chuỗi}" (kèm ",lc:{comment}" nếu có) trong HTML bằng bản dịch
  loc.processHtml = function (element) {
    const $el = $(element);
    let html = $el.html();
    for (let i = 0; -1 != (i = html.indexOf("ll:{", i));) {
      let end = html.indexOf("}", i + 1);
      let token = html.slice(i, end + 1);
      let label = token.slice(4, token.length - 1);
      let lcComment = null;
      let lcStart = html.indexOf(",lc:{", end);
      lcStart == end + 1 &&
        ((lcComment = html.slice(lcStart + 5, html.indexOf("}", lcStart))),
        (token += ",lc:{" + lcComment + "}"));
      html = html.replaceAll(token, PlatformShim.toStaticHtml(label.localize(lcComment)));
      i++;
    }
    PlatformShim.execUnsafeLocalFunction(function () {
      $el.html(html);
    });
  };
  // Nạp lại từ điển theo ngôn ngữ (en = tắt dịch); lỗi thì tắt dịch + log
  loc.invalidateLanguage = function (lang) {
    try {
      if (lang && "en" != lang) {
        active = true;
        const pack = Languages[lang];
        loc.keys = [];
        loc.dict = {};
        if (pack.values)
          for (let i = 0; i < pack.values.length; i++) {
            let entry = pack.values[i];
            let key = entry.value + "\u00b0\u00b0";
            entry.comment && (key += entry.comment);
            loc.keys.push(key);
            loc.dict[loc.keys.length - 1] = entry.translation;
          }
      } else active = false;
    } catch (err) {
      const errNum = err ? err.number : null;
      active = false;
      Logger.LogInfo("invalidateLanguage failed", err);
    }
  };
  loc.isRTLLanguage = function (lang) {
    lang || (lang = runtimeGlobals.GameManager.getPreferredLanguage());
    return "arsa" == lang;
  };
  // Đặt ngôn ngữ: nạp từ điển + locale timeago + chèn css RTL nếu cần (arsa)
  loc.setLanguage = function (lang) {
    loc.invalidateLanguage(lang);
    if (lang)
      try {
        requireLoad(
          ["./libs/locales/jquery.timeago." + lang + ".js"],
          function () {},
          function () {}
        );
      } catch (e) {}
    loc.isRTLLanguage(lang) &&
      ((lang = document.createElement("link")),
      lang.setAttribute("rel", "stylesheet"),
      lang.setAttribute("type", "text/css"),
      lang.setAttribute("href", "./css/rtl.css"),
      document.getElementsByTagName("head")[0].appendChild(lang));
  };
})();

publishRuntime({
  get Localization() {
    return Localization;
  },
  set Localization(value) {
    Localization = value;
  },
});

export { Localization };
