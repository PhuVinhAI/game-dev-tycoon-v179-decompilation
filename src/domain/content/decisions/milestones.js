/**
 * domain/content/decisions/milestones.js — Mốc tiến trình chính & cứu trợ tài chính:
 *   - moveToLevel2/3/4: chuyển văn phòng (garage → technology park → nâng cấp → trụ sở lớn).
 *   - unlockHwLab / unlockrnDLab: mở hardware lab & R&D lab (level 4, cần specialist).
 *   - bailout / miniBailout / inDevBailout: ngân hàng cứu khi sắp phá sản (trả lại + lãi).
 *   - gameOver: hộp thoại hết tiền — chơi lại level hoặc game mới.
 * Đăng ký vào DecisionNotifications (xem decisions/core.js).
 */

import { DecisionNotifications } from "./core.js";
import { GameManager } from "../../../core/game-manager.js";
import { Notification, NotificationType } from "../../models/notification.js";
import { WorkstationService } from "../../workstation/workstation-service.js";
import { Media } from "../../simulation/media.js";
import { General } from "../../simulation/general.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  const decisions = DecisionNotifications;
  decisions.moveToLevel2 = {
    id: "moveToLevel2",
    // Đủ điều kiện chuyển (idle, level 1, >= 1M); bản Lite chỉ hiện thông báo giới hạn rồi chặn
    trigger: function (company) {
      const canMove =
        GameManager.isIdle() &&
        1 === company.currentLevel &&
        0 < company.gameLog.length &&
        1e6 <= company.cash &&
        (!company.flags.lastMoveUpLevelQ ||
          company.flags.lastMoveUpLevelQ <= GameManager.gameTime - 2e4 * GameManager.SECONDS_PER_WEEK);
      return canMove;
    },
    getNotification: function (company) {
      company.flags.lastMoveUpLevelQ = GameManager.gameTime;
      // Tái sử dụng biến (quirk gốc): company -> nội dung thông điệp
      company =
        "Congratulations! You have made quite a name for yourself and have saved up a lot of capital. If you want to grow the company further then moving into a new office is the next step. I've found the perfect office, situated in a technology park. Would you like to move your company to the next level?".localize();
      return new Notification({
        sourceId: "moveToLevel2",
        header: "New Office?".localize("heading"),
        text: company,
        options: [
          "Move (pay {0})"
            .localize("decision action button; move as in move to new office")
            .format(runtimeGlobals.UI.getShortNumberString(15e4)),
          "Not yet".localize("decision action button"),
        ],
      });
    },
    // Chuyển: -150k, lên level 2, tự lưu save mốc "L2"
    complete: function (choice) {
      const company = GameManager.company;
      0 === choice &&
        ((company.currentLevel = 2),
        WorkstationService.applyPlayerBaselineForLevel(company, 2),
        company.adjustCash(-15e4, "New Office".localize()),
        runtimeGlobals.VisualsManager.nextLevel(),
        Media.createLevel2Notifications(),
        runtimeGlobals.Tutorial.level2(),
        GameManager.save(GameManager.company.slot + "L2"));
    },
  };
  decisions.bailout = {
    id: "bailout",
    isRandomEvent: false,
    trigger: function (company) {
      return false;
    },
    // Chỉ dùng được khi chưa có bailout treo và lần trước đã qua >= 24k tuần game-time
    canUse: function (company) {
      return company.flags.bailoutAmount
        ? false
        : !company.flags.bailoutPaybackTime ||
            company.flags.bailoutPaybackTime <
              GameManager.gameTime - 24e3 * GameManager.SECONDS_PER_WEEK;
    },
    getNotification: function (company) {
      let amount, amountText, offerText;

      // Khoản vay = |nợ| x hệ số theo level (1.5/2/3.2/2.5), làm tròn nghìn; trả lại 1.8x sau 1 năm
      // Quirk gốc: `amount` khai báo var 3 lần trong cùng câu lệnh
      ((amount = Math.abs(company.cash)),
        (amount = amount * [1.5, 2, 3.2, 2.5][company.currentLevel - 1]),
        (amount = 1e3 * Math.floor(amount / 1e3)));
      company.flags.bailoutAmount = amount;
      company.flags.bailoutPaybackAmount = 1.8 * amount;
      ((amountText = runtimeGlobals.UI.getLongNumberString(amount)),
        // Quirk gốc: `offerText` khai báo var 2 lần (câu mở đầu + điều khoản)
        (offerText =
          "It seems that you have some serious financial difficulties and your company is about to go bankrupt. After careful consideration we have decided to offer you a deal.".localize()),
        (offerText =
          offerText +
          ("\n" +
            "We will give you {0} which should move you out of the danger zone but in return you have to commit to pay us {1} in a year's time.".localize())));
      return new Notification({
        sourceId: "bailout",
        header: "Bank offer".localize("heading"),
        text: offerText.format(
          amountText,
          runtimeGlobals.UI.getLongNumberString(company.flags.bailoutPaybackAmount)
        ),
        options: [
          "Agree (receive {0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(amount)),
          "No (go bankrupt)".localize("decision action button"),
        ],
        image: "./images/notificationIcons/icon_notification_bancruptcy.png",
        type: NotificationType.AutoPopup,
      });
    },
    // Nhận vay: nhắc nợ ở tuần 36, tự động trừ 1.8x ở tuần 48; từ chối: kiểm tra game over
    complete: function (choice) {
      const company = GameManager.company;
      if (0 === choice) {
        const paybackAmount = 1.8 * company.flags.bailoutAmount;
        company.adjustCash(company.flags.bailoutAmount, "Bailout".localize("heading"));
        company.flags.bailoutPaybackTime = GameManager.gameTime + 48e3 * GameManager.SECONDS_PER_WEEK;
        company.flags.bailouts = isNaN(company.flags.bailouts) ? 1 : company.flags.bailouts + 1;
        const reminderNotification = new Notification(
          "Bank".localize("heading"),
          "This is a reminder that we require you to pay back the agreed amount of {0} in three months' time."
            .localize()
            .format(runtimeGlobals.UI.getLongNumberString(paybackAmount)),
          {
            weeksUntilFired: 36,
            previewImage: "./images/notificationIcons/icon_notification_bancruptcy.png",
          }
        );
        reminderNotification.weeksUntilFired = 36;
        company.notifications.push(reminderNotification);
        const paybackNotification = new Notification(
          "Bank".localize("heading"),
          "The amount of {0} has been deducted from your account."
            .localize()
            .format(runtimeGlobals.UI.getLongNumberString(paybackAmount)),
          { previewImage: "./images/notificationIcons/icon_notification_new_money_penalty.png" }
        );
        paybackNotification.adjustCash(-paybackAmount, "Bailout payback".localize("heading"));
        paybackNotification.setFlag("bailoutAmount", 0);
        paybackNotification.setFlag("bailoutOffered", false);
        paybackNotification.weeksUntilFired = 48;
        paybackNotification.type = NotificationType.AutoPopup;
        company.notifications.push(paybackNotification);
      }
      company.flags.bailoutOffered = true;
      0 !== choice && GameManager.checkGameOver();
    },
  };
  decisions.miniBailout = {
    id: "miniBailout",
    // Chỉ 1 lần cho mỗi game vừa phát hành
    canUse: function (company) {
      return 0 < company.gameLog.length && !company.gameLog.last().flags.miniBailoutUsed;
    },
    getNotification: function (company) {
      company.gameLog.last().flags.miniBailoutUsed = true;
      const amount = Math.abs(company.cash) + 2 * General.getMonthlyCosts(company);
      company.flags.miniBailoutAmount = amount;
      // Tái sử dụng biến (quirk gốc): company -> nội dung thông điệp
      company =
        "We see that you are in financial difficulties. Since you've just released your latest game {0}, we are willing to offer you a mini-credit to get you over this months' payments.\n\nWe will give you {1} to cover your costs and expect to be paid back the full amount, plus a small adminstration fee of {2} in two months time."
          .localize()
          .format(
            company.gameLog.last().title,
            runtimeGlobals.UI.getLongNumberString(amount),
            runtimeGlobals.UI.getShortNumberString(25e3)
          );
      return new Notification({
        header: "Bank".localize("heading"),
        text: company,
        sourceId: "miniBailout",
        options: [
          "Agree (receive {0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(amount)),
          "No (go bankrupt)".localize("decision action button"),
        ],
        image: "./images/notificationIcons/icon_notification_bancruptcy.png",
        type: NotificationType.AutoPopup,
      });
    },
    // Nhận: tự động trừ vốn + phí 25k sau 8 tuần
    complete: function (choice) {
      if (0 === choice) {
        // Tái sử dụng biến (quirk gốc): choice -> company
        choice = GameManager.company;
        const amount = choice.flags.miniBailoutAmount;
        choice.adjustCash(amount, "Bailout".localize("heading"));
        const paybackNotification = new Notification(
          "Bank".localize("heading"),
          "The amount of {0} has been deducted from your account."
            .localize()
            .format(runtimeGlobals.UI.getLongNumberString(-amount - 25e3)),
          { previewImage: "./images/notificationIcons/icon_notification_new_money_penalty.png" }
        );
        paybackNotification.weeksUntilFired = 8;
        paybackNotification.adjustCash(-amount - 25e3, "Bailout payback".localize("heading"));
        paybackNotification.type = NotificationType.AutoPopup;
        choice.notifications.push(paybackNotification);
      } else GameManager.checkGameOver();
    },
  };
  decisions.inDevBailout = {
    id: "inDevBailout",
    canUse: function (company) {
      return !company.currentGame.flags.miniBailoutAmount;
    },
    getNotification: function (company) {
      // Vay đủ sống đến khi game đang dev phát hành (+6 tuần đệm), phí 5%
      const amount =
        Math.abs(company.cash) +
        General.getMonthlyCosts(company) *
          (General.getApproxWeeksToCompletion(company.currentGame) + 6);
      company.currentGame.flags.miniBailoutAmount = amount;
      // Tái sử dụng biến (quirk gốc): company -> nội dung thông điệp.
      // Quirk gốc: {0} (tên game) không xuất hiện trong chuỗi nên đối số đầu bị bỏ qua.
      company =
        "We see that you are, again, in serious financial difficulties. We are willing to offer you a mini-credit to tie you over until your current game is on the market.\n\nWe will give you {1} to cover your costs and expect to be paid back the full amount, plus a fee of {2}, one month after the game is released."
          .localize()
          .format(
            company.currentGame.title,
            runtimeGlobals.UI.getLongNumberString(amount),
            runtimeGlobals.UI.getShortNumberString(0.05 * amount)
          );
      return new Notification({
        header: "Bank".localize("heading"),
        text: company,
        sourceId: "inDevBailout",
        options: [
          "Agree (receive {0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(amount)),
          "No (go bankrupt)".localize("decision action button"),
        ],
        image: "./images/notificationIcons/icon_notification_bancruptcy.png",
        type: NotificationType.AutoPopup,
      });
    },
    complete: function (choice) {
      // Tái sử dụng biến (quirk gốc): choice -> company
      0 === choice
        ? ((choice = GameManager.company),
          choice.adjustCash(choice.currentGame.flags.miniBailoutAmount, "Bailout".localize("heading")))
        : GameManager.checkGameOver();
    },
    // Gọi khi game phát hành: hẹn trừ tiền vay + 5% phí sau (releaseDelay + 5) tuần.
    // Quirk gốc: thông điệp hiển thị "-amount - 25E3" nhưng thực trừ "amount + 5%".
    triggerPayBack: function (game, releaseDelayWeeks) {
      const company = GameManager.company,
        amount = game.flags.miniBailoutAmount,
        paybackNotification = new Notification(
          "Bank".localize("heading"),
          "The amount of {0} has been deducted from your account."
            .localize()
            .format(runtimeGlobals.UI.getLongNumberString(-amount - 25e3)),
          { previewImage: "./images/notificationIcons/icon_notification_new_money_penalty.png" }
        );
      paybackNotification.adjustCash(-amount - 0.05 * amount, "Bailout payback".localize("heading"));
      paybackNotification.weeksUntilFired = releaseDelayWeeks + 5;
      paybackNotification.type = NotificationType.AutoPopup;
      company.notifications.push(paybackNotification);
    },
  };
  decisions.gameOver = {
    id: "gameOver",
    trigger: function (company) {
      return false;
    },
    getNotification: function (company) {
      return new Notification({
        sourceId: "gameOver",
        header: "Game Over".localize("heading"),
        text: "This is the end of your journey.\n\nYou can either load a saved game, restart this level or start a new game.".localize(),
        options: [
          "Restart level".localize("decision action button"),
          "Start over".localize("decision action button"),
        ],
        image: "./images/notificationIcons/icon_notification_bancruptcy.png",
        type: NotificationType.AutoPopup,
      });
    },
    // Restart level: nạp save mốc "L<level>" được lưu lúc chuyển văn phòng
    complete: function (choice) {
      const company = GameManager.company;
      0 === choice
        ? GameManager.reload(company.slot + "L" + company.currentLevel)
        : GameManager.startNewGame();
    },
  };
  decisions.moveToLevel3 = {
    id: "moveToLevel3",
    trigger: function (company) {
      return (
        GameManager.isIdle() &&
        2 === company.currentLevel &&
        1 < company.staff.length &&
        5e5 <= company.cash &&
        company.currentWeek >= General.getWeekFromDateString("11/6/2", true) &&
        (!company.flags.lastMoveUpLevelQ ||
          company.flags.lastMoveUpLevelQ <= GameManager.gameTime - 2e4 * GameManager.SECONDS_PER_WEEK)
      );
    },
    getNotification: function (company) {
      company.flags.lastMoveUpLevelQ = GameManager.gameTime;
      // Tái sử dụng biến (quirk gốc): company -> nhân viên đề xuất
      company = company.staff.skip(1).pickRandom();
      const text =
        "Boss, our office could really do with some renovation work and our computer systems are also out of date. Investing a little bit in a more modern office and upgraded computers would be a great.\nDo you want to renovate the office?".localize();
      return new Notification({
        sourceId: "moveToLevel3",
        header: company.name,
        text: text,
        options: [
          "Invest (pay {0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(15e4)),
          "Not yet".localize("decision action button"),
        ],
      });
    },
    // Nâng cấp: -150k, level 3, mở E3 training challenges (trainingV2), lưu save mốc "L3"
    complete: function (choice) {
      const company = GameManager.company;
      if (0 === choice) {
        company.currentLevel = 3;
        WorkstationService.applyPlayerBaselineForLevel(company, 3);
        company.adjustCash(-15e4, "New equipment".localize());
        runtimeGlobals.VisualsManager.nextLevel();
        const g3Notification = new Notification(
          "E3 Training".localize(),
          "Dear {0}!\nSince E3 has become the biggest meetup of game developers every year we have decided to use our name for the greater good. Starting today we offer different game development challenges throughout the year where game devs from around the world can compete with each other.{n}This will be a great way for game developers to learn something new. You are welcome to join in at any time. There are no prizes but it should be a great way to increase everyone's skills.\nThe E3 committee."
            .localize("{0} company name")
            .format(company.name),
          {
            previewImage: "./images/notificationIcons/icon_notification_convention.png",
            weeksUntilFired: 2,
          }
        );
        g3Notification.setFlag("trainingV2Enabled", true);
        company.notifications.push(g3Notification);
        GameManager.save(GameManager.company.slot + "L3");
      }
    },
  };
  decisions.moveToLevel4 = {
    id: "moveToLevel4",
    trigger: function (company) {
      return (
        GameManager.isIdle() &&
        3 === company.currentLevel &&
        3 < company.staff.length &&
        16e6 <= company.cash &&
        company.currentWeek >= General.getWeekFromDateString("13/9/2", true) &&
        (!company.flags.lastMoveUpLevelQ ||
          company.flags.lastMoveUpLevelQ <= GameManager.gameTime - 2e4 * GameManager.SECONDS_PER_WEEK)
      );
    },
    getNotification: function (company) {
      company.flags.lastMoveUpLevelQ = GameManager.gameTime;
      const staffMember = company.staff[1];
      // Tái sử dụng biến (quirk gốc): company -> nội dung thông điệp (đọc company.name trước khi ghi đè)
      company =
        "Boss, {0} has grown well under your management. I think it is time to move the company out of this technology park and into a building worthy of our success.{n}I've seen the perfect building for our new headquarters.\nIt's not cheap but will allow us to grow even further. The new office also has space for additional expansions.\nDo you want to move?"
          .localize("{0} company name")
          .format(company.name);
      return new Notification({
        sourceId: "moveToLevel4",
        header: staffMember.name,
        text: company,
        options: [
          "Move (pay {0})"
            .localize("decision action button; move as in move to new office")
            .format(runtimeGlobals.UI.getShortNumberString(8e6)),
          "Not yet".localize("decision action button"),
        ],
      });
    },
    // Chuyển: -8M, level 4, tối đa 7 nhân viên, lưu save mốc "L4"
    complete: function (choice) {
      const company = GameManager.company;
      0 === choice &&
        ((company.currentLevel = 4),
        (company.maxStaff = 7),
        WorkstationService.applyPlayerBaselineForLevel(company, 4),
        company.adjustCash(-8e6, "New office".localize()),
        runtimeGlobals.VisualsManager.nextLevel(),
        Media.createLevel4Notifications(),
        GameManager.save(GameManager.company.slot + "L4"));
    },
  };
  decisions.unlockHwLab = {
    id: "unlockHwLab",
    // Cần level 4, đã research Custom Hardware, có technology specialist
    trigger: function (company) {
      return (
        4 === company.currentLevel &&
        company.flags.customHardwareResearched &&
        !company.flags.hwLabUnlocked &&
        company.staff.some((member) => {
          return member.flags.technologySpecialist;
        }) &&
        (!company.flags.lastHwQuestion ||
          company.flags.lastHwQuestion <= GameManager.gameTime - 2e4 * GameManager.SECONDS_PER_WEEK)
      );
    },
    getNotification: function (company) {
      company.flags.lastHwQuestion = GameManager.gameTime;
      const text = "We can open our own hardware lab now.".localize(),
        specialist = company.staff.first(function (member) {
          return member.flags.technologySpecialist;
        });
      company.flags.selectedStaffName = specialist.name;
      return new Notification({
        header: specialist.name,
        text: text,
        sourceId: "unlockHwLab",
        options: [
          "Let's do it! (pay {0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(5e6)),
          "Not yet".localize("decision action button"),
        ],
      });
    },
    // Mở: -5M, dựng lại stage có khu hardware lab
    complete: function (choice) {
      const company = GameManager.company;
      0 === choice &&
        (company.adjustCash(-5e6, "Hardware lab".localize()),
        (company.flags.hwLabUnlocked = true),
        (GameManager.company.flags.hwBudget = 0),
        (GameManager.company.flags.fractionalHwLabCosts = 0),
        company.notifications.push(
          new Notification("Hardware lab".localize(), "Our hardware lab is ready.".localize(), {
            type: NotificationType.AutoPopup,
          })
        ),
        runtimeGlobals.Tutorial.hwLabReady(),
        GameManager.pause(true),
        runtimeGlobals.UI.fadeInTransitionOverlay(function () {
          runtimeGlobals.VisualsManager.loadStage(true);
          runtimeGlobals.VisualsManager.refreshLabCrew();
          runtimeGlobals.VisualsManager.updateProjectStatusCards();
          runtimeGlobals.UI.fadeOutTransitionOverlay(function () {
            GameManager.resume(true);
          });
        }));
    },
  };
  decisions.unlockrnDLab = {
    id: "unlockRnDLab",
    // Cần level 4 và có design specialist
    trigger: function (company) {
      return (
        4 === company.currentLevel &&
        !company.flags.rndLabUnlocked &&
        company.staff.some((member) => {
          return member.flags.designSpecialist;
        }) &&
        (!company.flags.lastRnDQuestion ||
          company.flags.lastRnDQuestion <= GameManager.gameTime - 2e4 * GameManager.SECONDS_PER_WEEK)
      );
    },
    getNotification: function (company) {
      company.flags.lastRnDQuestion = GameManager.gameTime;
      const text = "We can open our own research and development lab now.".localize(),
        specialist = company.staff.first(function (member) {
          return member.flags.designSpecialist;
        });
      company.flags.selectedStaffName = specialist.name;
      return new Notification({
        header: specialist.name,
        text: text,
        sourceId: "unlockRnDLab",
        options: [
          "Let's do it! (pay {0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(25e5)),
          "Not yet".localize("decision action button"),
        ],
      });
    },
    // Mở: -2.5M, dựng lại stage có khu R&D lab
    complete: function (choice) {
      const company = GameManager.company;
      0 === choice &&
        (company.adjustCash(-25e5, "R&D lab".localize()),
        (company.flags.rndLabUnlocked = true),
        (GameManager.company.flags.rndBudget = 0),
        (GameManager.company.flags.fractionalRndLabCosts = 0),
        company.notifications.push(
          new Notification("R&D lab".localize(), "Our R&D  lab is ready.".localize(), {
            type: NotificationType.AutoPopup,
          })
        ),
        runtimeGlobals.Tutorial.rndLabReady(),
        GameManager.pause(true),
        runtimeGlobals.UI.fadeInTransitionOverlay(function () {
          runtimeGlobals.VisualsManager.loadStage(true);
          runtimeGlobals.VisualsManager.refreshLabCrew();
          runtimeGlobals.VisualsManager.updateProjectStatusCards();
          runtimeGlobals.UI.fadeOutTransitionOverlay(function () {
            GameManager.resume(true);
          });
        }));
    },
  };
})();
