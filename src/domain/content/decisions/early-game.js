/**
 * domain/content/decisions/early-game.js — Sự kiện giai đoạn đầu game (level 1, garage):
 *   - hobbyComputerClub: lời mời giao lưu câu lạc bộ máy tính (nhận hype hoặc +secrecy).
 *   - localNewsPaper: báo địa phương xin phỏng vấn (+hype khi game ra mắt).
 *   - firstMatureGame: báo hỏi về game 18+ đầu tiên.
 *   - *ActiveCallback: cộng hype treo khi tin tức tương ứng được đăng.
 * Đăng ký vào DecisionNotifications (xem decisions/core.js).
 */

import { DecisionNotifications } from "./core.js";
import { Notification, NotificationType } from "../../models/notification.js";
import { GameManager } from "../../../core/game-manager.js";

(function () {
  const decisions = DecisionNotifications;
  decisions.hobbyComputerClub = {
    id: "hobbyComputerClub",
    isRandomEvent: true,
    trigger: function (company) {
      return (
        !company.flags.hobbyComputerClub &&
        1 === company.currentLevel &&
        1 < company.gameLog.length &&
        company.isEarlierOrEqualThan(2)
      );
    },
    getNotification: function (company) {
      company.flags.hobbyComputerClub = true;
      return new Notification({
        header: "Invitation".localize("heading"),
        text: "Hi, I'm Gordon Hench the host of the local hobby computer club. I just discovered that your company is close-by. I'm a huge fan of {0} and would love for you to join our meetup this week!\nEagerly awaiting your reply.\nGordon"
          .localize()
          .format(company.gameLog.pickRandom().title),
        sourceId: "hobbyComputerClub",
        options: [
          "Sure".localize("decision action button"),
          "No time".localize("decision action button"),
        ],
      });
    },
    // Tham gia: +8-13 hype (vào game đang dev hoặc để dành cho game sau); từ chối: +secrecy
    complete: function (choice) {
      const company = GameManager.company;
      0 === choice
        ? (company.activeNotifications.addRangeAt(
            0,
            new Notification(
              "Invitation".localize("heading"),
              "Thank you very much! I'm sure our members will love what you have to say.\nGordon".localize()
            )
          ),
          company.notifications.push(
            new Notification({
              header: "Computer Club".localize("heading"),
              text: "Hi I'm Frank More. We met at the Hobby Computer Club a week ago. Just wanted to say thanks for talking about your projects. I love your games and have told all my friends about them.".localize(),
              weeksUntilFired: 2,
            })
          ),
          (choice = 8 + 5 * company.getRandom()),
          company.currentGame
            ? (company.currentGame.hypePoints += choice)
            : (company.flags.nextGameHypeBonus += choice))
        : (company.flags.secrecy++,
          company.activeNotifications.insertAt(
            0,
            new Notification(
              "Invitation".localize("heading"),
              "Sorry to hear that you are busy.\nGordon".localize()
            )
          ));
      // (choice được tái sử dụng làm lượng hype — quirk gốc)
    },
  };
  decisions.localNewsPaper = {
    id: "localNewsPaper",
    isRandomEvent: true,
    trigger: function (company) {
      return (
        !company.flags.localNewsPaper &&
        1 === company.currentLevel &&
        1 <= company.gameLog.length &&
        company.isEarlierOrEqualThan(2, 7) &&
        company.isGameProgressBetween(0.4, 0.9)
      );
    },
    getNotification: function (company) {
      company.flags.localNewsPaper = true;
      return new Notification({
        header: "Local News".localize("heading"),
        text: "Hi, I'm Caroline Richards from the local news. I've heard rumours that you are already working on your next game and would love to do an interview about this. Do you have some time?".localize(),
        options: [
          "Sure".localize("decision action button"),
          "No time".localize("decision action button"),
        ],
        sourceId: "localNewsPaper",
        previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
        type: NotificationType.IndustryNews,
      });
    },
    // Đồng ý: hẹn bonus hype 5-13 (cộng khi bài báo đăng — localNewsActiveCallback); từ chối: +secrecy
    complete: function (choice) {
      const company = GameManager.company;
      if (0 === choice) {
        company.activeNotifications.addRangeAt(
          0,
          new Notification(
            "Local News".localize("heading"),
            "Great!\n\n\n ... Thank you for your time.{n}The interview should be published soon.".localize()
          ).split()
        );
        company.flags.interviewHypePointsBonus = 5 + 8 * company.getRandom();
        // Tái sử dụng biến (quirk gốc): choice -> tên công ty -> nội dung bài báo
        choice = company.name;
        const founderName = company.staff[0].name,
          doneFragment = company.currentGame.flags.isNewCombination
            ? "not done".localize("localNewsPaperFragment")
            : "done".localize("localNewsPaperFragment");
        choice =
          "{0}, a local start-up, is trying to make it big in the gaming industry. The company has already published {1} games and is working hard on their next.{n}In an interview founder {2} said that the next game is going to be a {3}/{4} game, something the company has {5} before. It's great to see small local companies enter exciting new industries. All the best of luck to {0}."
            .localize(
              "{0} is company name, {1} nr. of games, {2} player name, {3} topic name, {4} genre name, {5} either not done/done (localNewsPaperFragment)"
            )
            .format(
              choice,
              company.gameLog.length,
              founderName,
              company.currentGame.topic.name,
              company.currentGame.genre.name,
              doneFragment
            );
        company.notifications.push(
          new Notification({
            header: "Local News".localize("heading"),
            text: choice,
            weeksUntilFired: 0.5,
            sourceId: "localNewsActiveCallback",
            previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
            type: NotificationType.IndustryNews,
          })
        );
      } else
        (company.flags.secrecy++,
          company.activeNotifications.insertAt(
            0,
            new Notification("Local News".localize("heading"), "Sorry to bother you".localize())
          ));
    },
  };
  // Khi bài báo địa phương được đăng: cộng bonus hype đã hẹn vào game đang dev
  decisions.localNewsActiveCallback = {
    id: "localNewsActiveCallback",
    trigger: function () {
      return false;
    },
    complete: function () {
      GameManager.company.currentGame &&
        GameManager.company.flags.interviewHypePointsBonus &&
        (GameManager.company.currentGame.hypePoints +=
          GameManager.company.flags.interviewHypePointsBonus);
      GameManager.company.flags.interviewHypePointsBonus = 0;
    },
  };
  decisions.firstMatureGame = {
    id: "firstAdultGame",
    // Quirk gốc: trigger có side-effect — đặt cờ ngay trong lần kiểm tra đầu trúng điều kiện
    trigger: function (company) {
      return company.isGameProgressBetween(0.35, 0.9) &&
        "mature" === company.currentGame.targetAudience &&
        !company.flags.firstMatureGame
        ? (company.flags.firstMatureGame = true)
        : false;
    },
    getNotification: function () {
      const header = "Media Enquiry".localize("heading"),
        text =
          "Hi, I'm Steve O'Connell, a reporter for Planet GG.\nWe've heard a rumour that your company is developing a game for mature audiences.\nWould you be willing to give an interview about this?".localize();
      return new Notification({
        sourceId: "firstAdultGame",
        header: header,
        text: text,
        options: [
          "Give interview".localize("decision action button"),
          "No comment".localize("decision action button"),
        ],
        weeksUntilFired: 2,
        previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
        type: NotificationType.IndustryNews,
      });
    },
    // Trả lời: boost founder + hẹn hype 5-17; từ chối: +secrecy, hype nhỏ hơn (2-6) qua tin đồn
    complete: function (choice) {
      const company = GameManager.company,
        expertComment =
          "Many industry experts say that sooner or later games with mature themes will become more common. We are curious to see how the market will react to these games.".localize();
      undefined == company.flags.secrecy && (company.flags.secrecy = 0);
      0 === choice
        ? (company.staff[0].adjustBoostRechargeProgress(0.3),
          company.staff[0].adjustEfficiency(0.3),
          (company.flags.interviewHypePointsBonus = 5 + 12 * company.getRandom()),
          company.notifications.push(
            new Notification({
              header: "Industry News".localize("heading"),
              text:
                "Planet GG has recently published an interview with {0}. According to the interview the company is working on its first game targeted at mature players. {1}, owner and CEO of {0} said, 'We think that players are looking for more mature content in games and we are willing to take a risk to give it to them.'{n}"
                  .localize("{0} company name, {1} staff name")
                  .format(company.name, company.staff[0].name) + expertComment,
              weeksUntilFired: 1,
              sourceId: "firstMatureGameInterviewActiveCallback",
              previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
              type: NotificationType.IndustryNews,
            })
          ),
          company.activeNotifications.addRangeAt(
            0,
            new Notification(
              "Media Enquiry".localize("heading"),
              "Great!\n\n\n ... Thank you for your time.{n}We will publish the interview next week.".localize()
            ).split()
          ))
        : (company.flags.secrecy++,
          (company.flags.interviewHypePointsBonus = 2 + 4 * company.getRandom()),
          company.notifications.push(
            new Notification({
              header: "Industry News".localize("heading"),
              text:
                "There have been rumours circulating in the industry that {0} might be working on a game for mature audiences."
                  .localize("{0} company name")
                  .format(company.name) + expertComment,
              weeksUntilFired: 3,
              sourceId: "firstMatureGameInterviewActiveCallback",
              previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
              type: NotificationType.IndustryNews,
            })
          ),
          company.activeNotifications.insertAt(
            0,
            new Notification(
              "Media Enquiry".localize("heading"),
              "Okay. Thank you for your time.".localize()
            )
          ));
    },
  };
  // Khi bài phỏng vấn/tin đồn mature game được đăng: cộng bonus hype đã hẹn
  decisions.firstMatureGameInterviewActiveCallback = {
    id: "firstMatureGameInterviewActiveCallback",
    trigger: function () {
      return false;
    },
    complete: function () {
      GameManager.company.currentGame &&
        GameManager.company.flags.interviewHypePointsBonus &&
        (GameManager.company.currentGame.hypePoints +=
          GameManager.company.flags.interviewHypePointsBonus);
      GameManager.company.flags.interviewHypePointsBonus = 0;
    },
  };
})();
