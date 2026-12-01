/**
 * domain/content/decisions/console-endgame.js — Sự kiện console tự làm & kết thúc cốt truyện:
 *   - announceConsole: hỏi có công bố console đang phát triển không (từ hardware lab).
 *   - endOfGame1 / endOfGameNative: thông điệp cảm ơn khi hết cốt truyện.
 *   - gameinterview: báo chí xin phỏng vấn về game đang dev (dẫn tới gameInterviewQ1/Q2).
 * Đăng ký vào DecisionNotifications (xem decisions/core.js).
 */

import { DecisionNotifications } from "./core.js";
import { GameManager } from "../../../core/game-manager.js";
import { Notification, NotificationType } from "../../models/notification.js";
import { SalesEvents } from "../../simulation/sales-events.js";
import { General } from "../../simulation/general.js";

(function () {
  const decisions = DecisionNotifications;
  decisions.announceConsole = {
    id: "announceConsole",
    trigger: function (company) {
      return false;
    },
    getNotification: function (company) {
      // Tái sử dụng biến (quirk gốc): company -> hwProject -> nội dung thông điệp
      company = GameManager.currentHwProject;
      company =
        "Boss, I think it's time to announce the {0} to the world. Should we go ahead and make a press release?"
          .localize("{0} custom console name")
          .format(company.name);
      return new Notification({
        sourceId: "announceConsole",
        header: "Hardware lab".localize(),
        text: company,
        options: [
          "Announce".localize("decision action button"),
          "Don't announce".localize("decision action button"),
        ],
        type: NotificationType.AutoPopup,
      });
    },
    // Công bố: đẩy tin "Industry News" (nội dung khác nhau giữa console đầu tiên và console kế nhiệm)
    complete: function (choice) {
      const company = GameManager.company;
      if (0 === choice) {
        let hwProject = GameManager.currentHwProject,
          newsText;
        if (1 === GameManager.currentHwProject.version)
          newsText =
            "In a surprise announcement {0}, a company known for games such as {1} has revealed that they have been working on their very own game console. The console which is called {2} is said to compete with the high end consoles from companies like Microsoft and Sony.{n}We are eager to see how much of an impact this new console will have."
              .localize()
              .format(company.name, company.getBestSeller().title, hwProject.name);
        else {
          const previousConsole = company.licencedPlatforms.last(function (platform) {
            return platform.isCustom;
          });
          const successFragment =
            0.7 > previousConsole.successFactor
              ? " which had only limited commercial success.".localize(
                  "consoleAnnouncementPastSuccessFragment"
                )
              : 1 >= previousConsole.successFactor
                ? "which had moderate commercial success.".localize(
                    "consoleAnnouncementPastSuccessFragment"
                  )
                : "which had a sizeable following and really made an impact in the market.".localize(
                    "consoleAnnouncementPastSuccessFragment"
                  );
          newsText =
            "{0} has announced that they are working on a new game console. The console named {1} is planned as a successor to their earlier contender, the {2} "
              .localize("{2} is consoleAnnouncementPastSuccessFragment")
              .format(company.name, hwProject.name, previousConsole.name) + successFragment;
        }
        company.activeNotifications.insertAt(
          0,
          new Notification("Hardware lab".localize(), "I will get right to it.".localize())
        );
        const announceNotification = new Notification({
          header: "Industry News".localize("heading"),
          text: newsText,
          image: GameManager.currentHwProject.iconUri,
          weeksUntilFired: 0.7,
        });
        hwProject.announced = true;
        company.notifications.push(announceNotification);
      } else
        company.activeNotifications.insertAt(
          0,
          new Notification("Hardware lab".localize(), "Okay, you are the boss.".localize())
        );
    },
  };
  decisions.endOfGame1 = {
    id: "endOfGame1",
    trigger: function () {
      return false;
    },
    isRandom: false,
    getNotification: function (company) {
      company =
        "Congratulations on finishing Tech Industry Tycoon and thank you for playing! If you wish you can continue playing but please note that there will be no more platform releases or other story elements.".localize();
      return new Notification({
        sourceId: "endOfGame1",
        header: "Thank you".localize("heading"),
        text: company,
        image: "images/techindustry.png",
        type: NotificationType.AutoPopup,
      });
    },
    complete: function (choice) {
      const company = GameManager.company,
        continueNotification = new Notification(
          "Continue game".localize("heading"),
          "If you wish you can continue playing but please note that there will be no more platform releases or other story elements.".localize(),
          { type: NotificationType.AutoPopup }
        );
      company.notifications.push(continueNotification);
    },
  };
  decisions.endOfGameNative = {
    id: "endOfGameNative",
    trigger: function () {
      return false;
    },
    isRandom: false,
    getNotification: function (company) {
      // Tái sử dụng biến (quirk gốc): company -> nội dung thông điệp
      company =
        "Congratulations on finishing Tech Industry Tycoon and thank you for playing! If you enjoyed our little game then please consider telling your friends about it.".localize() +
        "{n}" +
        "If you wish you can continue playing but please note that there will be no more platform releases or other story elements.".localize();
      return new Notification({
        header: "Thank you".localize("heading"),
        text: company,
        image: "images/techindustry.png",
        type: NotificationType.AutoPopup,
      });
    },
  };
  decisions.gameinterview = {
    id: "gameinterview",
    // Cần > 10k fan, đang dev 20-90%, cách lần phỏng vấn trước >= 80k tuần game-time
    trigger: function (company) {
      return (
        company.isGameProgressBetween(0.2, 0.9) &&
        1e4 < company.fans &&
        (!company.flags.lastInterviewEvent ||
          company.flags.lastInterviewEvent < GameManager.gameTime - 8e4 * GameManager.SECONDS_PER_WEEK)
      );
    },
    isRandom: true,
    getNotification: function (company) {
      if (company.currentGame) {
        const source = SalesEvents.getPossibleSources(company).pickRandom();
        company.flags.lastInterviewEvent = GameManager.gameTime;
        company.flags.interviewSource = source;
        // Tái sử dụng biến (quirk gốc): company -> nội dung thông điệp
        company =
          "Hi, this is {0} from {1}. I got word that {2} is working on a new game.\nWould you be willing to share some information on your current game project and do an interview about it?"
            .localize()
            .format(source.author, source.name, company.name);
        return new Notification({
          sourceId: "gameinterview",
          header: "Media Enquiry".localize("heading"),
          text: company,
          options: [
            "Agree".localize("decision action button"),
            "Decline".localize("decision action button"),
          ],
          previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
        });
      }
    },
    // Đồng ý: -secrecy, vào chuỗi câu hỏi Q1/Q2; từ chối: +secrecy, 50% bị báo viết bài đồn (+hype theo điểm game trước)
    complete: function (choice) {
      let company = GameManager.company,
        source = company.flags.interviewSource,
        game = company.currentGame;
      if (0 === choice)
        (company.flags.secrecy--,
          company.activeNotifications.addRangeAt(
            0,
            decisions.gameInterviewQuestions.getNotification(company, game).split()
          ));
      else if ((company.flags.secrecy++, 0.5 <= company.getRandom())) {
        let lastGame = company.gameLog.slice(-1)[0],
          newsText = "{0} has declined a request for an interview about their current project.\n"
            .localize()
            .format(company.name);
        // Tái sử dụng biến (quirk gốc): choice -> lượng hype cộng thêm
        choice = 0;
        7 <= lastGame.score
          ? ((newsText +=
              "Given that their most recent game {0} enjoyed universal success we simply cannot wait for them to unveil their new project!"
                .localize()
                .format(lastGame.title)),
            (choice += 20 + 20 * company.getRandom()))
          : 5 < lastGame.score
            ? ((newsText +=
                "With {0} only receiving a lukewarm reception, fans are sure to be expecting better from them and we are curious about their next title."
                  .localize()
                  .format(lastGame.title)),
              (choice += 10 + 10 * company.getRandom()))
            : ((newsText +=
                "Hopefully the company can do better than last time. We don't need another {0}."
                  .localize()
                  .format(lastGame.title)),
              (choice += 5 + 5 * company.getRandom()));
        choice *= General.getGameSizePointsFactor(game);
        2 < company.flags.secrecy && (choice *= 2);
        choice = Math.round(choice);
        // Tái sử dụng biến (quirk gốc): source -> notification tin đồn
        source = new Notification({
          header: source.name,
          text: newsText,
          weeksUntilFired: 0.2 + 0.2 * company.getRandom(),
          previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
        });
        source.adjustHype(choice);
        company.notifications.push(source);
      }
    },
  };
})();
