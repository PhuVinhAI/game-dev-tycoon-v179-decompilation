/**
 * Sidebar notifications — toast thông báo bên phải màn hình:
 * - Tự hẹn giờ tắt sau 30 giây game-time (quá 5 item thì item cũ tắt ngay).
 * - Click trái: mở lại nội dung đầy đủ (đưa về activeNotifications).
 * - Click phải: áp dụng actions của notification rồi gỡ luôn.
 * - Animation nhấp nháy khi hết hạn dùng GSAP (CustomEase), chạy theo game-time.
 */

import { UI } from "../init.js";
import { GameManager } from "../../../core/game-manager.js";
import { Sound } from "../../../core/sound.js";

(function () {
  let renderItem, animateIn, removeNotificationElement;

  UI.sideBarNotificationLifeTimeInSeconds = 30;
  // Đặt giờ tắt cho notification; nếu đã quá hạn thì tua nhanh animation phần đã trễ
  UI._scheduleDismissAnimation = function (notification) {
    GameManager.company.sidebarNotifications.indexOf(notification);
    if (notification.dismissTime) {
      const remainingTime = notification.dismissTime - GameManager.gameTime;
      0 > remainingTime &&
        UI.dismissSideNotification(notification).totalTime((-1 * remainingTime) / 1e3);
    } else
      notification.dismissTime = GameManager.gameTime + 1e3 * UI.sideBarNotificationLifeTimeInSeconds;
  };
  // Mỗi tick: tắt item hết hạn; nếu nhiều hơn 5 item thì ép item cũ hết hạn ngay
  GameManager.addTickListener(function (unusedTick) {
    if (GameManager.company)
      for (let i = 0; i < GameManager.company.sidebarNotifications.length; i++) {
        let notification = GameManager.company.sidebarNotifications[i];
        notification.dismissTime
          ? GameManager.gameTime >= notification.dismissTime
            ? UI.dismissSideNotification(notification)
            : 5 < GameManager.company.sidebarNotifications.length &&
              i < GameManager.company.sidebarNotifications.length - 5 &&
              (notification.dismissTime = GameManager.gameTime)
          : UI._scheduleDismissAnimation(notification);
      }
  }, true);
  let dismissingNotifications = [];
  UI.dismissSideNotification = function (notification) {
    if (-1 == dismissingNotifications.indexOf(notification))
      return (dismissingNotifications.push(notification), UI.startDismissAnimation(notification));
  };
  // Animation nhấp nháy 3 giây rồi áp actions + gỡ phần tử khỏi sidebar
  UI.startDismissAnimation = function (notification) {
    const element = $('.sidebarNotificationItem[gdt-notification-id="{0}"]'.format(notification.id)),
      timeline = new TimelineMax();
    timeline.add(
      TweenMax.to(element, 3, {
        opacity: 0,
        ease: CustomEase.create(
          "custom",
          "M0,0 C0,0 0.1,0.9 0.1,0.9 0.1,0.9 0.2,0 0.2,0 0.2,0 0.3,0.9 0.3,0.9 0.3,0.9 0.4,0 0.4,0 0.4,0 0.5,0.9 0.5,0.9 0.5,0.9 0.538,0 0.538,0 0.538,0 0.644,0.898 0.644,0.898 0.644,0.898 0.666,0 0.666,0 0.666,0 0.736,0.898 0.736,0.898 0.736,0.898 0.78,0 0.78,0 0.78,0 0.836,0.896 0.836,0.896 0.836,0.896 0.858,0 0.858,0 0.858,0 0.9,0.9 0.9,0.9 0.9,0.9 0.916,0 0.916,0 0.916,0 0.953,0.902 0.953,0.902 0.953,0.902 0.966,0 0.966,0 0.966,0 1,1 1,1"
        ),
      })
    );
    timeline.addCallback(function () {
      -1 != GameManager.company.sidebarNotifications.indexOf(notification) &&
        notification.applyActions(GameManager.company);
      removeNotificationElement(element, notification);
    });
    GameManager.addGsapAnimationToGameTime(timeline);
    return timeline;
  };
  UI.showNotificationViaSidebar = function (notification) {
    if (!notification.shouldShowInSidebar()) return false;
    UI._addSidebarNotification(notification);
    return true;
  };
  UI._addSidebarNotification = function (notification) {
    GameManager.company.sidebarNotifications.push(notification);
    GameManager.removeFromActiveNotifications(notification);
    renderItem(notification, true);
  };
  // Dựng lại toàn bộ sidebar từ save (không animation)
  UI._resetSidebarNotificationUI = function () {
    $("#notificationSidebar").empty();
    dismissingNotifications = [];
    for (let i = 0; i < GameManager.company.sidebarNotifications.length; i++)
      renderItem(GameManager.company.sidebarNotifications[i], false);
  };
  UI._resetCallbacks.push(UI._resetSidebarNotificationUI);
  // Tạo phần tử toast: icon, tiêu đề (font co giãn), preview 30 ký tự đầu
  ((renderItem = function (notification, animate) {
    const item = $("#sidebarNotificationItemTemplate").clone();
    item.removeAttr("id");
    item.attr("gdt-notification-id", notification.id);
    item.find(".icon").attr("src", notification.getNotificationPreviewImage());
    item
      .find(".title")
      .text(notification.header)
      .css("font-size", UI._getMaxFontSizeSimple(notification.header, 18, 190, 35));
    // Click trái: mở lại nội dung đầy đủ (tách trang theo {n})
    item.clickExclOnce(function () {
      GameManager.company.sidebarNotifications.remove(notification);
      GameManager.company.activeNotifications.addRangeAt(0, notification.split());
      Sound.click();
      removeNotificationElement(item, notification);
    });
    // Click phải: coi như đã đọc — áp actions rồi gỡ
    item.contextMenuExclOnce(function () {
      -1 != GameManager.company.sidebarNotifications.indexOf(notification) &&
        notification.applyActions(GameManager.company);
      removeNotificationElement(item, notification);
    });
    let previewText = notification.text;
    30 < previewText.length && (previewText = notification.text.substr(0, 30) + "...");
    item.find(".previewText").text(previewText);
    $("#notificationSidebar").append(item);
    animate && animateIn(item, notification);
    UI._scheduleDismissAnimation(notification);
  }),
    // Animation rơi từ trên xuống + nảy nhẹ + tiếng "newNotification"
    (animateIn = function (element, notification) {
      const timeline = new TimelineMax();
      timeline.add(TweenMax.set(element, { y: -700, opacity: 0 }));
      timeline.add(
        TweenMax.to(element, 0.4, {
          y: -50,
          opacity: 1,
          ease: Power2.easeOut,
        })
      );
      timeline.addCallback(function () {
        Sound.playSoundOnce("newNotification", 0.7);
      });
      timeline.add(TweenMax.to(element, 0.3, { y: -0, ease: Bounce.easeOut }));
      GameManager.addGsapAnimationToGameTime(timeline);
    }),
    // Gỡ khỏi danh sách + animation thu gọn rồi remove DOM
    (removeNotificationElement = function (element, notification) {
      GameManager.company.sidebarNotifications.remove(notification);
      new TimelineMax().add(
        TweenMax.to(element, 0.4, {
          opacity: 0,
          height: 0,
          borderColor: "transparent",
          margin: 0,
          ease: Power2.easeIn,
          onComplete: function () {
            element.remove();
          },
        })
      );
    }));
})();
