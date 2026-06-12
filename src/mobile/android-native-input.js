(function() {
  "use strict";

  var targets = {};
  var nextId = 1;
  var activeInputId = null;
  var suppressUntil = 0;
  var resizeSuppressUntil = 0;
  var focusTimer = null;
  var editableInputTypes = {
    text: !0,
    search: !0,
    email: !0,
    tel: !0,
    url: !0,
    password: !0,
    number: !0
  };

  function onReady(callback) {
    if ("loading" == document.readyState) document.addEventListener("DOMContentLoaded", callback, !1);
    else callback()
  }

  function hasClass(element, className) {
    return (" " + (element.className || "") + " ").indexOf(" " + className + " ") !== -1
  }

  function findEditableTarget(element) {
    for (; element && element !== document.body; element = element.parentNode)
      if (isEditableTarget(element)) return element;
    return null
  }

  function isEditableTarget(element) {
    if (!element || element.disabled || element.readOnly) return !1;
    var tagName = element.tagName ? element.tagName.toLowerCase() : "";
    if ("textarea" == tagName) return !0;
    if ("input" != tagName) return !1;
    var type = (element.getAttribute("type") || "text").toLowerCase();
    return !!editableInputTypes[type]
  }

  function getNativeTitle(target) {
    var id = target.id || "";
    if ("companyName" == id) return "Tên công ty";
    if ("playerName" == id) return "Tên người chơi";
    if ("gameTitle" == id || hasClass(target, "releaseGameNameInput")) return "Tên game";
    if (hasClass(target, "engineTitleInput")) return "Tên engine";
    if (hasClass(target, "consoleName")) return "Tên console";
    if (hasClass(target, "sharecodeInput")) return "Mã chia sẻ";
    if (target.placeholder) return target.placeholder;
    if (target.title) return target.title;
    return "Nhập nội dung"
  }

  function dispatchHtmlEvent(target, type, bubbles) {
    var event = document.createEvent("HTMLEvents");
    event.initEvent(type, !!bubbles, !0);
    target.dispatchEvent(event)
  }

  function dispatchJQueryEvent(target, type) {
    if (window.jQuery) window.jQuery(target).trigger(type);
    else if (window.$) window.$(target).trigger(type)
  }

  function dispatchInputEvents(target) {
    dispatchHtmlEvent(target, "input", !0);
    dispatchHtmlEvent(target, "change", !0);
    dispatchHtmlEvent(target, "keyup", !0);
    dispatchHtmlEvent(target, "blur", !1);
    dispatchJQueryEvent(target, "input");
    dispatchJQueryEvent(target, "change");
    dispatchJQueryEvent(target, "keyup");
    dispatchJQueryEvent(target, "blur")
  }

  function getTargetId(target) {
    var id = target.getAttribute("data-android-native-input-id");
    if (!id) {
      id = "android-native-input-" + nextId++;
      target.setAttribute("data-android-native-input-id", id)
    }
    targets[id] = target;
    return id
  }

  function nowMs() {
    return Date.now ? Date.now() : (new Date).getTime()
  }

  function markResizeSuppressed(durationMs) {
    resizeSuppressUntil = nowMs() + durationMs
  }

  function isActive() {
    return !!activeInputId || nowMs() < resizeSuppressUntil
  }

  function clearWebSelection() {
    try {
      var selection = window.getSelection && window.getSelection();
      if (selection) selection.removeAllRanges()
    } catch (err) {}
  }

  function suppressSelectionEvent(event) {
    if (event && event.preventDefault) event.preventDefault();
    if (event && event.stopPropagation) event.stopPropagation();
    clearWebSelection();
    return !1
  }

  function getLiveTarget(id) {
    var target = targets[id];
    if (target && (!target.ownerDocument || target.ownerDocument.documentElement.contains(target))) return target;
    target = document.querySelector('[data-android-native-input-id="' + id + '"]');
    if (target) targets[id] = target;
    return target
  }

  function openNativeInput(target) {
    var now = nowMs();
    if (now < suppressUntil || activeInputId) return;

    var bridge = window.AndroidInputBridge;
    var id = getTargetId(target);
    var tagName = target.tagName ? target.tagName.toLowerCase() : "";
    var type = (target.getAttribute("type") || "text").toLowerCase();
    var maxLength = parseInt(target.getAttribute("maxlength"), 10);
    if (!(0 < maxLength)) maxLength = 0;

    activeInputId = id;
    markResizeSuppressed(30000);
    try { target.blur() } catch (err) {}

    if (bridge && bridge.openInput) {
      bridge.openInput(id, getNativeTitle(target), target.value || "", maxLength, "textarea" == tagName, type);
      return
    }

    var value = window.prompt(getNativeTitle(target), target.value || "");
    finish(id, null == value ? target.value : value)
  }

  function interceptInputEvent(event) {
    var now = nowMs();
    if (now < suppressUntil) return;
    var target = findEditableTarget(event.target);
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    openNativeInput(target)
  }

  function interceptFocusEvent(event) {
    var target = findEditableTarget(event.target);
    if (!target || nowMs() < suppressUntil || activeInputId) return;
    if (focusTimer) clearTimeout(focusTimer);
    focusTimer = setTimeout(function() {
      focusTimer = null;
      if (nowMs() < suppressUntil || activeInputId) return;
      if (document.activeElement === target) openNativeInput(target)
    }, 80)
  }

  function finish(id, value) {
    var target = getLiveTarget(id);
    suppressUntil = nowMs() + 700;
    markResizeSuppressed(2500);
    if (activeInputId == id) activeInputId = null;
    if (!target) return;

    target.value = null == value ? "" : value;
    target.defaultValue = target.value;
    if ("textarea" != target.tagName.toLowerCase()) target.setAttribute("value", target.value);
    dispatchInputEvents(target);
    try { target.blur() } catch (err) {}
  }

  window.AndroidNativeInput = {
    finish: finish,
    isActive: isActive
  };

  onReady(function() {
    document.addEventListener("selectstart", suppressSelectionEvent, !0);
    document.addEventListener("contextmenu", suppressSelectionEvent, !0);
    document.addEventListener("dblclick", suppressSelectionEvent, !0);
    document.addEventListener("selectionchange", clearWebSelection, !0);
    document.addEventListener("focusin", interceptFocusEvent, !0);
    if (window.PointerEvent) document.addEventListener("pointerdown", interceptInputEvent, !0);
    else {
      document.addEventListener("touchstart", interceptInputEvent, !0);
      document.addEventListener("mousedown", interceptInputEvent, !0)
    }
  })
})();
