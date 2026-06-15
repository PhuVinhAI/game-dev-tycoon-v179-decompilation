/**
 * GDT Tiếng Việt - mod thường nạp gói dịch vi.js sau khi core đã sẵn sàng.
 *
 * Giữ nguyên hướng mod thường: đăng ký Languages.vi, đặt locale vi, rồi vá nhẹ
 * text UI trong DOM. Observer chỉ dùng debounce nhẹ để bắt dialog/panel mới
 * sinh sau khi mod load, tránh quét DOM liên tục trong mỗi frame game.
 */
(function () {
  var LANGUAGE = 'vi';
  var LANGUAGE_NAME = 'Tiếng Việt';
  var patchTimer = null;
  var textLookup = null;
  var observer = null;
  var isPatching = false;
  var patchedJquery = false;
  var ATTRIBUTES = ['title', 'placeholder', 'alt', 'aria-label'];

  function log() {
    if (typeof console !== 'undefined' && console.log) {
      var args = Array.prototype.slice.call(arguments);
      args.unshift('[GDT Tiếng Việt]');
      console.log.apply(console, args);
    }
  }

  function info(message, error) {
    if (typeof Logger !== 'undefined' && Logger.LogInfo) {
      Logger.LogInfo(message, error);
    } else if (typeof console !== 'undefined' && console.warn) {
      console.warn('[GDT Tiếng Việt] ' + message, error || '');
    }
  }

  function fatal(message, error) {
    if (typeof Logger !== 'undefined' && Logger.LogModError) {
      Logger.LogModError(message, error, message);
    } else {
      info(message, error);
    }
  }

  function trimText(text) {
    return String(text).replace(/^\s+|\s+$/g, '');
  }

  function textEndsWith(text, suffix) {
    return !!text && !!suffix && text.length >= suffix.length && text.slice(text.length - suffix.length) === suffix;
  }

  function getPack() {
    return typeof Languages !== 'undefined' && Languages[LANGUAGE] && Languages[LANGUAGE].values
      ? Languages[LANGUAGE]
      : null;
  }

  function buildTextLookup() {
    var pack = getPack();
    var lookup = {};

    if (!pack) return lookup;

    for (var i = 0; i < pack.values.length; i++) {
      var entry = pack.values[i];
      if (!entry || !entry.value || !entry.translation) continue;

      // DOM tĩnh sau khi core xử lý không còn lc:{comment}, nên ưu tiên key không comment.
      if (!entry.comment || !lookup[entry.value]) {
        lookup[entry.value] = entry.translation;
      }

      var trimmedValue = trimText(entry.value);
      if (trimmedValue && (!entry.comment || !lookup[trimmedValue])) {
        lookup[trimmedValue] = trimText(entry.translation);
      }
    }

    return lookup;
  }

  function preserveOuterWhitespace(original, translated) {
    var leading = original.match(/^\s*/)[0];
    var trailing = original.match(/\s*$/)[0];
    return leading + translated + trailing;
  }

  function translateLooseText(text) {
    if (!textLookup || !text) return null;

    var trimmed = trimText(text);
    if (!trimmed) return null;

    if (textLookup[trimmed]) {
      return preserveOuterWhitespace(text, textLookup[trimmed]);
    }

    var punctuation = [':', '...', ' ...'];
    for (var i = 0; i < punctuation.length; i++) {
      var mark = punctuation[i];
      if (textEndsWith(trimmed, mark)) {
        var base = trimmed.slice(0, trimmed.length - mark.length);
        if (textLookup[base]) {
          return preserveOuterWhitespace(text, textLookup[base] + mark);
        }
      }
    }

    return null;
  }

  function translateAttribute(element, name) {
    if (!element || !element.getAttribute || !element.hasAttribute(name)) return;

    var original = element.getAttribute(name);
    var translated = translateLooseText(original);
    if (translated && translated !== original) {
      element.setAttribute(name, translated);
    }
  }

  function translateFormValue(element) {
    if (!element || !element.tagName || !element.getAttribute) return;

    var tagName = element.tagName.toLowerCase();
    if (tagName === 'option') return;
    if (tagName !== 'input' && tagName !== 'button') return;

    var type = (element.getAttribute('type') || '').toLowerCase();
    if (type && type !== 'button' && type !== 'submit' && type !== 'reset') return;

    var original = element.value || element.getAttribute('value');
    var translated = translateLooseText(original);
    if (translated && translated !== original) {
      element.value = translated;
      element.setAttribute('value', translated);
    }
  }

  function shouldSkipElement(element) {
    if (!element || element.nodeType !== 1) return false;

    var tagName = element.tagName ? element.tagName.toLowerCase() : '';
    return (
      tagName === 'script' ||
      tagName === 'style' ||
      tagName === 'canvas' ||
      tagName === 'input' ||
      tagName === 'textarea' ||
      element.isContentEditable
    );
  }

  function translateElementText(element) {
    if (!element || shouldSkipElement(element)) return;

    for (var attrIndex = 0; attrIndex < ATTRIBUTES.length; attrIndex++) {
      translateAttribute(element, ATTRIBUTES[attrIndex]);
    }
    translateFormValue(element);

    for (var child = element.firstChild; child; child = child.nextSibling) {
      if (child.nodeType === 3) {
        var translated = translateLooseText(child.nodeValue);
        if (translated && translated !== child.nodeValue) {
          child.nodeValue = translated;
        }
      } else if (child.nodeType === 1) {
        translateElementText(child);
      }
    }
  }

  function patchVisibleText(root) {
    if (!document || !document.body) return;
    textLookup = textLookup || buildTextLookup();

    root = root && root.nodeType === 1 ? root : document.body;
    isPatching = true;
    try {
      translateElementText(root);
    } finally {
      isPatching = false;
    }
  }

  function scheduleVisiblePatch(root) {
    clearTimeout(patchTimer);
    patchTimer = setTimeout(function () {
      try {
        patchVisibleText(root || document.body);
      } catch (error) {
        info('Không thể vá text UI đang hiển thị.', error);
      }
    }, 100);
  }

  function patchJqueryMutators() {
    if (patchedJquery || typeof $ === 'undefined' || !$.fn) return;

    patchedJquery = true;
    var names = ['html', 'text', 'append', 'prepend', 'before', 'after'];
    for (var i = 0; i < names.length; i++) {
      (function (name) {
        var original = $.fn[name];
        if (typeof original !== 'function') return;

        $.fn[name] = function () {
          var result = original.apply(this, arguments);
          if (arguments.length) {
            scheduleVisiblePatch(this[0] || document.body);
          }
          return result;
        };
      })(names[i]);
    }

    var originalAttr = $.fn.attr;
    if (typeof originalAttr === 'function') {
      $.fn.attr = function () {
        var result = originalAttr.apply(this, arguments);
        if (arguments.length >= 2) {
          scheduleVisiblePatch(this[0] || document.body);
        }
        return result;
      };
    }
  }

  function startMutationObserver() {
    if (observer || typeof MutationObserver === 'undefined' || !document || !document.body) return;

    observer = new MutationObserver(function (mutations) {
      if (isPatching) return;

      for (var i = 0; i < mutations.length; i++) {
        if (mutations[i].type === 'childList' || mutations[i].type === 'attributes') {
          scheduleVisiblePatch(document.body);
          return;
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRIBUTES.concat(['value'])
    });
  }

  function ensureLanguageOption(root) {
    if (typeof $ === 'undefined') return;

    var container = root ? $(root) : $(document.body);
    var selects = container.is && container.is('.languageSelection')
      ? container
      : container.find('.languageSelection');

    selects.each(function () {
      var select = $(this);
      if (!select.find('option[value="' + LANGUAGE + '"]').length) {
        select.append($('<option></option>').attr('value', LANGUAGE).text(LANGUAGE_NAME));
      }
      select.val(LANGUAGE);
    });
  }

  function patchSettingsPanel() {
    if (typeof UI === 'undefined' || !UI || typeof UI.populateSettingsPanel !== 'function') return;
    if (UI.populateSettingsPanel._gdtVietnameseWrapped) return;

    var originalPopulateSettingsPanel = UI.populateSettingsPanel;
    UI.populateSettingsPanel = function (panel) {
      var result = originalPopulateSettingsPanel.apply(this, arguments);
      ensureLanguageOption(panel);
      scheduleVisiblePatch(panel && panel[0] ? panel[0] : panel);
      return result;
    };
    UI.populateSettingsPanel._gdtVietnameseWrapped = true;
  }

  function patchLocalizationCredits() {
    if (typeof Languages === 'undefined') return;

    Languages.vi_moderators = Languages.vi_moderators || 'GDTX';
    Languages.vi_topContributors = Languages.vi_topContributors || 'Cộng đồng Game Dev Tycoon Việt Nam';
    Languages.vi_qualityAssurance = Languages.vi_qualityAssurance || 'Bản dịch cộng đồng, có thể tiếp tục chỉnh trong vi.js.';
  }

  function patchNotificationTypeLabels() {
    if (typeof NotificationTypeDisplayString === 'undefined') return;

    var labels = {
      PlatformNews: 'Platform News',
      IndustryNews: 'Industry News',
      NewResearchAvailable: 'New Research Available',
      CompanyMilestones: 'Company Milestones',
      SalesReports: 'Sales Reports',
      GameReports: 'Game Reports',
      Events: 'Events',
      Others: 'Others'
    };

    for (var key in labels) {
      if (labels.hasOwnProperty(key)) {
        NotificationTypeDisplayString[key] = labels[key].localize();
      }
    }
  }

  function applyVietnameseLanguage() {
    var pack = getPack();
    if (!pack) {
      fatal('Không tìm thấy Languages.vi sau khi nạp vi.js.');
      return;
    }

    textLookup = buildTextLookup();

    if (typeof LanguageMgr !== 'undefined' && LanguageMgr) {
      LanguageMgr.map = LanguageMgr.map || {};
      LanguageMgr.map.vietnamese = LANGUAGE;
      LanguageMgr.gameLanguage = LANGUAGE;
    }

    if (typeof GameManager !== 'undefined' && GameManager.setPreferredLanguage) {
      GameManager.setPreferredLanguage(LANGUAGE);
    } else if (typeof DataStore !== 'undefined' && DataStore.setValue) {
      DataStore.setValue('language', LANGUAGE);
    }

    if (typeof Localization !== 'undefined' && Localization.setLanguage) {
      Localization.setLanguage(LANGUAGE);
    }

    patchLocalizationCredits();
    patchNotificationTypeLabels();
    patchSettingsPanel();
    patchJqueryMutators();
    ensureLanguageOption(document.body);
    scheduleVisiblePatch(document.body);
    startMutationObserver();

    if (typeof GDT !== 'undefined' && GDT.eventKeys && GDT.on) {
      GDT.on(GDT.eventKeys.saves.loaded, function () {
        scheduleVisiblePatch(document.body);
      });
      GDT.on(GDT.eventKeys.saves.newGame, function () {
        scheduleVisiblePatch(document.body);
      });
      GDT.on(GDT.eventKeys.ui.dialogOpen, function () {
        scheduleVisiblePatch(document.body);
      });
    }

    if (typeof DataStore !== 'undefined' && DataStore.commit) {
      try {
        DataStore.commit();
      } catch (error) {
        info('Không thể commit setting language=vi.', error);
      }
    }

    log('đã bật', LANGUAGE_NAME, 'với', pack.values.length, 'dòng dịch');
  }

  function loadVietnamesePack() {
    if (typeof GDT === 'undefined' || !GDT.loadJs || !GDT.getRelativePath) {
      fatal('Thiếu GDT.loadJs hoặc GDT.getRelativePath, không thể nạp vi.js.');
      return;
    }

    var path = GDT.getRelativePath();
    GDT.loadJs([path + '/vi.js'], applyVietnameseLanguage, function (error) {
      fatal('Không thể nạp vi.js cho mod tiếng Việt.', error);
    });
  }

  loadVietnamesePack();
})();
