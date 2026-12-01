/**
 * SalesEvents — sự kiện/tin tức quanh doanh số, trả về hệ số boost sales:
 * - getSaleRecord: mốc kỷ lục công ty (10K/50K/100K, boost 0.1-0.3) và mốc
 *   toàn ngành (500K → 100M, boost 0.4-0.9, kèm danh hiệu Gold/Platinum/Diamond).
 * - getTopScoreSalesEvent: tin "hit bất ngờ" theo số lần đạt top score
 *   (+ bài khen game gần hoàn hảo điểm ≥9).
 * - getHypedGameEvent: hệ quả trả lời phỏng vấn (khoe/khiêm tốn) sau khi game
 *   ra mắt — boost ±0.2-0.5 tùy điểm review.
 * Tự đăng ký làm nguồn notification với General.
 */

import { General } from "./general.js";
import { Notification, NotificationType } from "../models/notification.js";
import { Missions } from "./missions.js";
import { GameManager } from "../../core/game-manager.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let SalesEvents = {};
(function () {
  let buildPerfectGameStory, getMissionQuote, getSources;

  const events = SalesEvents;
  events.getAllNotificationsObjects = function () {
    let list = [],
      key;
    for (key in events)
      if (events.hasOwnProperty(key)) {
        let entry = events[key];
        undefined != entry.id && list.push(entry);
      }
    return list;
  };
  General.registerAsNotificationSource(events);
  // Kỷ lục doanh số; trả về hệ số boost (chia đôi dần nếu game có salesAnomaly)
  events.getSaleRecord = function (company, game) {
    let thresholds, boosts, i, threshold, bigThresholds, template, recordLabels;

    if (!game.flags.royaltyRate && !game.flags.noSalesEvents) {
      ((thresholds = [1e4, 5e4, 1e5].reverse()), (boosts = [0.1, 0.2, 0.3].reverse()));
      // Mốc kỷ lục CÔNG TY (chỉ tới khi chưa từng đạt 100K)
      if (!company.flags.game100Ksales)
        for (i = 0; i < thresholds.length; i++) {
          threshold = thresholds[i];
          if (
            game.unitsSold > threshold &&
            !company.flags["game" + runtimeGlobals.UI.getShortNumberString(threshold) + "sales"]
          )
            return (
              thresholds.slice(i).forEach((passed) => {
                company.flags["game" + runtimeGlobals.UI.getShortNumberString(passed) + "sales"] = true;
              }),
              company.notifications.push(
                new Notification({
                  header: "Sales Record".localize("heading"),
                  text: "{0} has achieved a company sales record with over {1} units sold!\nThis is an important milestone in the history of {2}!"
                    .localize()
                    .format(
                      game.title,
                      runtimeGlobals.UI.getShortNumberString(threshold),
                      company.name
                    ),
                  type: NotificationType.CompanyMilestones,
                })
              ),
              boosts[i]
            );
        }
      // Mốc kỷ lục TOÀN NGÀNH theo từng game (lưu cờ trên game.flags)
      for (
        bigThresholds = [5e5, 1e6, 5e6, 1e7, 5e7, 1e8].reverse(),
          boosts = [0.4, 0.5, 0.6, 0.7, 0.8, 0.9].reverse(),
          template =
            "We just got word that {0} which was recently released by {1} has racked up over {2} in sales.".localize() +
            "\n",
          recordLabels = [
            "Gold".localize("music record status"),
            "Platinum".localize("music record status"),
            undefined,
            "Diamond".localize("music record status"),
            undefined,
            undefined,
          ].reverse(),
          i = 0;
        i < bigThresholds.length;
        i++
      ) {
        threshold = bigThresholds[i];
        if (!(game.unitsSold <= threshold)) {
          if (game.flags["game" + runtimeGlobals.UI.getShortNumberString(threshold) + "sales"]) break;
          let message = template.format(
            game.title,
            company.name,
            runtimeGlobals.UI.getShortNumberString(threshold)
          );
          recordLabels.length > i &&
            undefined != recordLabels[i] &&
            0.5 < company.getRandom() &&
            (message += "If the game were a music record it would have {0} status.{n}"
              .localize("{0} gold, platinum etc.")
              .format(recordLabels[i]));
          message =
            2 == i
              ? message +
                [
                  "An incredible achievement".localize(),
                  "This is an unbelievably high number.".localize(),
                  "This game truly deserves to be called AAA.".localize(),
                ].pickRandom()
              : 1 == i
                ? message +
                  "Only a true master of the industry could achieve such a milestone. {0} will forever be remembered in gaming history for this."
                    .localize()
                    .format(company.staff[0].name)
                : message +
                  [
                    "The excitement around the game seems to have no end.".localize(),
                    "We wonder how many more it will sell.".localize(),
                    "Competitors have been observed muttering jealous remarks.".localize(),
                    "Go {0}! Well done!".localize().format(company.name),
                  ].pickRandom();
          company.notifications.push(
            new Notification({
              header: "Industry News".localize("heading"),
              text: message,
              type: NotificationType.CompanyMilestones,
            })
          );
          let boost = boosts[i];
          game.flags["game" + runtimeGlobals.UI.getShortNumberString(threshold) + "sales"] = true;
          return boost / (game.flags.salesAnomaly + 1);
        }
      }
    }
  };
  // Tin "hit bất ngờ" lần 1/2/3 đạt top score; lần khác nếu điểm ≥9 thì bài khen
  events.getTopScoreSalesEvent = function (company, game) {
    let topScore, bestReview;

    if (!game.flags.topScoreAchievementShown) {
      let message = "",
        boost;
      switch (company.topScoreAchievements) {
        case 1:
          message =
            "According to our market research the recently published game '{0}' is a surprise hit with players."
              .localize()
              .format(game.title);
          message +=
            "\n\n " +
            "The developer {0} is fairly new to the gaming industry but we cannot wait for what they will develop next!"
              .localize()
              .format(company.name);
          boost = 0.2;
          break;
        case 2:
          ((topScore = game.reviews.max(function (review) {
            return review.score;
          })),
            (bestReview = game.reviews.first(function (review) {
              return review.score == topScore;
            })));
          message =
            "The latest game by {0} has received very positive reviews overall!\n{1} gave it a '{2}' saying '{3}'."
              .localize()
              .format(company.name, bestReview.reviewerName, bestReview.score, bestReview.message);
          message =
            message +
            ("\n" +
              "If {0} continues to innovate like this they might become a new fan favorite!"
                .localize()
                .format(company.name));
          boost = 0.3;
          break;
        case 3:
          ((message =
            "{0}, the newest game by {1} has caused a storm of good reviews and excited customers."
              .localize()
              .format(game.title, company.name)),
            (message +=
              "\n\n" +
              "Industry professionals say that {0} is one of these rare games that will set a new quality standard for future games.{n}"
                .localize()
                .format(game.title)),
            (message += "It seems that {0} really has made gaming history with {1}!\nWell done!"
              .localize()
              .format(company.name, game.title)),
            (boost = 0.5));
      }
      !message &&
        9 <= game.score &&
        (message = buildPerfectGameStory(company, game)) &&
        (boost = 0.4 * company.getRandom());
      message &&
        ((game.flags.topScoreAchievementShown = true),
        company.notifications.push(
          new Notification("News".localize("heading"), message, "OK".localize(), {
            type: NotificationType.CompanyMilestones,
            previewImage: "./images/notificationIcons/icon_notification_reviews.png",
          })
        ));
      return boost;
    }
  };
  // Bài báo khen game điểm cao: chọn một mission được đầu tư kỹ + hợp genre
  // để trích lời khen tương ứng, ký tên nguồn báo/đài ngẫu nhiên
  ((buildPerfectGameStory = function (company, game) {
    const missions = game.featureLog
      .filter((entry) => {
        return "mission" === entry.missionType;
      })
      .filter((entry) => {
        const effort =
          entry.duration /
          General.getGameSizeDurationFactor(game.gameSize) /
          General.getMultiPlatformDurationFactor(game) /
          (3 * Missions.BASE_DURATION);
        return 0.9 <= Missions.getGenreWeighting(entry, game) && 0.4 <= effort;
      });
    if (0 != missions.length) {
      const pickedMission = missions.pickRandom(),
        introPhrases = [
          "If you are not a fan of {0} now then chances are you will be after playing their latest hit {1}.".localize(),
          "Ladies and gentlemen, the surprise hit of the year is {1} by {0}.".localize(),
          "When I started playing {1} I had no idea what I was in for.".localize(),
          "There are a lot of good surprises waiting for you in {1}.".localize(),
          "Another memorable game by {0} has been released.".localize(),
          "I have been playing {1} and have tremendously enjoyed the experience.".localize(),
          "{0} surprises us again with a very enjoyable game.".localize(),
        ],
        missionQuote = getMissionQuote(pickedMission),
        outroPhrases = [
          "Rarely will a game captivate you as much as {1}.".localize(),
          "{1} really deserves the top spots in the charts.".localize(),
          "Simply one of the best games I've played.".localize(),
          "Well, what can I say? Stop reading. Start playing.".localize(),
          "A stellar effort by {0}.".localize(),
          "To {0}: Keep the hits coming please :)".localize(),
          "Only a game with unicorns, rainbows, pirates and ninjas could possibly be better.".localize(),
          "Summary: best. game. ever.".localize(),
        ],
        source = getSources(company).pickRandom();
      return (
        (introPhrases.pickRandom() + " " + missionQuote + " " + outroPhrases.pickRandom()).format(
          company.name,
          game.title
        ) + "\n{0}, {1}".format(source.author, source.name)
      );
    }
  }),
    // Câu khen theo mission được đầu tư (Engine/Gameplay/Story…)
    (getMissionQuote = function (mission) {
      const quotes = {
        Engine: [
          "There is a rare technical polish in this game which really comes through in the overall experience.".localize(),
          "The game shines of technical excellence. Clearly the developers know what they are doing.".localize(),
          "I was positively surprised to see the level of polish that went into the underlying game engine. The effort really paid off.".localize(),
        ],
        Gameplay: [
          "In this type of game the core gameplay mechanics are really important and the developer has nailed it.".localize(),
          "I have rarely seen such responsive game controls. A true joy to play.".localize(),
          "The attention to detail to the core gameplay has really paid off.".localize(),
        ],
        "Story/Quests": [
          "This game doesn't just tell a story, no, it manages to draw you in so that you truly feel part of an adventure.".localize(),
          "A true achievement in interactive story telling, the characters and the captivating scenarios just stick in your mind.".localize(),
          "Whoever wrote the story of {1} will likely win a prize for it.".localize(),
        ],
        Dialogs: [
          "The character dialogues in this game are just oustanding. Rarely will you be so captivated in a conversation.".localize(),
          "The term dialogue tree really doesn't do {1} justice. This game has a dialogue forest... in a good way.".localize(),
          "A perfect example on how dialogues in a game can be so much more thrilling than in a movie or book. At every stage I felt like I really had choices and was driving the story.".localize(),
        ],
        "Level Design": [
          "The progression in this story is just perfect. Just when you start to think things settle down something surprising will happen.".localize(),
          "The level design is both sophisticated and surprisingly intuitive. I never felt like I was guided through a level but I never ever got lost either. A true achievement.".localize(),
          "Simply iconic level designs, from start to finish.".localize(),
        ],
        AI: [
          "The computer-controlled entities in this game are so incredibly convincing that I caught myself talking at them at times.".localize(),
          "Rarely manages a game to blend the A.I. so well into the game world that you just feel completely immersed.".localize(),
          "The game responds to the player in such a realistic fashion that it makes you sometimes forget that this is just a game.".localize(),
        ],
        "World Design": [
          "A wonderfully imaginative gameworld makes {1} a joy to discover. You will spend hours travelling through this world.".localize(),
          "This is world design at its best. Brave, imaginative and unapologetically following its incredible artistic vision.".localize(),
          "The attention to detail in the world design really sets this game apart from others in the genre.".localize(),
        ],
        Graphic: [
          "Visually pleasing is an understatement. This game looks incredibly good.".localize(),
          "The art style in {1} blends so well with the general feeling of the game. A perfect match.".localize(),
          "Truly oustanding visual design is only one of the many reasons why {1} deserves your attention.".localize(),
        ],
        Sound: [
          "I rarely highlight the sound of a game instead of the many other noteworthy features but in {1} the sound design was truly awe-inspiring.".localize(),
          "The sound in this game gives you goose bumps. Very well designed.".localize(),
          "The game doesn't just look good it sounds incredibly good too. A true feast for players who appreciate high quality sound.".localize(),
        ],
      };
      return quotes.hasOwnProperty(mission.id) ? quotes[mission.id].pickRandom() : "";
    }));
  events.getEarlySalesEvents = function (company, game) {};
  events.getPossibleEvents = function (game) {
    return events.getAllNotificationsObjects().filter((entry) => {
      return entry && entry.trigger(GameManager.company, game);
    });
  };
  // Hệ quả phỏng vấn "hyped game": khoe mà game hay → +0.5; khoe mà game dở → −0.5…
  events.getHypedGameEvent = function (company, game) {
    let boost, wasBold, source, message, verdict;

    ((boost = 0),
      (wasBold = game.flags.interviewHyped.decision),
      (source = game.flags.interviewHyped.source),
      (message = "In an exclusive interview a while ago, {0} from {1}"
        .localize("followed by sentence fragment (hypgfr1 or hypgfr2)")
        .format(company.staff[0].name, company.name)),
      (message = wasBold
        ? message +
          " made very bold remarks about their then-in-development game {0} predicting that it will be \u00fcber successful."
            .localize("fragment: hypgfr1")
            .format(game.title)
        : message +
          " was holding back when discussing their expections for {0}."
            .localize("fragment: hypgfr2")
            .format(game.title)));
    8 < game.score
      ? wasBold
        ? ((boost = 0.5),
          (verdict = "was spot on as the game has received very positive reviews.".localize(
            "fragment"
          )))
        : ((boost = 0.2),
          (verdict = "was just humble as the game received critical acclaim.".localize("fragment")))
      : 6 < game.score
        ? wasBold
          ? ((boost = -0.2),
            (verdict =
              "should've been more careful as the final product doesn't match the hyped expectations.".localize(
                "fragment"
              )))
          : ((boost = 0.4),
            (verdict =
              "was right to stay realistic as the game is good but nothing too our of the ordinary.".localize(
                "fragment"
              )))
        : wasBold &&
          ((boost = -0.5),
          (verdict =
            "needs a lesson in how to be humble as the game received mediocre reviews.".localize(
              "fragment"
            )));
    message +=
      "{n}" +
      "Now, that the game is out on the market the consensus is that {0} {1}"
        .localize("{0} is player name, {1} is description")
        .format(company.staff[0].name, verdict);
    message =
      0 < boost
        ? message + ("\n\n" + "Overall, this had a positive effect on sales.".localize())
        : message + ("\n\n" + "Overall, this had a negative effect on sales.".localize());
    0 != boost &&
      company.notifications.push(
        new Notification({
          header: source.name,
          text: message,
          type: NotificationType.SalesReports,
          previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
        })
      );
    return boost;
  };
  const magazines = [
    { name: "Gaming World", author: "Jason Green" },
    { name: "SMASH", author: "Roland Kean" },
    { name: "Electric Games", author: "Arnie Kunkel" },
    { name: "GamerPro", author: "Julian Rickstall" },
    { name: "Game Informant", author: "Andrew McNara" },
    { name: "GameNova", author: "J\u00f6rg Longer" },
    { name: "Gamers", author: "Gary White" },
    { name: "Gamers", author: "Kirton Gillen" },
    { name: "Center", author: "Tom Mott" },
    { name: "eGaming Check", author: "Christopher Rignall" },
  ];
  magazines.forEach((source) => {
    source.type = "magazine";
  });
  const tvShows = [
    { name: "Planet GG", author: "Steve O'Connell" },
    { name: "Planet GG", author: "Jason Ray" },
    { name: "Planet GG", author: "Steph Benhexen" },
    { name: "Don't Cheat!", author: "Nicole Kolt" },
    { name: "Y-Play", author: "Adam Hessler" },
    { name: "Y-Play", author: "Morgan Net" },
    { name: "Y-Play", author: "Jessie Nobot" },
    { name: "Game Red", author: "Geoff Keyley" },
  ];
  tvShows.forEach((source) => {
    source.type = "TV show";
  });
  const blogs = [
    { name: "Rock, Paper, Shogun", author: "Alex Seer" },
    { name: "Rock, Paper, Shogun", author: "James Rosenol" },
    { name: "Gamedroid", author: "Vanier Gonza" },
    { name: "Kottago", author: "Stephen Tort" },
    { name: "GameRye", author: "Patrick Toint" },
  ];
  blogs.forEach((source) => {
    source.type = "blog";
  });
  // Quirk gốc: concat() không gán kết quả — TV show/blog thực tế KHÔNG bao giờ
  // được thêm vào danh sách nguồn. Giữ nguyên hành vi.
  getSources = function (company) {
    const date = company.getCurrentDate();
    10 <= date.year && magazines.concat(tvShows);
    16 <= date.year && magazines.concat(blogs);
    return magazines;
  };
  events.getPossibleSources = getSources;
})();

publishRuntime({
  get SalesEvents() {
    return SalesEvents;
  },
  set SalesEvents(value) {
    SalesEvents = value;
  },
});

export { SalesEvents };
