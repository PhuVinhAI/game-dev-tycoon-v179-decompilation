/**
 * domain/content/decisions/office-upgrades.js — Sự kiện nâng cấp/đời sống văn phòng:
 *   - creditCard: bị trộm thẻ tín dụng (hậu quả của evil >= 2).
 *   - solarPower: EPA mời lắp pin mặt trời (good/evil).
 *   - airCon + 2 callback: chuỗi sự kiện đòi lắp điều hoà (càng từ chối càng đắt).
 *   - productPlacement + Finished: quảng cáo thùng nổ đỏ (Easter egg Portal 2, achievement cake).
 * Đăng ký vào DecisionNotifications (xem decisions/core.js).
 */

import { DecisionNotifications } from "./core.js";
import { Notification, NotificationType } from "../../models/notification.js";
import { GameManager } from "../../../core/game-manager.js";
import { GameGenre } from "../../models/game-genre.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  const decisions = DecisionNotifications;
  decisions.creditCard = {
    id: "creditCard",
    isRandomEvent: true,
    // Chỉ nổ khi đã ác (evil >= 2) — mất 0.7% tiền hiện có
    trigger: function (company) {
      return (
        5e4 < company.cash &&
        !company.flags.creditCardStolen &&
        1 < company.staff.length &&
        2 <= company.flags.evil
      );
    },
    getNotification: function (company) {
      company.flags.creditCardStolen = true;
      company.flags.creditCardDamages = 0.007 * company.cash;
      const staffMember = company.staff.skip(1).pickRandom();
      return new Notification({
        sourceId: "creditCard",
        header: staffMember.name,
        text: "Boss, someone seems to have stolen our credit card information and used it to buy a lot of things in the past three months. Unfortunately we have lost {0}!"
          .localize()
          .format(runtimeGlobals.UI.getLongNumberString(company.flags.creditCardDamages)),
        buttonText: ":-(",
        weeksUntilFired: 12,
        previewImage: "./images/notificationIcons/icon_notification_new_money_penalty.png",
        type: NotificationType.AutoPopup,
      });
    },
    complete: function (choice) {
      GameManager.company.flags.creditCardSwitched = true;
    },
  };
  const EPA_HEADER = "EPA".localize("heading for 'Environmental Protection Agency' story");
  decisions.solarPower = {
    id: "solarPower",
    isRandomEvent: true,
    trigger: function (company) {
      return (
        !company.flags.solarPowerInstalled &&
        2 < company.currentLevel &&
        company.isLaterOrEqualThan(12) &&
        4e5 < company.cash
      );
    },
    getNotification: function (company) {
      return new Notification({
        sourceId: "solarPower",
        header: EPA_HEADER,
        text: "I am an employee of the Environmental Protection Agency and have an offer for you. Your company has a high electrical footprint right now. If you would install solar panels you could decrease your footprint and save money in the long run. We would sponsor 50% of the costs which brings your investment to {0}!\nWould you like to install it?"
          .localize(
            "headings for this story need to use acronym consistent with the Environmental Protection Agency translation. look for 'heading for 'Environmental Protection Agency' story'"
          )
          .format(runtimeGlobals.UI.getShortNumberString(2e5)),
        options: [
          "Install (pay {0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(2e5)),
          "Ignore offer".localize("decision action button"),
        ],
      });
    },
    // Lắp: -200k, +good, đẩy tin tốt; từ chối: +evil
    complete: function (choice) {
      // Tái sử dụng biến (quirk gốc): choice -> company ở cả hai nhánh
      0 === choice
        ? ((choice = GameManager.company),
          choice.flags.good++,
          (choice.flags.solarPowerInstalled = true),
          choice.adjustCash(-2e5, "solar panels".localize("heading")),
          choice.activeNotifications.insertAt(
            0,
            new Notification(
              EPA_HEADER,
              "Great, it was a wise decision installing a solar collector!".localize(),
              ":-)"
            )
          ),
          choice.notifications.push(
            new Notification(
              "Industry News".localize("heading"),
              "{0} has recently installed solar panels in their offices. While the video game and software industries are one of the cleanest industries on earth they do eat up a lot of electricity so installing solar panels can really make an impact."
                .localize("{0} company name")
                .format(choice.name),
              "OK".localize(),
              4,
              {
                type: NotificationType.IndustryNews,
                previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
              }
            )
          ))
        : ((choice = GameManager.company),
          choice.flags.evil++,
          choice.activeNotifications.insertAt(
            0,
            new Notification(
              EPA_HEADER,
              "Sorry to hear that you are declining our offer".localize(),
              "OK".localize()
            )
          ));
    },
  };
  decisions.airCon = {
    id: "airCon1",
    isRandomEvent: true,
    trigger: function (company) {
      return (
        (2 === company.currentLevel || 3 === company.currentLevel) &&
        3 < company.staff.length &&
        !company.flags.airCon1 &&
        2e5 <= company.cash
      );
    },
    getNotification: function (company) {
      company.flags.airCon1 = true;
      // Tái sử dụng biến (quirk gốc): company -> nhân viên đề xuất
      company = company.staff.skip(1).pickRandom();
      return new Notification({
        sourceId: "airCon1",
        header: company.name,
        text: "Boss, it's way too hot in our office and the heat is starting to impact on our work. I've researched and found an air conditioner which would be perfect for us. It costs {0}.\nShould we order it?"
          .localize()
          .format(runtimeGlobals.UI.getShortNumberString(9e4)),
        options: [
          "Yes (pay {0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(9e4)),
          "No".localize(),
        ],
      });
    },
    // Mua: -90k + hiệu ứng hình điều hoà; từ chối: cả team -0.3 hiệu suất + hẹn callback đắt gấp đôi
    complete: function (choice) {
      const company = GameManager.company;
      0 === choice
        ? (company.adjustCash(-9e4, "air conditioner".localize("heading")),
          (company.flags.airConInstalled = true),
          runtimeGlobals.VisualsManager.installAirCon())
        : (company.staff.forEach((member) => {
            member.adjustEfficiency(-0.3);
          }),
          (company.flags.airCon1Declined = 15 + 15 * company.getRandom() + company.currentWeek));
    },
  };
  decisions.airCon1Callback = {
    id: "airCon1Callback",
    isRandomEvent: false,
    trigger: function (company) {
      return (
        !company.flags.airConInstalled &&
        (2 === company.currentLevel || 3 === company.currentLevel) &&
        3 < company.staff.length &&
        !company.flags.airCon2 &&
        2e5 <= company.cash &&
        undefined != company.flags.airCon1Declined &&
        company.flags.airCon1Declined < company.currentWeek
      );
    },
    getNotification: function (company) {
      // Tái sử dụng biến (quirk gốc): company -> nhân viên đề xuất
      company = company.staff.skip(1).pickRandom();
      return new Notification({
        sourceId: "airCon1Callback",
        header: company.name,
        text: "Boss, the heat is becoming a serious problem. Just yesterday my mouse melted and my keyboard is covered in sweat. Not a good environment to work in. We really need an air conditioner.{n}Unfortunately the previous offer has expired and we would need to pay {0}.\nShould we order it?"
          .localize("try to make the reason lightweight and fun")
          .format(runtimeGlobals.UI.getShortNumberString(18e4)),
        options: [
          "Yes (pay {0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(18e4)),
          "No".localize(),
        ],
        weeksUntilFired: 0,
      });
    },
    complete: function (choice) {
      const company = GameManager.company;
      0 === choice
        ? (company.adjustCash(-18e4, "air conditioner".localize("heading")),
          (company.flags.airConInstalled = true),
          runtimeGlobals.VisualsManager.installAirCon())
        : (company.staff.forEach((member) => {
            member.adjustEfficiency(-0.4);
          }),
          (company.flags.airCon2 = true),
          (company.flags.airCon2Declined = 15 + 15 * company.getRandom() + company.currentWeek));
    },
  };
  decisions.airCon2Callback = {
    id: "airCon2Callback",
    isRandomEvent: false,
    trigger: function (company) {
      return (
        !company.flags.airConInstalled &&
        (2 === company.currentLevel || 3 === company.currentLevel) &&
        3 < company.staff.length &&
        2e5 <= company.cash &&
        undefined != company.flags.airCon2Declined &&
        company.flags.airCon2Declined < company.currentWeek
      );
    },
    getNotification: function (company) {
      company = company.staff.skip(1).pickRandom();
      return new Notification({
        sourceId: "airCon2Callback",
        header: company.name,
        text: "Boss, We've had enough and ordered the air conditioner ourselves. Thanks for nothing.".localize(),
        weeksUntilFired: 0,
      });
    },
    // Nhân viên tự mua: -2 evil (trừ điểm "tốt" của sếp), điều hoà vẫn được lắp
    complete: function (choice) {
      // Tái sử dụng biến (quirk gốc): choice -> company
      choice = GameManager.company;
      choice.flags.evil -= 2;
      choice.flags.airConInstalled = true;
      runtimeGlobals.VisualsManager.installAirCon();
    },
  };
  decisions.productPlacement = {
    id: "productPlacement1",
    isRandomEvent: true,
    trigger: function (company) {
      return 3 < company.currentLevel && !company.flags.productPlacement1;
    },
    getNotification: function (company) {
      company.flags.productPlacement1 = true;
      // Tái sử dụng biến (quirk gốc): company -> nội dung thông điệp
      company =
        "Dave Johnson here, CEO of Departure Science. Some of our test subjects were recently exposed to some of your games and, surprisingly, they didn't go totally insane. They seemed to quite enjoy the experience in fact. Anyway, I have some products that need advertising and could do with some product placement.{n}My marketing boys tell me that making you this offer is a bad idea but that's exactly why I want it. I'll pay you {0} to place some of our fine red painted exploding barrels in one of your games. What'd ya say?"
          .localize("see Portal 2 reference hint")
          .format(runtimeGlobals.UI.getShortNumberString(2e5));
      return new Notification({
        sourceId: "productPlacement1",
        header: "Product Placement".localize("heading"),
        text: company,
        options: ["Sure!".localize("decision action button"), "No".localize()],
      });
    },
    // Nhận: +200k và thêm "Exploding Barrels" vào specialItems (chọn được khi dev game)
    complete: function (choice) {
      const company = GameManager.company;
      0 === choice &&
        (company.adjustCash(2e5, "Departure Science".localize("see Portal 2 reference hint")),
        company.activeNotifications.push(
          new Notification(
            "Message".localize("heading"),
            "Excellent! Good to hear you have some spirit in you. One more thing: Don't feel like you have to go and rush those barrels into your next game. I'd rather have you place them in a game where they fit well.\nJohnson out.".localize(
              "see Portal 2 reference hint"
            )
          )
        ),
        (company.flags.productPlacement1Active = true),
        company.specialItems.push(runtimeGlobals.Research.ProductPlacement1));
    },
  };
  decisions.productPlacement1Finished = {
    // Nổ khi game vừa phát hành có chứa feature thùng nổ
    trigger: function (company) {
      return (
        company.flags.productPlacement1Active &&
        !company.flags.productPlacement1Finished &&
        0 < company.gameLog.length &&
        -1 != company.gameLog.last().features.indexOf(runtimeGlobals.Research.ProductPlacement1)
      );
    },
    id: "productPlacement1Finished",
    getNotification: function (company) {
      company.flags.productPlacement1Finished = true;
      company.specialItems.remove(runtimeGlobals.Research.ProductPlacement1);
      // Thành công nếu game là Action — được bánh cake (Portal) + achievement
      let isActionGame = company.gameLog.last().genre === GameGenre.Action,
        messageText =
          "Dave Johnson here! Listen! You did well placing our beloved barrels in {0} - my marketing eggheads say profits are increasing which means more science for us. Well done. Here, have this cake.".localize(
            "see Portal 2 reference hint"
          );
      isActionGame
        ? (company.flags.hadCake = true)
        : (messageText =
            "Dave Johnson here! Listen! Those red exploding barrels I'd asked you to place in your game. Well, seems that folks didn't really enjoy them as much in {0}. Oh well, was worth a try.".localize(
              "see Portal 2 reference hint"
            ));
      messageText = messageText.format(company.gameLog.last().title);
      // Tái sử dụng biến (quirk gốc): company -> notification kết quả
      company = new Notification("Message".localize("heading"), messageText, "OK".localize(), 4);
      isActionGame &&
        ((company.image = "./images/misc/cake.png"),
        company.activateAchievement(runtimeGlobals.Achievements.cake));
      return company;
    },
  };
})();
