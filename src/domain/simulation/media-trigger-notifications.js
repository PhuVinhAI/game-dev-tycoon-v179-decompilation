/**
 * Media.TriggerNotifications — thông báo mốc tiến trình (trigger theo điều kiện):
 * đạt mốc fan để tự phát hành game medium/large, thư mời hội chợ E3,
 * gợi ý mục tiêu 1M (level 2), nhắc tạo engine, mở khóa publisher,
 * mở khóa nghiên cứu tối ưu đa nền tảng.
 * Gắn vào Media (load sau media.js theo build/parts.json).
 */

import { Media } from "./media.js";
import { Sales } from "./sales.js";
import { Notification, NotificationType } from "../models/notification.js";
import { UI } from "../../presentation/ui/init.js";

(function () {
  Media.TriggerNotifications = [
    {
      id: "mediumFansTargetReached",
      trigger: function (company) {
        return company.canDevelopMediumGames() && company.fans > Sales.MediumTargetFans;
      },
      notification: new Notification(
        "Goal reached".localize("heading"),
        "You now have more than {0} fans! With such a big fan base you should now be able to self-publish medium games."
          .localize()
          .format(UI.getLongNumberString(Sales.MediumTargetFans)),
        { type: NotificationType.CompanyMilestones }
      ),
    },
    {
      id: "largeFansTargetReached",
      trigger: function (company) {
        return company.canDevelopLargeGames() && company.fans > Sales.LargeTargetFans;
      },
      notification: new Notification(
        "Goal reached".localize("heading"),
        "You now have more than {0} fans! With such a big fan base you should now be able to self-publish large games."
          .localize()
          .format(UI.getLongNumberString(Sales.LargeTargetFans)),
        { type: NotificationType.CompanyMilestones }
      ),
    },
    {
      id: "gameConvention",
      // Từ level 2 và sau ngày 8/2/1: nhận thư mời hội chợ E3
      trigger: function (company) {
        return 1 < company.currentLevel && company.isLaterOrEqualThan(8, 2, 1);
      },
      getNotification: function (company) {
        return new Notification(
          "Game Convention".localize(),
          "Dear {0},\nWe have followed your progress in recent years and would like to extend this formal invitation to participate in the biggest game convention on the planet 'Electronic Entertainment Expo' also known as E3.{n}By having your own company booth at E3 you can gain a lot of fans and hype for your games and we think our audience would love to see you there.\nWe will contact you yearly with booth options. Hope to see you at E3.\nThe E3 committee."
            .localize()
            .format(company.name),
          {
            previewImage: "./images/notificationIcons/icon_notification_convention.png",
            type: NotificationType.CompanyMilestones,
          }
        );
      },
    },
    {
      id: "level2Guide",
      notification: new Notification(
        "Goal Hint".localize("heading"),
        "If you have more than 1M in cash you will be able to move to the next level. This might sound a lot but don't worry. Once you release a hit game you will get to this amount easily.".localize(),
        { type: NotificationType.AutoPopup }
      ),
      trigger: function (company) {
        return 1 === company.currentLevel && 1e6 > company.cash && company.isLaterOrEqualThan(4, 7, 2);
      },
    },
    {
      id: "engineHint",
      trigger: function (company) {
        return company.isLaterOrEqualThan(3, 1, 2) && 0 === company.engines.length;
      },
      notification: new Notification(
        "Engine Reminder".localize("heading"),
        "Don't forget creating custom game engines. This will improve your games a lot! You can create your custom engine through the action menu once you have researched the Custom Engine.".localize(),
        { type: NotificationType.AutoPopup }
      ),
    },
    {
      id: "publisherUnlock",
      trigger: function (company) {
        return company.canDevelopMediumGames();
      },
      getNotification: function (company) {
        const text =
          "Hi {0},\nI have followed the progress of {1} for a while and it seems that with your recent expansion you have started developing larger games.\nLarger games deserve to be seen by more people and this is where a publisher can come in handy.{n}A publisher will market and publish your game around the world. They will also help fund development. In return they keep most of the profits but since the game will sell a lot more it is usually still worth it.{n}I can put you in touch with some publishers so you can look at some of the available contracts. Just let me know.\nJasmine Droke{n}Find Publishing Contract has been unlocked. It is accessible in the action menu."
            .localize()
            .format(company.staff[0].name, company.name);
        const notification = new Notification({
          header: "Publishing Contracts".localize("heading"),
          text: text,
          type: NotificationType.CompanyMilestones,
        });
        notification.setFlag("publishersEnabled", true);
        return notification;
      },
    },
    {
      id: "multiplatformOptimizationUnlock",
      // Đã làm >1 game đa nền tảng (xong post-mortem hoặc đủ lâu) → mở nghiên cứu tối ưu
      trigger: function (company) {
        return (
          company.canDevelopMultiPlatform() &&
          1 <
            company.gameLog.count(function (game) {
              return (
                1 < game.platforms.length &&
                (game.flags.postMortemCompleted || company.isLaterOrEqualThan(24, 2))
              );
            })
        );
      },
      getNotification: function (company) {
        const text =
          "Looking at our past multi-platform games it becomes clear that we should be able to drastically reduce the cost of developing a single game for multiple platforms if we could better optimize our game engines for multi-platform development.".localize();
        const notification = new Notification({
          header: "New Insight".localize("heading"),
          text: text,
          weeksUntilFired: 2,
          type: NotificationType.CompanyMilestones,
        });
        notification.setFlag("multiPlatformOptimizeResearchAvailable", true);
        return notification;
      },
    },
  ];
})();
