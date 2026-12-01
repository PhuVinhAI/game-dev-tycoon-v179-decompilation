/**
 * domain/content/decisions/piracy-legal.js — Sự kiện đạo đức/pháp lý/cộng đồng:
 *   - womenInTech: tài trợ tổ chức đưa phụ nữ vào ngành công nghệ (good/evil).
 *   - piracy1: xử lý người chơi crack game (kiện lấy tiền mất fan / cảnh cáo được fan).
 *   - infringment + callback: fan làm game phái sinh (dẹp → mất fan, để yên → thêm fan).
 *   - codingContest + helper: thi lập trình nội bộ (training cả team).
 * Đăng ký vào DecisionNotifications (xem decisions/core.js).
 */

import { DecisionNotifications } from "./core.js";
import { Notification, NotificationType } from "../../models/notification.js";
import { GameManager } from "../../../core/game-manager.js";
import { CharacterState } from "../../models/character.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  const decisions = DecisionNotifications;
  decisions.womenInTech = {
    id: "womenInTech",
    isRandomEvent: true,
    trigger: function (company) {
      return (
        !company.flags.womenInTech &&
        0 < company.cash &&
        company.isLaterOrEqualThan(9) &&
        1 < company.staff.length
      );
    },
    getNotification: function (company) {
      let staffMember, amount;

      ((staffMember = company.staff.skip(1).pickRandom()),
        // Quirk gốc: `amount` khai báo var 2 lần trong cùng câu lệnh (4-11 -> x10k)
        (amount = 4 + 7 * company.getRandom()),
        (amount = 1e4 * Math.floor(amount)));
      company.flags.womenInTechAmount = amount;
      company.flags.womenInTech = true;
      // Tái sử dụng biến (quirk gốc): company -> nội dung thông điệp
      company =
        "Hi Boss! A friend of mine is greatly involved in an organization which aims to get more women into technology. They are looking for a sponsor and I thought that this would be a perfect opportunity for us.\nWould you like to help out?".localize();
      return new Notification({
        sourceId: "womenInTech",
        header: staffMember.name,
        text: company,
        options: [
          "Sponsor (pay {0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(amount)),
          "Decline".localize("decision action button"),
        ],
      });
    },
    // Tài trợ: cả team +0.3 hiệu suất & boost, +good, tin tốt; từ chối: team (trừ sếp) -0.3
    complete: function (choice) {
      let newsText;

      const company = GameManager.company;
      if (0 === choice) {
        company.adjustCash(-company.flags.womenInTechAmount, "Sponsorship".localize("heading"));
        company.staff.forEach((member) => {
          member.adjustBoostRechargeProgress(0.3);
          member.adjustEfficiency(0.3);
        });
        // Quirk gốc: `newsText` khai báo var 2 lần (chuỗi -> notification)
        ((newsText =
          "We have got word that {0} has recently sponsored a highly praised move to get more women into technology roles.\n{1}, the CEO at {0} said, 'We would love to see more women in the game industry.'"
            .localize("{0} company name, {1} staff name")
            .format(company.name, company.staff[0].name)),
          (newsText = new Notification({
            header: "News".localize("heading"),
            text: newsText,
            weeksUntilFired: 2 + 6 * company.getRandom(),
            type: NotificationType.Others,
            previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
          })));
        company.flags.sponsoredWomenInTech = true;
        company.notifications.push(newsText);
        company.flags.good++;
      } else
        company.staff.skip(1).forEach((member) => {
          member.adjustEfficiency(-0.3);
        });
    },
  };
  decisions.piracy1 = {
    id: "piracy1",
    isRandomEvent: true,
    trigger: function (company) {
      return 1 < company.staff.length && company.isLaterOrEqualThan(5) && !company.flags.piracy1;
    },
    getNotification: function (company) {
      const staffMember = company.staff.skip(1).pickRandom(),
        lastGame = company.gameLog.last();
      company.flags.piracy1 = lastGame.title;
      company.flags.selectedStaffName = staffMember.name;
      return new Notification({
        sourceId: "piracy1",
        header: staffMember.name,
        text: "Boss, it seems that quite a few players use illegal copies of {0}.\nI've managed to identify some of them.\nWe could either sue them to defend our copyright or send them warnings to ask them to stop.\nWhat do you want to do?"
          .localize("{0} game title")
          .format(lastGame.title),
        options: [
          "Sue them".localize("decision action button"),
          "Warn them".localize("decision action button"),
        ],
      });
    },
    // Kiện: -1000..-2300 fan, +20k..90k tiền, +evil; cảnh cáo: +100..400 fan, +good
    complete: function (choice) {
      let gameTitle, newsTail, fansDelta, legalClaims;

      const company = GameManager.company;
      company.activeNotifications.insertAt(
        0,
        new Notification({ header: company.flags.selectedStaffName, text: "Right away!".localize() })
      );
      // gameTitle tái sử dụng làm notification ở cả 2 nhánh (quirk gốc)
      ((gameTitle = company.flags.piracy1),
        (newsTail =
          "{n}" +
          "Piracy is an increasingly big problem in the industry. Some companies invest a lot of money and effort to fight piracy while others argue that it's better to take a more relaxed approach and invest in better games instead.".localize()),
        (fansDelta =
          0 === choice
            ? Math.floor(-(1e3 + 1300 * company.getRandom()))
            : Math.floor(100 + 300 * company.getRandom())));
      if (0 === choice) {
        company.flags.evil++;
        ((legalClaims = 1e4 * Math.floor(2 + 7 * company.getRandom())),
          (newsTail =
            newsTail +
            ("{n}" +
              "We have lost {0} fans but won {1} in legal claims."
                .localize("{0} nr of fans, {1} cash amount")
                .format(
                  runtimeGlobals.UI.getLongNumberString(fansDelta),
                  runtimeGlobals.UI.getShortNumberString(legalClaims)
                ))),
          (gameTitle = new Notification({
            header: "News".localize("heading"),
            text:
              "In what some have called a drastic move, {0} has recently taken legal action against illegal players of their game {1}."
                .localize("{0} company name, {1} game name")
                .format(company.name, gameTitle) + newsTail,
            weeksUntilFired: 2 + 3 * company.getRandom(),
            type: NotificationType.Others,
            previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
          })));
        gameTitle.adjustCash(legalClaims, "legal claims".localize("expense label"));
      } else
        (company.flags.good++,
          (newsTail +=
            "{n}" +
            "We have gained {0} fans!"
              .localize()
              .format(runtimeGlobals.UI.getLongNumberString(fansDelta))),
          (gameTitle = new Notification({
            header: "News".localize("heading"),
            text:
              "{0} has recently sent warnings to several players using illegal copies of their game {1}."
                .localize("{0} company name, {1} game title")
                .format(company.name, gameTitle) + newsTail,
            weeksUntilFired: 2 + 3 * company.getRandom(),
            type: NotificationType.Others,
            previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
          })));
      gameTitle.adjustFans(fansDelta);
      company.notifications.push(gameTitle);
    },
  };
  decisions.infringment = {
    id: "infringment",
    isRandomEvent: true,
    trigger: function (company) {
      return (
        undefined === company.flags.infringment &&
        company.gameLog.some((game) => {
          return 6 < game.score;
        }) &&
        1 < company.staff.length
      );
    },
    getNotification: function (company) {
      company.flags.infringment = true;
      const staffMember = company.staff.skip(1).pickRandom(),
        fanGame = company.gameLog
          .filter((game) => {
            return 6 < game.score;
          })
          .pickRandom();
      company.flags.selectedStaffName = staffMember.name;
      company.flags.infringmentGameName = fanGame.title;
      return new Notification({
        sourceId: "infringment",
        header: staffMember.name,
        text: "Boss, I've discovered that some really dedicated fans of {0} have created a fan game using a lot of the material from our game.\nThey don't make any money with it and just seem to do it for fellow fans. Our legal advisors strongly suggest that we shouldn't allow this to go on. What do you want to do?"
          .localize("{0} game title")
          .format(fanGame.title),
        options: [
          "Stop them".localize("decision action button"),
          "Let them be".localize("decision action button"),
        ],
      });
    },
    // Dẹp: +evil, thư giận dữ (sau đó mất ~5-10% fan); để yên: +good, thư cảm ơn (thêm fan)
    complete: function (choice) {
      const company = GameManager.company;
      0 === choice
        ? ((company.flags.infringment = true),
          company.activeNotifications.insertAt(
            0,
            new Notification({
              header: company.flags.selectedStaffName,
              text: "Right away!".localize(),
            })
          ),
          company.flags.evil++,
          company.notifications.push(
            new Notification({
              sourceId: "infringmentCallback",
              header: "Project disbanded".localize("heading"),
              text: "Hi, I'm Denise Ried the main developer of the {0} fan game. I just want to tell you that upon your recent 'request' from your legal department my project has shut down.{n}I poured a lot of effort into this and have always loved your company but I guarantee you that I shall not 'bother' nor support you ever again."
                .localize("{0} game name")
                .format(company.flags.infringmentGameName),
              weeksUntilFired: 2 + 3 * company.getRandom(),
            })
          ))
        : ((company.flags.infringment = false),
          company.flags.good++,
          company.notifications.push(
            new Notification({
              sourceId: "infringmentCallback",
              header: "Thank you".localize("heading"),
              text: "Hi, I'm Denise Ried the main developer of the {0} fan game. I've recently been informed that your legal department has advised you to stop us and I just wanted to say that I'm very grateful that you didn't.{n}{1} is the best company in the world and I'm glad I can be part of the fan community."
                .localize("{0} game name, {1} company name")
                .format(company.flags.infringmentGameName, company.name),
              weeksUntilFired: 2 + 3 * company.getRandom(),
            })
          ));
    },
  };
  // Khi thư của Denise được đăng: cộng/trừ 5-10% fan tuỳ quyết định trước đó
  decisions.infringmentCallback = {
    id: "infringmentCallback",
    complete: function () {
      let company, stoppedFans, fansDelta;

      ((company = GameManager.company),
        (stoppedFans = company.flags.infringment),
        // Quirk gốc: `fansDelta` khai báo var 2 lần (tổng fan -> lượng thay đổi)
        (fansDelta = company.fans),
        (fansDelta = Math.floor(0.05 * fansDelta + 0.05 * fansDelta * company.getRandom())));
      stoppedFans && (fansDelta *= -1);
      company.adjustFans(fansDelta);
      0 < fansDelta
        ? company.activeNotifications.insertAt(
            0,
            new Notification(
              "Fans".localize("heading"),
              "We have gained {0} fans!"
                .localize()
                .format(runtimeGlobals.UI.getLongNumberString(fansDelta)),
              ":-)"
            )
          )
        : 0 > fansDelta &&
          company.activeNotifications.insertAt(
            0,
            new Notification(
              "Fans".localize("heading"),
              "We have lost {0} fans!"
                .localize()
                .format(runtimeGlobals.UI.getLongNumberString(fansDelta)),
              ":-("
            )
          );
    },
  };
  decisions.codingContest = {
    id: "codingContest",
    isRandomEvent: true,
    // Cần >= 5 nhân viên rảnh hoàn toàn (không research/training/nghỉ), không có game đang dev
    trigger: function (company) {
      return 2 > company.currentLevel ||
        company.flags.codingContest ||
        4 >= company.staff.length ||
        15e4 >= company.cash ||
        null != company.currentGame ||
        company.staff.some((member) => {
          return (
            member.state === CharacterState.Researching ||
            member.state === CharacterState.Training ||
            member.state === CharacterState.Vacation
          );
        })
        ? false
        : true;
    },
    getNotification: function (company) {
      const staffMember = company.staff.skip(1).pickRandom();
      company.flags.selectedStaffName = staffMember.name;
      return new Notification({
        sourceId: "codingContest",
        header: staffMember.name,
        text: "Boss, we would like to stage an internal coding contest! I think we could all learn a lot by doing this. As an incentive we would need a prize for the winner ({0}). We agreed that the prize will go to charity. Should we do it?"
          .localize()
          .format(runtimeGlobals.UI.getShortNumberString(9e4)),
        options: ["Yes".localize(), "No".localize()],
      });
    },
    // Đồng ý: cả team vào training "codingContest"; từ chối: người đề xuất -0.4 hiệu suất
    complete: function (choice) {
      const company = GameManager.company;
      if (0 === choice)
        ((company.flags.codingContest = true),
          company.activeNotifications.insertAt(
            0,
            new Notification({
              header: company.flags.selectedStaffName,
              text: "Great! We will start right away!".localize(),
            })
          ),
          company.staff.forEach((member) => {
            GameManager.uiSettings.selectedChar = member.id;
            GameManager.codingContest(runtimeGlobals.Training.codingContest, "training", member);
          }));
      else {
        // Tái sử dụng biến (quirk gốc): choice -> chỉ số vòng lặp
        for (choice = 0; choice < company.staff.length; choice++)
          company.staff[choice].name === company.flags.selectedStaffName &&
            company.staff[choice].adjustEfficiency(-0.4);
        company.activeNotifications.insertAt(
          0,
          new Notification({
            header: company.flags.selectedStaffName,
            text: "Okay, maybe another time...".localize(),
            buttonText: "OK".localize(),
          })
        );
      }
    },
  };
  // Gọi mỗi khi 1 người xong training contest; khi NGƯỜI CUỐI xong thì công bố người thắng
  // (người có flags.codingContestDone nhỏ nhất = xong sớm nhất)
  decisions.codingContestParticipationFinished = function () {
    let i;

    for (i = 0; i < GameManager.company.staff.length; i++)
      if (
        GameManager.company.staff[i].currentResearch &&
        "codingContest" === GameManager.company.staff[i].currentResearch.id
      )
        return false;
    // Tái sử dụng biến (quirk gốc): i -> người thắng cuộc
    i = GameManager.company.staff
      .slice()
      .sort((memberA, memberB) => {
        return memberA.flags.codingContestDone - memberB.flags.codingContestDone;
      })
      .first();
    GameManager.company.notifications.push(
      new Notification({
        header: "Coding Contest".localize("heading"),
        text: "Thanks for agreeing to the coding contest. It was a big success! {0} won the contest and is lucky to distribute the prize of {1} to charity. We have also learned a lot in the process."
          .localize()
          .format(i.name, runtimeGlobals.UI.getShortNumberString(9e4)),
        weeksUntilFired: 0.6,
      })
    );
  };
})();
