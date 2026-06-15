/**
 * Plugin jQuery typewrite dùng cho notification và các dialog báo cáo.
 * Phụ thuộc GameManager tick realtime, createjs.Tween, Sound, Localization và
 * jQuery. File chỉ định nghĩa $.fn.typewrite; logic báo cáo post-mortem nằm ở
 * ui/feedback/post-mortem-report.js.
 */
(function($) {
  // activeTweens: các tween typewrite đang chạy; speedFactor: hệ số tăng
  // tốc dùng chung (mỗi click +2.5, clamp 1..10; reset 1 mỗi lần gọi plugin).
  // Tick listener REAL-TIME (isGameTime = !1) tự tick tween theo
  // delta × speedFactor — tween KHÔNG nằm trong hệ tick mặc định createjs.
  var activeTweens = [],
    speedFactor;
  GameManager.addTickListener(function(delta) { if (0 != activeTweens.length) { if (isNaN(speedFactor) || 0 === speedFactor) speedFactor = 1;
      delta *= speedFactor; if (0 !== delta)
        for (var i = 0; i < activeTweens.length; i++) activeTweens[i].tick(delta, !1) } }, !1);
  /* options: { delay, speedUpOnClick, callback, animateScroll, scrollPadding,
   * scrollPollIntervalInChars, wait, soundLoop, volume, type }.
   * type === "return-tween": trả tween cho caller tự quản (không tự đẩy vào
   * activeTweens). RTL: delay ×5 (gõ theo từ nên chậm lại), poll scroll /5. */
  $.fn.typewrite = function(options) {
    options || (options = {});
    // tmpD: (1) cờ ngôn ngữ RTL → (2) hệ số giãn delay cục bộ (1 thường,
    // 10 sau tag [delay:slow]). QUIRK: "options &&" dưới đây luôn đúng vì
    // vừa gán {} ở trên.
    var tmpD = Localization.isRTLLanguage(),
      settings = { selector: this, delay: 100, speedUpOnClick: !1, callback: null, animateScroll: !0, scrollPadding: 25, scrollPollIntervalInChars: 50 };
    options && $.extend(settings, options);
    tmpD && (settings.delay *= 5, settings.scrollPollIntervalInChars /= 5);
    speedFactor = 1;
    // gameIdAtStart chống race: click tăng tốc chỉ ăn khi vẫn là phiên game cũ.
    var gameIdAtStart = GameManager.gameId,
      onSpeedUpClick = function(unused) {
        GameManager.gameId == gameIdAtStart && (speedFactor = (speedFactor + 2.5).clamp(1,
          10))
      };
    if (options.speedUpOnClick) { var originalCallback = settings.callback;
      settings.callback = function() { $(window).off("click", onSpeedUpClick);
        originalCallback() } }
    // Tách text thành span con. Tag "[pause:" / "[delay:" được nhặt vào
    // markers theo CHỈ SỐ SPAN KẾ TIẾP (children().length tại lúc parse).
    // tmpU: (1) buffer ký tự đang gom → (2) vị trí bắt đầu value trong tag
    //       (số, làm fromIndex cho indexOf) → (3) chuỗi value đã cắt → reset "".
    // QUIRK: nhận diện tag bằng so sánh CẢ BUFFER == "[" — LTR luôn đúng vì
    // buffer flush từng ký tự; RTL gom theo từ nên tag dính sau chữ khác
    // trong buffer sẽ không được nhận diện.
    for (var target = $(settings.selector), fullText = target.text().replaceAll("<br />", "\n"), spanContainer = $("<span></span>"), markers = {}, tmpU = "", i = 0; i < fullText.length; i++)
      if (tmpU += fullText[i], "[" == tmpU) { var rest = fullText.substr(i);
        rest.startsWith("[pause:") ? (tmpU = i + 7, i = fullText.indexOf("]", tmpU), tmpU = fullText.substr(tmpU, i - tmpU), markers[spanContainer.children().length] = { type: "pause", value: parseFloat(tmpU) }, tmpU = "") : rest.startsWith("[delay:") && (tmpU = i + 7, i = fullText.indexOf("]", tmpU), tmpU = fullText.substr(tmpU, i - tmpU), markers[spanContainer.children().length] = { type: "delay", value: tmpU }, tmpU = "") } else "\n" ==
        tmpU ? (spanContainer.append($("<br />")), tmpU = "") : tmpD ? " " == fullText[i] && (spanContainer.append($("<span></span>").text(tmpU)), tmpU = "") : (spanContainer.append($("<span></span>").text(tmpU)), tmpU = "");
    "" != tmpU && spanContainer.append($("<span></span>").text(tmpU));
    var revealFns = [];
    spanContainer.children().each(function() { $(this).css({ opacity: 0 }) });
    target.empty();
    target.append(spanContainer);
    // lastScrollTop: vị trí đã cuộn xa nhất (chỉ cuộn tiến); targetHeight:
    // cao target (đo lười lần đầu); charsSincePoll: đếm ký tự giữa 2 lần
    // poll vị trí cuộn (đo position mỗi ký tự sẽ quá đắt).
    var lastScrollTop = 0,
      targetHeight = 0,
      charsSincePoll = 0,
      totalChars = spanContainer.children().length,
      scrollParent = target.parent();
    spanContainer.children().each(function(index) {
      (function(charIndex, span) {
        revealFns.push(function() {
          span.css({ opacity: 1 });
          if (settings.animateScroll && (charsSincePoll++ >= settings.scrollPollIntervalInChars - 1 || charIndex == totalChars - 1)) {
            charsSincePoll = 0;
            0 == targetHeight && (targetHeight = target.height());
            var scrollTo = settings.scrollPadding +
              span.position().top - target.position().top - targetHeight;
            0 < scrollTo && lastScrollTop < scrollTo && (scrollParent.stop().animate({ scrollTop: scrollTo }, 600), lastScrollTop = scrollTo)
          }
        })
      })(index, $(this))
    });
    // Build chuỗi tween: mỗi ký tự = wait(delay × tmpD) + call(reveal).
    // Gặp marker pause: tắt tiếng gõ → wait → bật lại tiếng → reveal.
    var tween = createjs.Tween.get(target);
    options.wait && (tween = tween.wait(options.wait));
    options.soundLoop && (tween = tween.call(function() { Sound.playSoundLoop(options.soundLoop, options.volume) }));
    tmpD = 1;
    for (i = 0; i < revealFns.length; i++) {
      if (markers.hasOwnProperty(i))
        if ("pause" == markers[i].type) { tween = tween.call(function() { options.soundLoop && Sound.stopSound(options.soundLoop) }).wait(markers[i].value).call(function() { options.soundLoop && Sound.playSoundLoop(options.soundLoop, options.volume) }).call(revealFns[i]); continue } else "delay" ==
          markers[i].type && (tmpD = "slow" == markers[i].value ? 10 : 1);
      tween = tween.wait(settings.delay * tmpD).call(revealFns[i])
    }
    tween.call(function() { options.soundLoop && Sound.stopSound(options.soundLoop); "return-tween" != options.type && -1 != activeTweens.indexOf(tween) && activeTweens.remove(tween);
      settings.callback && settings.callback() });
    if ("return-tween" === options.type) return tween;
    // Đợi 1 nhịp delay rồi mới đẩy vào activeTweens + đăng ký click tăng tốc.
    setTimeout(function() { activeTweens.push(tween); if (settings.speedUpOnClick) $(window).on("click", onSpeedUpClick) }, settings.delay)
  }
})(jQuery);
