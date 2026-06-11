/**
 * Localization — từ điển i18n + xử lý token ll:{} trong HTML.
 * Key tra cứu = "<chuỗi gốc>°°<comment>" (comment phân biệt ngữ cảnh,
 * vd "Action".localize("genre")). Dữ liệu dịch lấy từ global Languages
 * (i18n/languages.js). Thêm String.prototype.localize cho toàn game.
 * Khi ngôn ngữ là "en" thì active = false → trả nguyên chuỗi gốc.
 */
var Localization = {};
(function () {
  var loc = Localization;
  loc.dict = {};
  loc.keys = [];
  String.prototype.localize = function (comment) {
    return loc.localize(this.toString(), comment);
  };
  // Tra bản dịch: thử key đủ (text°°comment) → key không comment → key cùng prefix
  loc.localize = function (text, comment) {
    if (active) {
      var key = text + '\u00b0\u00b0';
      comment && (key += comment);
      var idx = loc.keys.weakIndexOf(key);
      if (
        -1 != idx ||
        (comment &&
          ((key = text + '\u00b0\u00b0'), (idx = loc.keys.weakIndexOf(key)), -1 != idx))
      ) {
        return loc.dict[idx];
      }
      var prefixKey = text + '\u00b0\u00b0';
      var matchKey = loc.keys.first(function (k) {
        return k.startsWith(prefixKey);
      });
      if (void 0 != matchKey && (idx = loc.keys.weakIndexOf(matchKey), -1 != idx)) {
        return loc.dict[idx];
      }
    }
    return text;
  };
  // Thay các token "ll:{Chuỗi}" (kèm ",lc:{comment}" nếu có) trong HTML bằng bản dịch
  loc.processHtml = function (element) {
    var $el = $(element);
    var html = $el.html();
    for (var i = 0; -1 != (i = html.indexOf('ll:{', i)); ) {
      var end = html.indexOf('}', i + 1);
      var token = html.slice(i, end + 1);
      var label = token.slice(4, token.length - 1);
      var lcComment = null;
      var lcStart = html.indexOf(',lc:{', end);
      lcStart == end + 1 &&
        ((lcComment = html.slice(lcStart + 5, html.indexOf('}', lcStart))),
        (token += ',lc:{' + lcComment + '}'));
      html = html.replaceAll(token, PlatformShim.toStaticHtml(label.localize(lcComment)));
      i++;
    }
    PlatformShim.execUnsafeLocalFunction(function () {
      $el.html(html);
    });
  };
  var active;
  // Nạp lại từ điển theo ngôn ngữ (en = tắt dịch); lỗi thì tắt dịch + log
  loc.invalidateLanguage = function (lang) {
    try {
      if (lang && 'en' != lang) {
        active = !0;
        var pack = Languages[lang];
        loc.keys = [];
        loc.dict = {};
        if (pack.values)
          for (var i = 0; i < pack.values.length; i++) {
            var entry = pack.values[i];
            var key = entry.value + '\u00b0\u00b0';
            entry.comment && (key += entry.comment);
            loc.keys.push(key);
            loc.dict[loc.keys.length - 1] = entry.translation;
          }
      } else active = !1;
    } catch (err) {
      var errNum = err ? err.number : null;
      active = !1;
      ghg4 && ghg4.ghg5('invalidateLanguage failed', { 'error-nr': errNum });
      Logger.LogInfo('invalidateLanguage failed', err);
    }
  };
  loc.isRTLLanguage = function (lang) {
    lang || (lang = GameManager.getPreferredLanguage());
    return 'arsa' == lang;
  };
  // Đặt ngôn ngữ: nạp từ điển + locale timeago + chèn css RTL nếu cần (arsa)
  loc.setLanguage = function (lang) {
    loc.invalidateLanguage(lang);
    if (lang)
      try {
        requireLoad(
          ['./libs/locales/jquery.timeago.' + lang + '.js'],
          function () {},
          function () {}
        );
      } catch (e) {}
    loc.isRTLLanguage(lang) &&
      ((lang = document.createElement('link')),
      lang.setAttribute('rel', 'stylesheet'),
      lang.setAttribute('type', 'text/css'),
      lang.setAttribute('href', './css/rtl.css'),
      document.getElementsByTagName('head')[0].appendChild(lang));
  };
})();
