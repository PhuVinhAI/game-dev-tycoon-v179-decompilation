/**
 * ghg4 — telemetry Localytics (tên obfuscate gốc của GDT, KHÔNG đổi: ghg4/ghg5).
 * Đã tắt vĩnh viễn qua ANALYTICS_ENABLED = false; mọi lời gọi ghg4.ghg5(...) là no-op.
 * ghg5(eventName, data) = "tag event". ANALYTICS_ENABLED là implicit global (giữ nguyên).
 */
var ghg4 = {};
ANALYTICS_ENABLED = !1;
(function() {
  var analytics = ghg4,
    localyticsSession;
  analytics.init = function() {
    if (ANALYTICS_ENABLED) {
      PlatformShim.ISWIN8 && GameManager.ghg3().licenseInformation.addEventListener("licensechanged", function() {});
      try {
        // Chọn app-key Localytics theo nền tảng: Win8 / bản trial (ghg7) / bản G782 / bản đầy đủ
        localyticsSession = LocalyticsSession(PlatformShim.ISWIN8 ? "a81d66cf7ac434d5db026f5-02cfbbe2-3c4e-11e2-685f-00ef75f32667" : GameFlags.ghg7 ? "41c2fa766702efda9d050cf-4cbeae62-ac6f-11e2-8796-005cf8cbabd8" : GameFlags.G782 ? "9c7a8f4b73c5b371e62dd52-6f5ec11e-ac6f-11e2-8798-005cf8cbabd8" : "81926045ae9a704f220ff42-cadd95fa-d7af-11e2-0f20-004a77f8b47f", { polling: !1 }),
          localyticsSession.open(), localyticsSession.upload(), analytics.ghg5("system-info", { platform: navigator.platform, cpuClass: navigator.cpuClass, userLanguage: navigator.userLanguage, "is-steam": GameFlags.IS_STEAM }), document.addEventListener("visibilitychange", function(event) { try { var visibility = document.visibilityState; "visible" == visibility ? (localyticsSession.open(), localyticsSession.upload()) : "hidden" == visibility && (localyticsSession.close(), localyticsSession.upload()) } catch (e) {} }, !1)
      } catch (e) {} $(document).on("click", "a", function(clickEvent) {
        // Chặn click vào thẻ <a>: mở link bằng trình duyệt ngoài (trừ Win8) + log
        try {
          if (clickEvent && clickEvent.srcElement) {
            var href = $(clickEvent.srcElement).attr("href");
            "#" != href && (PlatformShim.ISWIN8 || (PlatformShim.openUrlExternal(href),
              clickEvent.preventDefault()), ghg4.ghg5("clicked link", { href: href }))
          }
        } catch (e) {}
      })
    }
  };
  // Gửi một sự kiện telemetry (no-op khi ANALYTICS_ENABLED = false)
  analytics.ghg5 = function(eventName, eventData) { if (ANALYTICS_ENABLED) try { localyticsSession.tagEvent(eventName, eventData) } catch (e) {} }
})();
