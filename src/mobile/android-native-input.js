(function () {
  "use strict";

  const targets = {};
  let nextId = 1;
  let activeInputId = null;
  let suppressUntil = 0;
  let resizeSuppressUntil = 0;
  let focusTimer = null;
  const editableInputTypes = {
    text: true,
    search: true,
    email: true,
    tel: true,
    url: true,
    password: true,
    number: true,
  };

  function onReady(callback) {
    if ("loading" == document.readyState)
      document.addEventListener("DOMContentLoaded", callback, false);
    else callback();
  }

  function hasClass(element, className) {
    return (" " + (element.className || "") + " ").indexOf(" " + className + " ") !== -1;
  }

  function findEditableTarget(element) {
    for (; element && element !== document.body; element = element.parentNode)
      if (isEditableTarget(element)) return element;
    return null;
  }

  function isEditableTarget(element) {
    if (!element || element.disabled || element.readOnly) return false;
    const tagName = element.tagName ? element.tagName.toLowerCase() : "";
    if ("textarea" == tagName) return true;
    if ("input" != tagName) return false;
    const type = (element.getAttribute("type") || "text").toLowerCase();
    return !!editableInputTypes[type];
  }

  function getNativeTitle(target) {
    const id = target.id || "";
    if ("companyName" == id) return "Tên công ty";
    if ("playerName" == id) return "Tên người chơi";
    if ("gameTitle" == id || hasClass(target, "releaseGameNameInput")) return "Tên game";
    if (hasClass(target, "engineTitleInput")) return "Tên engine";
    if (hasClass(target, "consoleName")) return "Tên console";
    if (target.placeholder) return target.placeholder;
    if (target.title) return target.title;
    return "Nhập nội dung";
  }

  function dispatchHtmlEvent(target, type, bubbles) {
    const event = document.createEvent("HTMLEvents");
    event.initEvent(type, !!bubbles, true);
    target.dispatchEvent(event);
  }

  function dispatchJQueryEvent(target, type) {
    if (window.jQuery) window.jQuery(target).trigger(type);
    else if (window.$) window.$(target).trigger(type);
  }

  function dispatchInputEvents(target) {
    dispatchHtmlEvent(target, "input", true);
    dispatchHtmlEvent(target, "change", true);
    dispatchHtmlEvent(target, "keyup", true);
    dispatchHtmlEvent(target, "blur", false);
    dispatchJQueryEvent(target, "input");
    dispatchJQueryEvent(target, "change");
    dispatchJQueryEvent(target, "keyup");
    dispatchJQueryEvent(target, "blur");
  }

  function getTargetId(target) {
    let id = target.getAttribute("data-android-native-input-id");
    if (!id) {
      id = "android-native-input-" + nextId++;
      target.setAttribute("data-android-native-input-id", id);
    }
    targets[id] = target;
    return id;
  }

  function nowMs() {
    return Date.now ? Date.now() : new Date().getTime();
  }

  function markResizeSuppressed(durationMs) {
    resizeSuppressUntil = nowMs() + durationMs;
  }

  function isActive() {
    return !!activeInputId || nowMs() < resizeSuppressUntil;
  }

  function clearWebSelection() {
    try {
      const selection = window.getSelection && window.getSelection();
      if (selection) selection.removeAllRanges();
    } catch (err) {}
  }

  function suppressSelectionEvent(event) {
    if (event && event.preventDefault) event.preventDefault();
    if (event && event.stopPropagation) event.stopPropagation();
    clearWebSelection();
    return false;
  }

  function getLiveTarget(id) {
    let target = targets[id];
    if (target && (!target.ownerDocument || target.ownerDocument.documentElement.contains(target)))
      return target;
    target = document.querySelector('[data-android-native-input-id="' + id + '"]');
    if (target) targets[id] = target;
    return target;
  }

  function openNativeInput(target) {
    const now = nowMs();
    if (now < suppressUntil || activeInputId) return;

    const bridge = window.AndroidInputBridge;
    const id = getTargetId(target);
    const tagName = target.tagName ? target.tagName.toLowerCase() : "";
    const type = (target.getAttribute("type") || "text").toLowerCase();
    let maxLength = parseInt(target.getAttribute("maxlength"), 10);
    if (!(0 < maxLength)) maxLength = 0;

    activeInputId = id;
    markResizeSuppressed(30000);
    try {
      target.blur();
    } catch (err) {}

    if (bridge && bridge.openInput) {
      bridge.openInput(
        id,
        getNativeTitle(target),
        target.value || "",
        maxLength,
        "textarea" == tagName,
        type
      );
      return;
    }

    const value = window.prompt(getNativeTitle(target), target.value || "");
    finish(id, null == value ? target.value : value);
  }

  function interceptInputEvent(event) {
    const now = nowMs();
    if (now < suppressUntil) return;
    const target = findEditableTarget(event.target);
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    openNativeInput(target);
  }

  function interceptFocusEvent(event) {
    const target = findEditableTarget(event.target);
    if (!target || nowMs() < suppressUntil || activeInputId) return;
    if (focusTimer) clearTimeout(focusTimer);
    focusTimer = setTimeout(function () {
      focusTimer = null;
      if (nowMs() < suppressUntil || activeInputId) return;
      if (document.activeElement === target) openNativeInput(target);
    }, 80);
  }

  function finish(id, value) {
    const target = getLiveTarget(id);
    suppressUntil = nowMs() + 700;
    markResizeSuppressed(2500);
    if (activeInputId == id) activeInputId = null;
    if (!target) return;

    target.value = null == value ? "" : value;
    target.defaultValue = target.value;
    if ("textarea" != target.tagName.toLowerCase()) target.setAttribute("value", target.value);
    dispatchInputEvents(target);
    try {
      target.blur();
    } catch (err) {}
  }

  window.AndroidNativeInput = {
    finish: finish,
    isActive: isActive,
  };

  onReady(function () {
    document.addEventListener("selectstart", suppressSelectionEvent, true);
    document.addEventListener("contextmenu", suppressSelectionEvent, true);
    document.addEventListener("dblclick", suppressSelectionEvent, true);
    document.addEventListener("selectionchange", clearWebSelection, true);
    document.addEventListener("focusin", interceptFocusEvent, true);
    if (window.PointerEvent) document.addEventListener("pointerdown", interceptInputEvent, true);
    else {
      document.addEventListener("touchstart", interceptInputEvent, true);
      document.addEventListener("mousedown", interceptInputEvent, true);
    }
  });
})();
