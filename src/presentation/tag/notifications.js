import { MOD_DIR, tagMod } from "./state.js";

export function installNotifications() {
  function decorateSidebarNotification(notification) {
    const notificationItem = $(
      ".sidebarNotificationItem[gdt-notification-id='" + notification.id + "']"
    );
    if (notificationItem.find(".tm-notification-icon").length || !notificationItem.find("img").length)
      return;
    notificationItem.find("img").wrap('<div class="tm-notification-icon"></div>');

    const iconWrapper = notificationItem.find(".tm-notification-icon");
    const iconImage = iconWrapper.find("img");
    const isTopicIcon = iconImage.attr("src").indexOf("Img/topics-sq/") != -1;
    const isPlatformIcon = iconImage.attr("src").indexOf("/images/platforms/") != -1;

    if (isTopicIcon) {
      iconWrapper.addClass("tm-notification-icon-fullbleed");
    } else if (isPlatformIcon) {
      iconWrapper.addClass("tm-notification-icon-platform");
    } else {
      let iconFile = iconImage.attr("src");
      iconFile = iconFile.substr(iconFile.lastIndexOf("/") + 1);
      let iconClass = null;

      switch (iconFile) {
        case "icon_notification_game_report.svg":
        case "icon_notification_research.svg":
        case "icon_notification_training.svg":
          iconClass = "research";
          break;
        case "icon_notification_award.svg":
          iconClass = "achievements";
          break;
        case "icon_notification_bancruptcy.svg":
        case "icon_notification_illegal.svg":
        case "icon_notification_new_money_penalty.svg":
          iconClass = "bad";
          break;
        case "icon_notification_new_money.svg":
        case "icon_notification_new_office.svg":
        case "icon_notification_unlock.svg":
          iconClass = "good";
          break;
        case "icon_notification_convention.svg":
        case "icon_notification_platform_release.svg":
        case "icon_notification_reviews.svg":
          iconClass = "events";
          break;
        case "icon_notification_thank_you.svg":
          iconClass = "ghg";
          break;
        case "tag-workstation-cpu.svg":
          iconClass = "workstation";
          break;
        case "tag-workstation-warning.svg":
          iconClass = "hardware-warning";
          break;
      }

      if (iconClass != null) {
        iconWrapper.addClass("tm-notification-icon-" + iconClass);
      }
    }
  }

  Notification.prototype.getNotificationPreviewImage = function () {
    function mapNotificationIcon(iconPath) {
      const match = /\/notificationIcons\/([^\.\/]+)\.png$/i.exec(iconPath);
      if (match != null) {
        return MOD_DIR + "Img/notification-icons/" + match[1] + ".svg";
      }
      return iconPath;
    }

    if (
      this.previewImage === "./images/workstation/icon_workstation.svg" ||
      (typeof this.sourceId === "string" && this.sourceId.indexOf("workstation") === 0)
    ) {
      return MOD_DIR + "Img/SVG/tag-workstation-cpu.svg";
    }
    if (this.previewImage === "./images/workstation/icon_warning.svg") {
      return MOD_DIR + "Img/SVG/tag-workstation-warning.svg";
    }
    if (this.previewImage) {
      if (this.previewImage.indexOf("./images/topic icons/icon_topic_") != 0) {
        return mapNotificationIcon(this.previewImage);
      }
      const topicFile = this.previewImage.substr("./images/topic icons/icon_topic_".length);
      return MOD_DIR + "Img/topics-sq/" + topicFile.replace(".png", "-sq.png");
    }

    if (this.image) {
      return mapNotificationIcon(this.image);
    }

    if (this.header == "News".localize() || this.header == "Local News".localize()) {
      return mapNotificationIcon(
        "./images/notificationIcons/icon_notification_local_news_and_media.png"
      );
    }

    switch (this.getInferredType()) {
      case NotificationType.Events:
        return mapNotificationIcon("./images/notificationIcons/icon_notification_gamers_enquiry.png");
      case NotificationType.NewResearchAvailable:
        return mapNotificationIcon("./images/notificationIcons/icon_notification_research.png");
      case NotificationType.IndustryNews:
        return mapNotificationIcon("./images/notificationIcons/icon_notification_industry_news.png");
      case NotificationType.PlatformNews:
        return mapNotificationIcon("./images/notificationIcons/icon_notification_platform_release.png");
      case NotificationType.GameReports:
        return mapNotificationIcon("./images/notificationIcons/icon_notification_game_report.png");
      case NotificationType.CompanyMilestones:
        return mapNotificationIcon("./images/notificationIcons/icon_notification_award.png");
      default:
        return mapNotificationIcon("./images/notificationIcons/icon_notification_info.png");
    }
  };

  UI._resetCallbacks.remove(UI._resetSidebarNotificationUI);

  tagMod.patch(UI, "_addSidebarNotification", function (notification) {
    decorateSidebarNotification(notification);
  });

  tagMod.patch(UI, "_resetSidebarNotificationUI", function () {
    for (let index = 0; index < GameManager.company.sidebarNotifications.length; index++) {
      decorateSidebarNotification(GameManager.company.sidebarNotifications[index]);
    }
  });

  UI._resetCallbacks.push(UI._resetSidebarNotificationUI);

  tagMod.patch(UI, "showPostMortemComplete", function (options) {
    const gameId = options.text;
    const latestNotification =
      GameManager.company.notifications[GameManager.company.notifications.length - 1];
    const game = GameManager.company.gameLog.find((entry) => {
      return entry.id == gameId;
    });
    if (game != null && latestNotification) {
      game.flags.tmPostMortem = latestNotification.text;
    }
  });
}
