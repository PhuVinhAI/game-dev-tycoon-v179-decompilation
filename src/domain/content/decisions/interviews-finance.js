(function() {
  var a = DecisionNotifications;
  a.gameInterviewQuestions = { id: "gameInterviewQuestions", getNotification: function(b, c) { return [a.gameInterviewQ1, a.gameInterviewQ2].pickRandom().getNotification(b, c) } };
  a.gameInterviewQ1 = {
    id: "gameInterviewQ1",
    getNotification: function(a, b) {
      var c = a.flags.interviewSource;
      return new Notification({
        sourceId: "gameInterviewQ1",
        header: c.name,
        text: "{0}:\nWhat is your expectation regarding the success of {1}? Do you think that the game will be well received?".localize().format(c.author,
          b.title),
        options: ["Hype game!".localize(), "Be modest.".localize()],
        type: NotificationType.AutoPopup
      })
    },
    complete: function(a) { var b = GameManager.company,
        c = b.currentGame;
      0 === a ? (c.flags.interviewHyped = { decision: !0, source: $.extend({}, b.flags.interviewSource) }, c.hypePoints += Math.round(60 + 40 * b.getRandom())) : c.hypePoints += Math.round(20 + 20 * b.getRandom());
      b.notifications.push(new Notification(b.flags.interviewSource.name, "Thank you for your time.".localize(), { type: NotificationType.AutoPopup })) }
  };
  a.gameInterviewQ2 = {
    id: "gameInterviewQ2",
    getNotification: function(a, b) {
      var c = a.flags.interviewSource,
        d = Missions.DevMissions.filter(function(a) { return 0.9 <= Missions.getGenreWeighting(a, b) }).pickRandom(),
        f = Missions.DevMissions.filter(function(a) { return 0.9 > Missions.getGenreWeighting(a, b) }).pickRandom(),
        k = 0.5 < a.getRandom(),
        m;
      k ? (m = d.name, d = f.name) : (m = f.name, d = d.name);
      f = "{0}:\nMany of our readers are curious about what decisions go into making a video game and how companies prioritize development areas.\nYour new game is a {1}/{2} game, can you tell us whether such a game would usually receive more focus on {3} or on {4}?".localize().format(c.author,
        b.topic.name, b.getGenreDisplayName(), m, d);
      b.flags.gameInterviewQ2 = { option1: m, option2: d, correctOption: k ? 0 : 1, gameName: b.title, gameDescr: b.topic.name + "/" + b.getGenreDisplayName() };
      return new Notification({ sourceId: "gameInterviewQ2", header: c.name, text: f, options: ["More on {0}".localize().format(m), "More on {0}".localize().format(d), "I don't know".localize()], type: NotificationType.AutoPopup })
    },
    complete: function(a) {
      var b = GameManager.company,
        c = b.currentGame,
        d = b.flags.interviewSource,
        k = c.flags.gameInterviewQ2,
        m = "In a recent interview with {0} we discussed their upcoming {1} game and asked company founder {2} how different development areas are prioritized.\nIn the interview {2} said that {3} is of particular importance for such a game ".localize("continues with fragment").format(f(), k.gameDescr, b.staff[0].name, 2 == a ? "they are still experimenting what area".localize("sentence fragment") : 0 === a ? k.option1 : k.option2),
        m = (c = a === c.flags.gameInterviewQ2.correctOption) ? m + "and it seems that other industry professionals agree with this. Every game development project has limited resources so it's very important to use the time most effectively.".localize("sentence fragment") :
        m + "but it seems that other industry professionals disagree with that point of view saying that {0} is usually more important for this type of game.".localize("sentence fragment").format(0 === k.correctOption ? k.option1 : k.option2),
        k = new Notification({ header: d.name, text: m, weeksUntilFired: 0.6 + 0.2 * b.getRandom(), previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png" });
      2 != a && (c && k.adjustFans(Math.floor(200 + 1E3 * b.getRandom())), k.adjustHype(Math.round(5 + 20 * b.getRandom() * c ? 2 : 0)));
      b.notifications.push(new Notification(d.name, "Thank you for your time.".localize(), { type: NotificationType.AutoPopup }));
      b.notifications.push(k)
    }
  };
  a.OldEngine = {
    id: "oldEngine",
    isRandomEvent: !0,
    trigger: function(a) { return a.engines && a.engines.some(function(a) { return !a.isSold && a.releaseWeek + 240 < GameManager.company.currentWeek }) && a.isLaterOrEqualThan(10, 3, 4) },
    getNotification: function(a) {
      var b = a.engines.filter(function(a) { return !a.isSold && a.releaseWeek + 240 < GameManager.company.currentWeek }).pickRandom();
      a.flags.engineEventId =
        b.id;
      a = "Boss, a small number of dedicated fans have asked that we release the source code to one of our older game engines '{0}'. Doing so would surely satisfy these fans but given that we worked hard on the engine, we could also sell licenses for it and make some money. Alternatively, we could simply refuse their request completely.\nWhat would you like to do?".localize().format(b.name);
      return new Notification({
        sourceId: "oldEngine",
        header: "Old Engine".localize(),
        text: a,
        options: ["Give it away".localize(),
          "Sell it".localize(), "Refuse".localize()
        ]
      })
    },
    complete: function(a) {
      var b = GameManager.company,
        c = b.engines.first(function(a) { return a.id == b.flags.engineEventId });
      if (c) {
        c.isSold = 2 != a;
        var d = (0.02 * b.fans + 0.05 * b.fans * b.getRandom()).clamp(1E3, 2E4),
          f = -2E3 + -3E3 * b.getRandom(),
          k, m;
        switch (a) {
          case 0:
            k = "give away".localize();
            m = "positive".localize();
            0.5 < b.getRandom() && (d *= 2, m = "outstanding".localize());
            break;
          case 1:
            k = "sell".localize();
            f = 2 * d + 1.5 * d * b.getRandom();
            d /= 5;
            m = "mixed".localize();
            0.5 < b.getRandom() && (m = "negative".localize(),
              d *= -1);
            0.5 < b.getRandom() && (f *= 3);
            break;
          case 2:
            0.3 > b.getRandom() && (-1 * d, a = new Notification({ header: "Old Engine".localize(), text: "Boss, it seems the fans who requested that we open source {0} were particularly upset with our decision and have caused quite a negative stirr. We've lost {1} fans.".localize().format(c.name, UI.getShortNumberString(d)), weeksUntilFired: 0.2 + 0.3 * b.getRandom() }), a.adjustFans(Math.round(d)), b.notifications.push(a));
            return
        }
        d = Math.round(d);
        f = Math.round(f);
        msg = "Boss, our recent decision to {0} our engine {1} was met with {2} responses from fans. Overall we {3} fans and {4}.".localize().format(k,
          c.name, m, (0 < d ? "gained".localize() : "lost".localize()) + " " + UI.getShortNumberString(d), (0 > f ? "it cost us {0}".localize() : "we made {0}".localize("{0} is amount of money")).format(UI.getShortNumberString(f)));
        a = new Notification({ header: "Old Engine".localize(), text: msg, weeksUntilFired: 0.3 + 0.9 * b.getRandom() });
        a.adjustCash(f);
        a.adjustFans(d);
        b.notifications.push(a)
      }
    }
  };
  a.patentTroll = {
    id: "patentTroll",
    isRandomEvent: !0,
    trigger: function(a) {
      return 2E6 <= a.cash && a.isLaterOrEqualThan(10) && a.engines && 3 <= a.engines.length &&
        a.engines.last().releaseWeek > a.currentWeek - 20 && a.engines.last().releaseWeek < a.currentWeek - 1 && (!a.flags.lastPatentTroll || !a.flags.lastPatentTroll.disabled && a.flags.lastPatentTroll.week + 192 < a.currentWeek)
    },
    getNotification: function(a) {
      a.flags.lastPatentTroll = { week: a.currentWeek, count: 0 };
      var b = a.engines.last(),
        c = a.cash / 8,
        d = 1E5 + 2E5 * a.getRandom();
      c < d && (c = d);
      c = Math.floor(c);
      a.flags.lastPatentTroll.cost = c;
      d = 30 + 10 * Math.floor(6 * (a.fans / 15E4).clamp(0, 1));
      a.flags.lastPatentTroll.fanChance = d;
      a = "We've just received a letter from a company called 'All Your IP Belongs To US' and they say that our engine {0} is infringing on one of their patents.{n}They 'graciously' offer a license to their patent for {1} and are willing to give us a 50% discount if we just pay them without fighting them in court. We could pay this and hope that they won't bother us again or we could refuse and try to resolve this in front of the courts. Alternatively we might be able to rally our fans and publicly fight them.\nHow would you like to proceed?".localize().format(b.name,
        UI.getShortNumberString(c));
      return new Notification({ sourceId: "patentTroll", header: "Legal Department".localize(), text: a, options: ["Pay for license ({0})".localize().format(UI.getShortNumberString(Math.floor(c / 2))), "Go to court. [~{0}% chance]".localize().format(50), "Rally fans! [~{0}% chance]".localize().format(d)] })
    },
    complete: function(a) {
      var b = GameManager.company;
      if (0 === a) b.adjustCash(-Math.floor(b.flags.lastPatentTroll.cost / 2));
      else {
        var c = 0,
          d = 0,
          f = !1,
          k = Math.round(b.flags.lastPatentTroll.cost / 20);
        if (1 === a) {
          var m = 0.5 < b.getRandom();
          a = m ? "The court dismissed the patent infringement claims made against us stating that the claim was ridiculous. All costs were paid by the suing party.".localize() : "Unfortunately, it seems that the patent infringement case was decided against us. We have to pay the full amount of {0} as well as the court costs of {1}. This is ridiculous.".localize().format(UI.getShortNumberString(b.flags.lastPatentTroll.cost), UI.getShortNumberString(k));
          m || (c -= b.flags.lastPatentTroll.cost +
            k)
        } else m = b.flags.lastPatentTroll.fanChance, a = "We rallied our fans to publicly fight against All Your IP Belongs To US".localize("continues with fragment"), b.getRandom() < m / 100 ? (d = Math.floor(1E4 + 1E4 * b.getRandom()), a += " and fight we did! We not only caused them to retract their claims but we also won {0} fans and the public's admiration. I doubt we will hear from those patent trolls again.".localize("sentence fragment").format(UI.getLongNumberString(d)), f = !0) : (a += " but it seems that our efforts were fruitless. Seems we still have to pay {0} and the court costs of {1}. Maybe next time we'll have more luck.".localize("sentence fragment").format(UI.getShortNumberString(b.flags.lastPatentTroll.cost),
          UI.getShortNumberString(k)), c = -b.flags.lastPatentTroll.cost - k);
        k = new Notification({ header: "Legal Department".localize(), text: a, weeksUntilFired: 2 + 2 * b.getRandom() });
        c && k.adjustCash(c, "All Your IP Belongs To US".localize());
        d && k.adjustFans(d);
        b.notifications.push(k)
      }
      b.flags.lastPatentTroll.count ? b.flags.lastPatentTroll.count++ : b.flags.lastPatentTroll.count = 1;
      if (3 == b.flags.lastPatentTroll || f) b.flags.lastPatentTroll.disabled = !0
    }
  };
  a.buySharesOffer = {
    id: "buySharesOffer",
    isRandomEvent: !1,
    trigger: function(a) {
      return a.flags.pirateMode &&
        (!a.flags.lastShareOffer || a.flags.lastShareOffer + 24E3 * GameManager.SECONDS_PER_WEEK <= GameManager.gameTime) && 1E5 > a.cash && 70 > a.flags.sharesSold && 2 < a.gameLog.length
    },
    getNotification: function(a, b) {
      a.flags.lastShareOffer = GameManager.gameTime;
      var c = a.gameLog.filter(function(a) { return 0 < a.costs }).average(function(a) { return a.costs });
      a.flags.shareOffer1 = 3.5 * c;
      a.flags.shareOffer2 = 5 * c;
      c = "WE believe in your business portfolio and would like to aquire shares in {0}.\nWILL you consider this opportunity?\nOWN {1} in cash immediately, if you sign over 20% of your business.\n\nYOU can also take {2} in cash for 30% of your business.".localize("capitalized words should result in somethign similar to WE OWN YOU").format(a.name,
        UI.getShortNumberString(a.flags.shareOffer1), UI.getShortNumberString(a.flags.shareOffer2));
      0 < a.flags.sharesSold && (c = "WE believe in your business portfolio and would like to aquire shares in {0} of which we already own {1}%.\nWILL you consider this opportunity?\nOWN {2} in cash immediately, if you sign over 20% of your business.\n\nYOU can also take {3} in cash for 30% of your business.".localize("capitalized words should result in somethign similar to WE OWN YOU").format(a.name, a.flags.sharesSold,
        UI.getShortNumberString(a.flags.shareOffer1), UI.getShortNumberString(a.flags.shareOffer2)));
      var d = 2 + 4 * a.getRandom();
      Tutorial.pirateShareOffers(d);
      return new Notification({ sourceId: "buySharesOffer", header: "Share Offer".localize("heading"), text: c, options: ["Sell 20% for {0}".localize("keep short").format(UI.getShortNumberString(a.flags.shareOffer1)), "Sell 30% for {0}".localize("keep short").format(UI.getShortNumberString(a.flags.shareOffer2)), "Decline".localize()] })
    },
    complete: function(a) {
      var b = GameManager.company;
      0 == a ? (b.adjustCash(b.flags.shareOffer1, "Share Offer".localize("heading")), b.flags.sharesSold += 20) : 1 == a && (b.adjustCash(b.flags.shareOffer2, "Share Offer".localize("heading")), b.flags.sharesSold += 30)
    }
  };
  a.buyBackShares = {
    id: "buyBackShares",
    isRandomEvent: !1,
    trigger: function(a) {
      if (!a.flags.pirateMode || !a.flags.sharesSold || !a.isLaterOrEqualThan((void 0 === a.flags.lastBuyBackOfferYear ? 0 : a.flags.lastBuyBackOfferYear) + 2, 12, 2)) return !1;
      var b = a.gameLog.filter(function(a) { return 0 < a.costs }).average(function(a) { return a.costs });
      return a.cash > 5 * b
    },
    getNotification: function(a, b) {
      a.flags.lastBuyBackOfferYear = a.getCurrentDate().year;
      var c = a.gameLog.filter(function(a) { return 0 < a.costs }).average(function(a) { return a.costs });
      a.flags.shareOffer1 = 3.8 * -c;
      a.flags.shareOffer2 = 5.3 * -c;
      var c = "We are currently a {0}% share holder in {1}. We are willing to offer you a chance to buy back some shares.".localize().format(a.flags.sharesSold, a.name),
        c = c + "\n",
        d = 20;
      20 > a.flags.sharesSold && (d = a.flags.sharesSold, a.flags.shareOffer1 = a.flags.shareOffer1 /
        20 * d);
      var f = ["Buy {0}% back for {1}".localize("keep short").format(d, UI.getShortNumberString(-1 * a.flags.shareOffer1)), "Buy 30% back for {0}".localize("keep short").format(UI.getShortNumberString(-1 * a.flags.shareOffer2)), "Decline".localize()],
        c = c + ("\n" + "Buy back {0}% for {1}".localize("keep short").format(d, UI.getShortNumberString(-1 * a.flags.shareOffer1)));
      30 <= a.flags.sharesSold ? c += "\n" + "Buy back 30% for {0}".localize("keep short").format(UI.getShortNumberString(-1 * a.flags.shareOffer2)) : (f.splice(1,
        1), a.flags.shareOffer2 = 0);
      return new Notification({ sourceId: "buyBackShares", header: "Share Offer".localize("heading"), text: c, options: f })
    },
    complete: function(a) { var b = GameManager.company,
        c = 0 == b.flags.shareOffer2;
      0 == a ? (b.adjustCash(b.flags.shareOffer1, "Share Offer".localize("heading")), b.flags.sharesSold = (b.flags.sharesSold - 20).clamp(0, 100)) : 1 != a || c || (b.adjustCash(b.flags.shareOffer2, "Share Offer".localize("heading")), b.flags.sharesSold -= 30) }
  }
})();
