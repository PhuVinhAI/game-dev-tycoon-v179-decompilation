/**
 * domain/content/decisions/interviews-finance.js — Phỏng vấn báo chí & tài chính/cổ phần:
 *   - gameInterviewQuestions/Q1/Q2: câu hỏi phỏng vấn về game đang phát triển (nổ từ gameinterview).
 *   - OldEngine: fan xin source engine cũ (cho không / bán / từ chối).
 *   - patentTroll: bị troll bằng sáng chế đòi tiền (trả / ra toà / kêu gọi fan).
 *   - buySharesOffer / buyBackShares: bán & mua lại cổ phần (chỉ pirate mode).
 * Đăng ký vào DecisionNotifications (xem decisions/core.js).
 *
 * SỬA LỖI TÁCH FILE: cặp hàm tên công ty được gameInterviewQ2 gọi trực tiếp.
 * Khi tách mỗi file một IIFE, scope vỡ → ReferenceError lúc trả lời phỏng vấn Q2.
 * Cả hai hàm được chép lại tại đây y nguyên logic gốc (random-events.js giữ bản sao
 * scrambleName riêng cho scam1).
 */

import { DecisionNotifications } from "./core.js";
import { GameManager } from "../../../core/game-manager.js";
import { Notification, NotificationType } from "../../models/notification.js";
import { Missions } from "../../simulation/missions.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  let maybeScrambledCompanyName, scrambleName;

  const decisions = DecisionNotifications;
  // 70% trả về đúng tên công ty, 30% trả về tên bị đảo ký tự (báo viết sai tên — logic gốc)
  ((maybeScrambledCompanyName = function () {
    const company = GameManager.company;
    return 0.3 < company.getRandom() ? company.name : scrambleName(company.name);
  }),
    // Đảo ký tự thứ 2<->3 và 5<->6 của tên (logic gốc, không đổi)
    (scrambleName = function (name) {
      let swapped;
      if (3 < name.length) {
        swapped = name[3];
        name = name.replaceAt(3, name[2]);
        name = name.replaceAt(2, swapped);
      }
      7 < name.length &&
        ((swapped = name[6]), (name = name.replaceAt(6, name[5])), (name = name.replaceAt(5, swapped)));
      return name;
    }));
  // Chọn ngẫu nhiên 1 trong 2 câu hỏi phỏng vấn
  decisions.gameInterviewQuestions = {
    id: "gameInterviewQuestions",
    getNotification: function (company, game) {
      return [decisions.gameInterviewQ1, decisions.gameInterviewQ2]
        .pickRandom()
        .getNotification(company, game);
    },
  };
  decisions.gameInterviewQ1 = {
    id: "gameInterviewQ1",
    getNotification: function (company, game) {
      const source = company.flags.interviewSource;
      return new Notification({
        sourceId: "gameInterviewQ1",
        header: source.name,
        text: "{0}:\nWhat is your expectation regarding the success of {1}? Do you think that the game will be well received?"
          .localize()
          .format(source.author, game.title),
        options: ["Hype game!".localize(), "Be modest.".localize()],
        type: NotificationType.AutoPopup,
      });
    },
    // Hype mạnh: +60-100 hype (lưu nguồn phỏng vấn để reviews trừ điểm nếu game dở); khiêm tốn: +20-40
    complete: function (choice) {
      const company = GameManager.company,
        game = company.currentGame;
      0 === choice
        ? ((game.flags.interviewHyped = {
            decision: true,
            source: $.extend({}, company.flags.interviewSource),
          }),
          (game.hypePoints += Math.round(60 + 40 * company.getRandom())))
        : (game.hypePoints += Math.round(20 + 20 * company.getRandom()));
      company.notifications.push(
        new Notification(company.flags.interviewSource.name, "Thank you for your time.".localize(), {
          type: NotificationType.AutoPopup,
        })
      );
    },
  };
  decisions.gameInterviewQ2 = {
    id: "gameInterviewQ2",
    // Đố người chơi: lĩnh vực nào quan trọng hơn cho thể loại game này (dựa trên genre weighting)
    getNotification: function (company, game) {
      let source = company.flags.interviewSource,
        strongMission = Missions.DevMissions.filter((mission) => {
          return 0.9 <= Missions.getGenreWeighting(mission, game);
        }).pickRandom(),
        weakMission = Missions.DevMissions.filter((mission) => {
          return 0.9 > Missions.getGenreWeighting(mission, game);
        }).pickRandom(),
        strongFirst = 0.5 < company.getRandom(),
        option1,
        option2;
      strongFirst
        ? ((option1 = strongMission.name), (option2 = weakMission.name))
        : ((option1 = weakMission.name), (option2 = strongMission.name));
      const questionText =
        "{0}:\nMany of our readers are curious about what decisions go into making a video game and how companies prioritize development areas.\nYour new game is a {1}/{2} game, can you tell us whether such a game would usually receive more focus on {3} or on {4}?"
          .localize()
          .format(source.author, game.topic.name, game.getGenreDisplayName(), option1, option2);
      // correctOption: vị trí của mission có weighting cao (đáp án "đúng")
      game.flags.gameInterviewQ2 = {
        option1: option1,
        option2: option2,
        correctOption: strongFirst ? 0 : 1,
        gameName: game.title,
        gameDescr: game.topic.name + "/" + game.getGenreDisplayName(),
      };
      return new Notification({
        sourceId: "gameInterviewQ2",
        header: source.name,
        text: questionText,
        options: [
          "More on {0}".localize().format(option1),
          "More on {0}".localize().format(option2),
          "I don't know".localize(),
        ],
        type: NotificationType.AutoPopup,
      });
    },
    complete: function (choice) {
      let company, game, source, qData, isCorrect, newsText, newsNotification;

      ((company = GameManager.company),
        (game = company.currentGame),
        (source = company.flags.interviewSource),
        (qData = game.flags.gameInterviewQ2),
        (newsText =
          "In a recent interview with {0} we discussed their upcoming {1} game and asked company founder {2} how different development areas are prioritized.\nIn the interview {2} said that {3} is of particular importance for such a game "
            .localize("continues with fragment")
            .format(
              maybeScrambledCompanyName(),
              qData.gameDescr,
              company.staff[0].name,
              2 == choice
                ? "they are still experimenting what area".localize("sentence fragment")
                : 0 === choice
                  ? qData.option1
                  : qData.option2
            )),
        (newsText = (isCorrect = choice === game.flags.gameInterviewQ2.correctOption)
          ? newsText +
            "and it seems that other industry professionals agree with this. Every game development project has limited resources so it's very important to use the time most effectively.".localize(
              "sentence fragment"
            )
          : newsText +
            "but it seems that other industry professionals disagree with that point of view saying that {0} is usually more important for this type of game."
              .localize("sentence fragment")
              .format(0 === qData.correctOption ? qData.option1 : qData.option2)),
        (newsNotification = new Notification({
          header: source.name,
          text: newsText,
          weeksUntilFired: 0.6 + 0.2 * company.getRandom(),
          previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
        })));
      // Quirk gốc (lỗi ưu tiên toán tử): (5 + 20*rnd*isCorrect) ? 2 : 0 — biểu thức luôn truthy
      // nên hype luôn +2 khi có trả lời (không phải +5..25 như công thức gợi ý) — giữ nguyên
      2 != choice &&
        (isCorrect && newsNotification.adjustFans(Math.floor(200 + 1e3 * company.getRandom())),
        newsNotification.adjustHype(Math.round(5 + 20 * company.getRandom() * isCorrect ? 2 : 0)));
      company.notifications.push(
        new Notification(source.name, "Thank you for your time.".localize(), {
          type: NotificationType.AutoPopup,
        })
      );
      company.notifications.push(newsNotification);
    },
  };
  decisions.OldEngine = {
    id: "oldEngine",
    isRandomEvent: true,
    // Cần engine chưa bán, phát hành > 240 tuần trước; từ năm 10 tháng 3-4
    trigger: function (company) {
      return (
        company.engines &&
        company.engines.some((engine) => {
          return !engine.isSold && engine.releaseWeek + 240 < GameManager.company.currentWeek;
        }) &&
        company.isLaterOrEqualThan(10, 3, 4)
      );
    },
    getNotification: function (company) {
      const engine = company.engines
        .filter((candidate) => {
          return !candidate.isSold && candidate.releaseWeek + 240 < GameManager.company.currentWeek;
        })
        .pickRandom();
      company.flags.engineEventId = engine.id;
      // Tái sử dụng biến (quirk gốc): company -> nội dung thông điệp
      company =
        "Boss, a small number of dedicated fans have asked that we release the source code to one of our older game engines '{0}'. Doing so would surely satisfy these fans but given that we worked hard on the engine, we could also sell licenses for it and make some money. Alternatively, we could simply refuse their request completely.\nWhat would you like to do?"
          .localize()
          .format(engine.name);
      return new Notification({
        sourceId: "oldEngine",
        header: "Old Engine".localize(),
        text: company,
        options: ["Give it away".localize(), "Sell it".localize(), "Refuse".localize()],
      });
    },
    complete: function (choice) {
      const company = GameManager.company,
        engine = company.engines.first(function (candidate) {
          return candidate.id == company.flags.engineEventId;
        });
      if (engine) {
        engine.isSold = 2 != choice; // "Refuse" thì engine vẫn còn để event nổ lại sau
        let fansDelta = (0.02 * company.fans + 0.05 * company.fans * company.getRandom()).clamp(
            1e3,
            2e4
          ),
          cashDelta = -2e3 + -3e3 * company.getRandom(),
          actionWord,
          receptionWord;
        switch (choice) {
          case 0:
            actionWord = "give away".localize();
            receptionWord = "positive".localize();
            0.5 < company.getRandom() && ((fansDelta *= 2), (receptionWord = "outstanding".localize()));
            break;
          case 1:
            actionWord = "sell".localize();
            cashDelta = 2 * fansDelta + 1.5 * fansDelta * company.getRandom();
            fansDelta /= 5;
            receptionWord = "mixed".localize();
            0.5 < company.getRandom() && ((receptionWord = "negative".localize()), (fansDelta *= -1));
            0.5 < company.getRandom() && (cashDelta *= 3);
            break;
          case 2:
            // Quirk/bug gốc (giữ nguyên): `-1 * fansDelta` tính xong vứt kết quả thay vì gán,
            // nên adjustFans(+fansDelta) CỘNG fan dù thông điệp nói "lost {1} fans"
            0.3 > company.getRandom() &&
              (-1 * fansDelta,
              (choice = new Notification({
                header: "Old Engine".localize(),
                text: "Boss, it seems the fans who requested that we open source {0} were particularly upset with our decision and have caused quite a negative stirr. We've lost {1} fans."
                  .localize()
                  .format(engine.name, runtimeGlobals.UI.getShortNumberString(fansDelta)),
                weeksUntilFired: 0.2 + 0.3 * company.getRandom(),
              })),
              choice.adjustFans(Math.round(fansDelta)),
              company.notifications.push(choice));
            return;
        }
        fansDelta = Math.round(fansDelta);
        cashDelta = Math.round(cashDelta);
        const msg =
          "Boss, our recent decision to {0} our engine {1} was met with {2} responses from fans. Overall we {3} fans and {4}."
            .localize()
            .format(
              actionWord,
              engine.name,
              receptionWord,
              (0 < fansDelta ? "gained".localize() : "lost".localize()) +
                " " +
                runtimeGlobals.UI.getShortNumberString(fansDelta),
              (0 > cashDelta
                ? "it cost us {0}".localize()
                : "we made {0}".localize("{0} is amount of money")
              ).format(runtimeGlobals.UI.getShortNumberString(cashDelta))
            );
        // Tái sử dụng biến (quirk gốc): choice -> notification kết quả
        choice = new Notification({
          header: "Old Engine".localize(),
          text: msg,
          weeksUntilFired: 0.3 + 0.9 * company.getRandom(),
        });
        choice.adjustCash(cashDelta);
        choice.adjustFans(fansDelta);
        company.notifications.push(choice);
      }
    },
  };
  decisions.patentTroll = {
    id: "patentTroll",
    isRandomEvent: true,
    // Cần >= 2M cash, năm 10+, engine mới phát hành 1-20 tuần trước, cách lần troll trước >= 192 tuần
    trigger: function (company) {
      return (
        2e6 <= company.cash &&
        company.isLaterOrEqualThan(10) &&
        company.engines &&
        3 <= company.engines.length &&
        company.engines.last().releaseWeek > company.currentWeek - 20 &&
        company.engines.last().releaseWeek < company.currentWeek - 1 &&
        (!company.flags.lastPatentTroll ||
          (!company.flags.lastPatentTroll.disabled &&
            company.flags.lastPatentTroll.week + 192 < company.currentWeek))
      );
    },
    getNotification: function (company) {
      company.flags.lastPatentTroll = { week: company.currentWeek, count: 0 };
      let engine = company.engines.last(),
        cost = company.cash / 8,
        minCost = 1e5 + 2e5 * company.getRandom();
      cost < minCost && (cost = minCost);
      cost = Math.floor(cost);
      company.flags.lastPatentTroll.cost = cost;
      // Cơ hội rally fan thành công: 30-90% tuỳ lượng fan (mốc 150k fan = tối đa)
      const fanChance = 30 + 10 * Math.floor(6 * (company.fans / 15e4).clamp(0, 1));
      company.flags.lastPatentTroll.fanChance = fanChance;
      // Tái sử dụng biến (quirk gốc): company -> nội dung thông điệp
      company =
        "We've just received a letter from a company called 'All Your IP Belongs To US' and they say that our engine {0} is infringing on one of their patents.{n}They 'graciously' offer a license to their patent for {1} and are willing to give us a 50% discount if we just pay them without fighting them in court. We could pay this and hope that they won't bother us again or we could refuse and try to resolve this in front of the courts. Alternatively we might be able to rally our fans and publicly fight them.\nHow would you like to proceed?"
          .localize()
          .format(engine.name, runtimeGlobals.UI.getShortNumberString(cost));
      return new Notification({
        sourceId: "patentTroll",
        header: "Legal Department".localize(),
        text: company,
        options: [
          "Pay for license ({0})"
            .localize()
            .format(runtimeGlobals.UI.getShortNumberString(Math.floor(cost / 2))),
          "Go to court. [~{0}% chance]".localize().format(50),
          "Rally fans! [~{0}% chance]".localize().format(fanChance),
        ],
      });
    },
    complete: function (choice) {
      let cashDelta, fansGained, trollDefeated, courtCosts, wonCase;

      const company = GameManager.company;
      if (0 === choice) company.adjustCash(-Math.floor(company.flags.lastPatentTroll.cost / 2));
      else {
        ((cashDelta = 0),
          (fansGained = 0),
          (trollDefeated = false),
          (courtCosts = Math.round(company.flags.lastPatentTroll.cost / 20)));
        if (1 === choice) {
          // Ra toà: 50/50 thắng (miễn phí) hoặc thua (trả đủ + án phí)
          wonCase = 0.5 < company.getRandom();
          choice = wonCase
            ? "The court dismissed the patent infringement claims made against us stating that the claim was ridiculous. All costs were paid by the suing party.".localize()
            : "Unfortunately, it seems that the patent infringement case was decided against us. We have to pay the full amount of {0} as well as the court costs of {1}. This is ridiculous."
                .localize()
                .format(
                  runtimeGlobals.UI.getShortNumberString(company.flags.lastPatentTroll.cost),
                  runtimeGlobals.UI.getShortNumberString(courtCosts)
                );
          wonCase || (cashDelta -= company.flags.lastPatentTroll.cost + courtCosts);
        } else
          ((wonCase = company.flags.lastPatentTroll.fanChance),
            (choice =
              "We rallied our fans to publicly fight against All Your IP Belongs To US".localize(
                "continues with fragment"
              )),
            company.getRandom() < wonCase / 100
              ? ((fansGained = Math.floor(1e4 + 1e4 * company.getRandom())),
                (choice +=
                  " and fight we did! We not only caused them to retract their claims but we also won {0} fans and the public's admiration. I doubt we will hear from those patent trolls again."
                    .localize("sentence fragment")
                    .format(runtimeGlobals.UI.getLongNumberString(fansGained))),
                (trollDefeated = true))
              : ((choice +=
                  " but it seems that our efforts were fruitless. Seems we still have to pay {0} and the court costs of {1}. Maybe next time we'll have more luck."
                    .localize("sentence fragment")
                    .format(
                      runtimeGlobals.UI.getShortNumberString(company.flags.lastPatentTroll.cost),
                      runtimeGlobals.UI.getShortNumberString(courtCosts)
                    )),
                (cashDelta = -company.flags.lastPatentTroll.cost - courtCosts)));
        // wonCase tái sử dụng làm fanChance ở nhánh rally; choice tái sử dụng làm text (quirk gốc)
        const resultNotification = new Notification({
          header: "Legal Department".localize(),
          text: choice,
          weeksUntilFired: 2 + 2 * company.getRandom(),
        });
        cashDelta && resultNotification.adjustCash(cashDelta, "All Your IP Belongs To US".localize());
        fansGained && resultNotification.adjustFans(fansGained);
        company.notifications.push(resultNotification);
      }
      company.flags.lastPatentTroll.count
        ? company.flags.lastPatentTroll.count++
        : (company.flags.lastPatentTroll.count = 1);
      // Quirk/bug gốc (giữ nguyên): so sánh `3 == lastPatentTroll` (object) luôn false —
      // event chỉ tắt hẳn khi thắng nhờ rally fan (trollDefeated)
      if (3 == company.flags.lastPatentTroll || trollDefeated)
        company.flags.lastPatentTroll.disabled = true;
    },
  };
  decisions.buySharesOffer = {
    id: "buySharesOffer",
    isRandomEvent: false,
    // Chỉ pirate mode: cash thấp, đã bán < 70% cổ phần, cách offer trước >= 24k tuần game-time
    trigger: function (company) {
      return (
        company.flags.pirateMode &&
        (!company.flags.lastShareOffer ||
          company.flags.lastShareOffer + 24e3 * GameManager.SECONDS_PER_WEEK <= GameManager.gameTime) &&
        1e5 > company.cash &&
        70 > company.flags.sharesSold &&
        2 < company.gameLog.length
      );
    },
    getNotification: function (company, game) {
      company.flags.lastShareOffer = GameManager.gameTime;
      // Giá chào dựa trên chi phí trung bình các game đã làm
      const averageCosts = company.gameLog
        .filter((pastGame) => {
          return 0 < pastGame.costs;
        })
        .average(function (pastGame) {
          return pastGame.costs;
        });
      company.flags.shareOffer1 = 3.5 * averageCosts;
      company.flags.shareOffer2 = 5 * averageCosts;
      let offerText =
        "WE believe in your business portfolio and would like to aquire shares in {0}.\nWILL you consider this opportunity?\nOWN {1} in cash immediately, if you sign over 20% of your business.\n\nYOU can also take {2} in cash for 30% of your business."
          .localize("capitalized words should result in somethign similar to WE OWN YOU")
          .format(
            company.name,
            runtimeGlobals.UI.getShortNumberString(company.flags.shareOffer1),
            runtimeGlobals.UI.getShortNumberString(company.flags.shareOffer2)
          );
      0 < company.flags.sharesSold &&
        (offerText =
          "WE believe in your business portfolio and would like to aquire shares in {0} of which we already own {1}%.\nWILL you consider this opportunity?\nOWN {2} in cash immediately, if you sign over 20% of your business.\n\nYOU can also take {3} in cash for 30% of your business."
            .localize("capitalized words should result in somethign similar to WE OWN YOU")
            .format(
              company.name,
              company.flags.sharesSold,
              runtimeGlobals.UI.getShortNumberString(company.flags.shareOffer1),
              runtimeGlobals.UI.getShortNumberString(company.flags.shareOffer2)
            ));
      const tutorialDelay = 2 + 4 * company.getRandom();
      runtimeGlobals.Tutorial.pirateShareOffers(tutorialDelay);
      return new Notification({
        sourceId: "buySharesOffer",
        header: "Share Offer".localize("heading"),
        text: offerText,
        options: [
          "Sell 20% for {0}"
            .localize("keep short")
            .format(runtimeGlobals.UI.getShortNumberString(company.flags.shareOffer1)),
          "Sell 30% for {0}"
            .localize("keep short")
            .format(runtimeGlobals.UI.getShortNumberString(company.flags.shareOffer2)),
          "Decline".localize(),
        ],
      });
    },
    complete: function (choice) {
      const company = GameManager.company;
      0 == choice
        ? (company.adjustCash(company.flags.shareOffer1, "Share Offer".localize("heading")),
          (company.flags.sharesSold += 20))
        : 1 == choice &&
          (company.adjustCash(company.flags.shareOffer2, "Share Offer".localize("heading")),
          (company.flags.sharesSold += 30));
    },
  };
  decisions.buyBackShares = {
    id: "buyBackShares",
    isRandomEvent: false,
    // Chỉ pirate mode, đã bán cổ phần, đủ giàu (cash > 5x chi phí TB), tối đa 1 lần mỗi 2 năm
    trigger: function (company) {
      if (
        !company.flags.pirateMode ||
        !company.flags.sharesSold ||
        !company.isLaterOrEqualThan(
          (undefined === company.flags.lastBuyBackOfferYear ? 0 : company.flags.lastBuyBackOfferYear) +
            2,
          12,
          2
        )
      )
        return false;
      const averageCosts = company.gameLog
        .filter((pastGame) => {
          return 0 < pastGame.costs;
        })
        .average(function (pastGame) {
          return pastGame.costs;
        });
      return company.cash > 5 * averageCosts;
    },
    getNotification: function (company, game) {
      let offerText, buyBackPercent, optionLabels;

      company.flags.lastBuyBackOfferYear = company.getCurrentDate().year;
      // shareOffer âm = số tiền phải trả; giá mua lại đắt hơn giá đã bán (3.8x/5.3x so với 3.5x/5x)
      const averageCosts = company.gameLog
        .filter((pastGame) => {
          return 0 < pastGame.costs;
        })
        .average(function (pastGame) {
          return pastGame.costs;
        });
      company.flags.shareOffer1 = 3.8 * -averageCosts;
      company.flags.shareOffer2 = 5.3 * -averageCosts;
      ((offerText =
        "We are currently a {0}% share holder in {1}. We are willing to offer you a chance to buy back some shares."
          .localize()
          .format(company.flags.sharesSold, company.name)),
        (offerText = offerText + "\n"),
        (buyBackPercent = 20));
      // Còn dưới 20%: chỉ cho mua lại đúng phần còn lại, giá tính theo tỉ lệ
      20 > company.flags.sharesSold &&
        ((buyBackPercent = company.flags.sharesSold),
        (company.flags.shareOffer1 = (company.flags.shareOffer1 / 20) * buyBackPercent));
      ((optionLabels = [
        "Buy {0}% back for {1}"
          .localize("keep short")
          .format(
            buyBackPercent,
            runtimeGlobals.UI.getShortNumberString(-1 * company.flags.shareOffer1)
          ),
        "Buy 30% back for {0}"
          .localize("keep short")
          .format(runtimeGlobals.UI.getShortNumberString(-1 * company.flags.shareOffer2)),
        "Decline".localize(),
      ]),
        (offerText =
          offerText +
          ("\n" +
            "Buy back {0}% for {1}"
              .localize("keep short")
              .format(
                buyBackPercent,
                runtimeGlobals.UI.getShortNumberString(-1 * company.flags.shareOffer1)
              ))));
      30 <= company.flags.sharesSold
        ? (offerText +=
            "\n" +
            "Buy back 30% for {0}"
              .localize("keep short")
              .format(runtimeGlobals.UI.getShortNumberString(-1 * company.flags.shareOffer2)))
        : (optionLabels.splice(1, 1), (company.flags.shareOffer2 = 0));
      return new Notification({
        sourceId: "buyBackShares",
        header: "Share Offer".localize("heading"),
        text: offerText,
        options: optionLabels,
      });
    },
    complete: function (choice) {
      const company = GameManager.company,
        noThirtyOption = 0 == company.flags.shareOffer2;
      0 == choice
        ? (company.adjustCash(company.flags.shareOffer1, "Share Offer".localize("heading")),
          (company.flags.sharesSold = (company.flags.sharesSold - 20).clamp(0, 100)))
        : 1 != choice ||
          noThirtyOption ||
          (company.adjustCash(company.flags.shareOffer2, "Share Offer".localize("heading")),
          (company.flags.sharesSold -= 30));
    },
  };
})();
