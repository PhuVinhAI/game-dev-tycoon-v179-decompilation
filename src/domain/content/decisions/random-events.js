/**
 * domain/content/decisions/random-events.js — Random event "đen tối":
 *   - scam1: thư lừa đảo kiểu Nigeria (mất 120k nếu tin).
 *   - patchRequired: game vừa phát hành lộ bug, fan đòi patch.
 *   - industrialSpyTopic / industrialSabotage: gián điệp công nghiệp (mua topic lậu / phá hoại đối thủ).
 * Đăng ký vào DecisionNotifications (xem decisions/core.js).
 *
 * SỬA LỖI TÁCH FILE: hàm đảo ký tự tên công ty được scam1 gọi trực tiếp.
 * Khi tách mỗi file một IIFE, scope vỡ → ReferenceError lúc scam1 nổ. Hàm được chép lại
 * tại đây y nguyên logic gốc (interviews-finance.js cũng có bản sao riêng cho phần của nó).
 */

import { DecisionNotifications } from "./core.js";
import { Notification, NotificationType } from "../../models/notification.js";
import { GameManager } from "../../../core/game-manager.js";
import { General } from "../../simulation/general.js";
import { Topics } from "../topics.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  const decisions = DecisionNotifications;
  // Đảo ký tự thứ 2<->3 và 5<->6 của tên — giả lập scammer viết sai tên công ty (logic gốc, không đổi)
  const scrambleName = function (name) {
    let swapped;
    if (3 < name.length) {
      swapped = name[3];
      name = name.replaceAt(3, name[2]);
      name = name.replaceAt(2, swapped);
    }
    7 < name.length &&
      ((swapped = name[6]), (name = name.replaceAt(6, name[5])), (name = name.replaceAt(5, swapped)));
    return name;
  };
  decisions.scam1 = {
    id: "scam1",
    isRandomEvent: true,
    trigger: function (company) {
      return company.isLaterOrEqualThan(10) && !company.flags.scam1;
    },
    getNotification: function (company) {
      company.flags.scam1 = true;
      // Tái sử dụng biến (quirk gốc): company -> tên công ty đã bị đảo ký tự
      company = scrambleName(company.name);
      return new Notification({
        sourceId: "scam1",
        header: "Investment".localize("heading"),
        text: "Dear esteemed sir/madame.\nI'm financial advisor to CEO at WOMOBA OIL LIMITED in Nigeria. I'm writing because I know of your high repute and trustworthiness. Our CEO has authorzied me to invest {0} in {1}.{n}We have deposited the amount at a safe bank and will transfer this money to you but the bank requires confirmation from you. If you wish to receive the funds you must transfer a one-time verification payment of {2}. I trust in you."
          .localize(
            "Note: this is a scam msg in game. immitate scammers language such as odd choice of words,  typos etc. {0} investAmount, {1} company name, {2} payment amount"
          )
          .format(
            runtimeGlobals.UI.getShortNumberString(25e5),
            company,
            runtimeGlobals.UI.getShortNumberString(12e4)
          ),
        options: [
          "Pay ({0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(12e4)),
          "Decline".localize("decision action button"),
        ],
      });
    },
    // Trả tiền (choice 0): mất 120k + cả team (trừ sếp) -0.3 hiệu suất; tin tức luôn được đẩy sau đó
    complete: function (choice) {
      const company = GameManager.company;
      0 === choice &&
        (company.adjustCash(
          -12e4,
          "Gullibility Tax".localize("name of expense when player falls into the scam trap.")
        ),
        company.staff.skip(1).forEach((member) => {
          member.adjustEfficiency(-0.3);
        }));
      company.notifications.push(
        new Notification(
          "News".localize("heading"),
          "It appears that recently a few companies have fallen victim to Nigerian scammers.\nThe scammers often claimed to invest large sums of money into companies but required a sizable up-front payment to make the deal.{n}Those who were unwise enough to pay will not see their money again.\nPolice are investigating but seem helpless to stop these international scammers.".localize(),
          "OK".localize(),
          5 + 4 * company.getRandom(),
          {
            type: NotificationType.Others,
            previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
          }
        )
      );
    },
  };
  decisions.patchRequired = {
    id: "patchRequired",
    isRandomEvent: true,
    // Nổ khi game mới phát hành 2-30 tuần, đang dev dự án khác >= 10%, cách lần patch trước >= 60k tuần game-time
    trigger: function (company) {
      return (
        1 < company.currentLevel &&
        2 < company.gameLog.length &&
        100 < company.fans &&
        company.gameLog.last().releaseWeek + 2 < company.currentWeek &&
        company.isGameProgressBetween(0.1) &&
        company.gameLog.last().releaseWeek + 30 > company.currentWeek &&
        (!company.flags.patchData ||
          company.flags.patchData.lastPatchEvent + 6e4 * GameManager.SECONDS_PER_WEEK <
            GameManager.gameTime)
      );
    },
    getNotification: function (company) {
      company.flags.patchData || (company.flags.patchData = {});
      company.flags.patchData.lastPatchEvent = GameManager.gameTime;
      const lastGame = company.gameLog.last(),
        costUnits = Math.floor(
          (0.05 * lastGame.costs + 0.15 * lastGame.costs * company.getRandom()) / 1e4
        );
      company.flags.patchData.gameName = lastGame.title;
      company.flags.patchData.canEarnBonus = 5 > lastGame.bugs;
      company.flags.patchData.patchCost = 1e4 * costUnits + 1e4;
      company.flags.patchData.patchAvailableUntil =
        GameManager.gameTime + 3e3 * GameManager.SECONDS_PER_WEEK;
      // Mất fan ngay lập tức theo lượng fan game vừa đem lại
      const fansLost = Math.abs(
        Math.floor(0.1 * lastGame.fansChanged + 0.2 * lastGame.fansChanged * company.getRandom())
      );
      company.adjustFans(-fansLost);
      company.flags.patchData.fansChange = fansLost;
      // Tin "không chịu patch" hẹn 7 tuần — bị huỷ nếu người chơi phát hành patch kịp
      const newsNotification = new Notification({
        flags: { isPatchNotification: true },
        header: "News".localize("heading"),
        text: "The recent pleas for a patch for {0} seem to have been unanswered by {1}.\nMany fans have voiced their disappointment."
          .localize("{0} game title, {1} company name")
          .format(lastGame.title, company.name),
        weeksUntilFired: 7,
        type: NotificationType.Others,
        previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
      });
      company.notifications.push(newsNotification);
      return new Notification({
        header: "Bugs!".localize("heading"),
        text: "Oh no! It seems that {0} had quite a few undiscovered bugs when we released it.\nSome of our customers are having a bad time with this and they demand that we patch the game.{n}We could either spend the money and time to patch it or ignore their pleas. If you want to patch the game then {1} on a character and use the action menu to develop a patch but make sure that you don't wait for too long."
          .localize("{0} game title, {1} click/touch verb")
          .format(lastGame.title, runtimeGlobals.Tutorial.getClickVerb()),
        type: NotificationType.Events,
        previewImage: "./images/notificationIcons/icon_notification_gamers_enquiry.png",
      });
    },
  };
  // Nhãn chi phí dùng chung cho các phi vụ phi pháp
  const ILLEGAL_EXPENSE_LABEL = "Administrative Expenses".localize(
    "label of expense for illegal activity"
  );
  decisions.industrialSpyTopic = {
    id: "industrialSpyTopic",
    isRandomEvent: true,
    // Tối đa 2 lần mỗi save; cần còn topic đã ra thị trường nhưng chưa sở hữu (>3) và đã mở research
    trigger: function (company) {
      return (
        0 < company.cash &&
        company.isLaterOrEqualThan(4) &&
        company.researchEnabled &&
        3 < General.getAvailableTopics(company).except(company.topics).length &&
        (!company.flags.industrialSpyTopic || 2 > company.flags.industrialSpyTopic)
      );
    },
    getNotification: function (company) {
      const topic = General.getAvailableTopics(company).except(company.topics).pickRandom();
      company.flags.industrialSpyTopicRef = topic.id;
      undefined == company.flags.industrialSpyTopic
        ? (company.flags.industrialSpyTopic = 1)
        : company.flags.industrialSpyTopic++;
      let amount = 5 + 60 * company.getRandom();
      amount = 1e3 * Math.floor(amount);
      company.flags.industrialSpyTopicAmount = amount;
      // Tái sử dụng biến (quirk gốc): company -> nội dung thông điệp "mã hoá"
      company =
        "HgqNHQobJHLKypvBXJPe6+Eg1Z0Dccx Ra585nXkuRPR9AWS QZoIqQkcTm+qO7ahqZXq YL1P5qU39WUpJDrUgj 4jsQdncebVlj3oQhkAvC7z0ZH jz4yCn0h/dLlNzspebs6B7 C9QwqCY2KIizX3DRvA4 RIb1D99e6mC1mPLNlQ j9WenbAbWXGw8yK/AQeBO2G==" +
        "{n}This is a very special offer. Our agents have recently managed to 'borrow' some research information which might be of interest to you.\nIf you are interested then transfer {0} to the enclosed uplink location.\nWe'll contact you, Agent Blowfish"
          .localize(
            "use writing style of secret agent msg (in game it was decrypted). keep words 'blowfish' and 'uplink' in the message."
          )
          .format(runtimeGlobals.UI.getShortNumberString(amount));
      return new Notification({
        sourceId: "industrialSpyTopic",
        header: "Proposition".localize("heading"),
        text: company,
        buttonText: "Decrypt Message".localize("decision action button"),
        options: [
          "Transfer ({0})"
            .localize("decision action button; as in Transfer amount of money")
            .format(runtimeGlobals.UI.getShortNumberString(amount)),
          "Decline".localize("decision action button"),
        ],
      });
    },
    // Chấp nhận: mất tiền, nhận topic, +evil; từ chối: +good (và +secrecy nếu đã có)
    complete: function (choice) {
      const company = GameManager.company;
      if (0 === choice) {
        const amount = company.flags.industrialSpyTopicAmount,
          topic = Topics.topics.first(function (candidate) {
            return candidate.id === company.flags.industrialSpyTopicRef;
          });
        company.adjustCash(-amount, ILLEGAL_EXPENSE_LABEL);
        company.topics.push(topic);
        const replyText =
          "OLvsz3uLP6QeZEeL0XuUDw===={n}" +
          "Thank you for your business.".localize() +
          "\n\n" +
          "You have successfully researched {0}.".localize("{0} topic name").format(topic.name);
        company.activeNotifications.addRangeAt(
          0,
          new Notification({
            header: "Transaction complete".localize("heading"),
            text: replyText,
            buttonText: ["Decrypt Message".localize("decision action button"), "OK".localize()],
          }).split()
        );
        company.flags.evil++;
      } else (company.flags.secrecy && company.flags.secrecy++, company.flags.good++);
    },
  };
  decisions.industrialSabotage = {
    id: "industrialSabotage",
    isRandomEvent: true,
    trigger: function (company) {
      return (
        0 < company.cash &&
        company.isLaterOrEqualThan(6) &&
        (!company.flags.industrialSabotage || 2 > company.flags.industrialSabotage)
      );
    },
    getNotification: function (company) {
      let amount;

      undefined == company.flags.industrialSabotage
        ? (company.flags.industrialSabotage = 1)
        : company.flags.industrialSabotage++;
      // Quirk gốc: `amount` khai báo var 2 lần trong cùng câu lệnh
      ((amount = 50 + 120 * company.getRandom()), (amount = 1e3 * Math.floor(amount)));
      company.flags.industrialSabotageAmount = amount;
      // Tái sử dụng biến (quirk gốc): company -> nội dung thông điệp "mã hoá"
      company =
        "A9zbngUAfnu5aIo7ot2J LouBaOVUlVftN22gJaP2V3gS+N7 7vaRCtIb2TpaVPsh651s3sT6n gp21VgO2KCiFRtKhp/he OixN+XSB00RBXZhMrb1rYNWsZ+xRNBTZCljm/U QrUmzYrArkPNeusa65R+y TNXSWMZmWSSMv+mAokr0==={n}" +
        "This is a very special offer. Our agents have recently managed to gain access to some critical systems of one of your competitors.\nIf you want to play war games then transfer {0} to the enclosed location and we'll initiate sabotage.,\nAgent Blowfish"
          .localize(
            "use writing style of secret agent msg (in game it was decrypted). keep words 'war games' and 'blowfish' in the message."
          )
          .format(runtimeGlobals.UI.getShortNumberString(amount));
      return new Notification({
        sourceId: "industrialSabotage",
        header: "Proposition".localize("heading"),
        text: company,
        buttonText: "Decrypt Message".localize("decision action button"),
        options: [
          "Sabotage ({0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(amount)),
          "Decline".localize("decision action button"),
        ],
      });
    },
    complete: function (choice) {
      const company = GameManager.company;
      if (0 === choice) {
        company.adjustCash(-company.flags.industrialSabotageAmount, ILLEGAL_EXPENSE_LABEL);
        const replyText = "0DeAZWaEfhmiEuRgn7WWdw===={n}" + "Thank you for your business.".localize();
        company.activeNotifications.addRangeAt(
          0,
          new Notification({
            header: "Transaction complete".localize("heading"),
            text: replyText,
            buttonText: ["Decrypt Message".localize("decision action button"), "OK".localize()],
          }).split()
        );
        company.flags.evil++;
        company.getRandom(); // quirk gốc: roll RNG rồi bỏ kết quả — vẫn phải giữ để không lệch chuỗi random
        company.notifications.push(
          new Notification({
            header: "News".localize("heading"),
            text: "In a statement the game development company {0} has said that they have been the victim of industrial sabotage. Unfortunately development on their current project has been severely affected.\nPolice are investigating."
              .localize("{0} is random company name")
              .format(runtimeGlobals.CompanyNames.pickRandom()),
            weeksUntilFired: 3 + 4 * company.getRandom(),
            type: NotificationType.Others,
            previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
          })
        );
      } else company.flags.good++;
    },
  };
})();
