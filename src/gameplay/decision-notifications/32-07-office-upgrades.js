(function() {
  var a = DecisionNotifications;
  a.creditCard = {
    id: "creditCard",
    isRandomEvent: !0,
    trigger: function(a) { return 5E4 < a.cash && !a.flags.creditCardStolen && 1 < a.staff.length && 2 <= a.flags.evil },
    getNotification: function(a) {
      a.flags.creditCardStolen = !0;
      a.flags.creditCardDamages = 0.007 * a.cash;
      var b = a.staff.skip(1).pickRandom();
      return new Notification({
        sourceId: "creditCard",
        header: b.name,
        text: "Boss, someone seems to have stolen our credit card information and used it to buy a lot of things in the past three months. Unfortunately we have lost {0}!".localize().format(UI.getLongNumberString(a.flags.creditCardDamages)),
        buttonText: ":-(",
        weeksUntilFired: 12,
        previewImage: "./images/notificationIcons/icon_notification_new_money_penalty.png",
        type: NotificationType.AutoPopup
      })
    },
    complete: function(a) { GameManager.company.flags.creditCardSwitched = !0 }
  };
  var m = "EPA".localize("heading for 'Environmental Protection Agency' story");
  a.solarPower = {
    id: "solarPower",
    isRandomEvent: !0,
    trigger: function(a) { return !a.flags.solarPowerInstalled && 2 < a.currentLevel && a.isLaterOrEqualThan(12) && 4E5 < a.cash },
    getNotification: function(a) {
      return new Notification({
        sourceId: "solarPower",
        header: m,
        text: "I am an employee of the Environmental Protection Agency and have an offer for you. Your company has a high electrical footprint right now. If you would install solar panels you could decrease your footprint and save money in the long run. We would sponsor 50% of the costs which brings your investment to {0}!\nWould you like to install it?".localize("headings for this story need to use acronym consistent with the Environmental Protection Agency translation. look for 'heading for 'Environmental Protection Agency' story'").format(UI.getShortNumberString(2E5)),
        options: ["Install (pay {0})".localize("decision action button").format(UI.getShortNumberString(2E5)), "Ignore offer".localize("decision action button")]
      })
    },
    complete: function(a) {
      0 === a ? (a = GameManager.company, a.flags.good++, ghg4.ghg5("good"), a.flags.solarPowerInstalled = !0, a.adjustCash(-2E5, "solar panels".localize("heading")), a.activeNotifications.insertAt(0, new Notification(m, "Great, it was a wise decision installing a solar collector!".localize(), ":-)")), a.notifications.push(new Notification("Industry News".localize("heading"),
        "{0} has recently installed solar panels in their offices. While the video game and software industries are one of the cleanest industries on earth they do eat up a lot of electricity so installing solar panels can really make an impact.".localize("{0} company name").format(a.name), "OK".localize(), 4, { type: NotificationType.IndustryNews, previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png" }))) : (a = GameManager.company, a.flags.evil++, ghg4.ghg5("evil"), a.activeNotifications.insertAt(0,
        new Notification(m, "Sorry to hear that you are declining our offer".localize(), "OK".localize())))
    }
  };
  a.airCon = {
    id: "airCon1",
    isRandomEvent: !0,
    trigger: function(a) { return (2 === a.currentLevel || 3 === a.currentLevel) && 3 < a.staff.length && !a.flags.airCon1 && 2E5 <= a.cash },
    getNotification: function(a) {
      a.flags.airCon1 = !0;
      a = a.staff.skip(1).pickRandom();
      return new Notification({
        sourceId: "airCon1",
        header: a.name,
        text: "Boss, it's way too hot in our office and the heat is starting to impact on our work. I've researched and found an air conditioner which would be perfect for us. It costs {0}.\nShould we order it?".localize().format(UI.getShortNumberString(9E4)),
        options: ["Yes (pay {0})".localize("decision action button").format(UI.getShortNumberString(9E4)), "No".localize()]
      })
    },
    complete: function(a) { var b = GameManager.company;
      0 === a ? (b.adjustCash(-9E4, "air conditioner".localize("heading")), b.flags.airConInstalled = !0, VisualsManager.installAirCon()) : (b.staff.forEach(function(a) { a.adjustEfficiency(-0.3) }), b.flags.airCon1Declined = 15 + 15 * b.getRandom() + b.currentWeek);
      ghg4.ghg5("aircon1?", { decision: 0 === a }) }
  };
  a.airCon1Callback = {
    id: "airCon1Callback",
    isRandomEvent: !1,
    trigger: function(a) {
      return !a.flags.airConInstalled &&
        (2 === a.currentLevel || 3 === a.currentLevel) && 3 < a.staff.length && !a.flags.airCon2 && 2E5 <= a.cash && void 0 != a.flags.airCon1Declined && a.flags.airCon1Declined < a.currentWeek
    },
    getNotification: function(a) {
      a = a.staff.skip(1).pickRandom();
      return new Notification({
        sourceId: "airCon1Callback",
        header: a.name,
        text: "Boss, the heat is becoming a serious problem. Just yesterday my mouse melted and my keyboard is covered in sweat. Not a good environment to work in. We really need an air conditioner.{n}Unfortunately the previous offer has expired and we would need to pay {0}.\nShould we order it?".localize("try to make the reason lightweight and fun").format(UI.getShortNumberString(18E4)),
        options: ["Yes (pay {0})".localize("decision action button").format(UI.getShortNumberString(18E4)), "No".localize()],
        weeksUntilFired: 0
      })
    },
    complete: function(a) { var b = GameManager.company;
      0 === a ? (b.adjustCash(-18E4, "air conditioner".localize("heading")), b.flags.airConInstalled = !0, VisualsManager.installAirCon()) : (b.staff.forEach(function(a) { a.adjustEfficiency(-0.4) }), b.flags.airCon2 = !0, b.flags.airCon2Declined = 15 + 15 * b.getRandom() + b.currentWeek);
      ghg4.ghg5("aircon2?", { decision: 0 === a }) }
  };
  a.airCon2Callback = {
    id: "airCon2Callback",
    isRandomEvent: !1,
    trigger: function(a) { return !a.flags.airConInstalled && (2 === a.currentLevel || 3 === a.currentLevel) && 3 < a.staff.length && 2E5 <= a.cash && void 0 != a.flags.airCon2Declined && a.flags.airCon2Declined < a.currentWeek },
    getNotification: function(a) { a = a.staff.skip(1).pickRandom(); return new Notification({ sourceId: "airCon2Callback", header: a.name, text: "Boss, We've had enough and ordered the air conditioner ourselves. Thanks for nothing.".localize(), weeksUntilFired: 0 }) },
    complete: function(a) {
      a = GameManager.company;
      a.flags.evil -= 2;
      ghg4.ghg5("evil");
      a.flags.airConInstalled = !0;
      VisualsManager.installAirCon();
      ghg4.ghg5("aircon3")
    }
  };
  a.productPlacement = {
    id: "productPlacement1",
    isRandomEvent: !0,
    trigger: function(a) { return 3 < a.currentLevel && !a.flags.productPlacement1 },
    getNotification: function(a) {
      a.flags.productPlacement1 = !0;
      a = "Dave Johnson here, CEO of Departure Science. Some of our test subjects were recently exposed to some of your games and, surprisingly, they didn't go totally insane. They seemed to quite enjoy the experience in fact. Anyway, I have some products that need advertising and could do with some product placement.{n}My marketing boys tell me that making you this offer is a bad idea but that's exactly why I want it. I'll pay you {0} to place some of our fine red painted exploding barrels in one of your games. What'd ya say?".localize("see Portal 2 reference hint").format(UI.getShortNumberString(2E5));
      return new Notification({ sourceId: "productPlacement1", header: "Product Placement".localize("heading"), text: a, options: ["Sure!".localize("decision action button"), "No".localize()] })
    },
    complete: function(a) {
      var b = GameManager.company;
      0 === a && (b.adjustCash(2E5, "Departure Science".localize("see Portal 2 reference hint")), b.activeNotifications.push(new Notification("Message".localize("heading"), "Excellent! Good to hear you have some spirit in you. One more thing: Don't feel like you have to go and rush those barrels into your next game. I'd rather have you place them in a game where they fit well.\nJohnson out.".localize("see Portal 2 reference hint"))),
        b.flags.productPlacement1Active = !0, b.specialItems.push(Research.ProductPlacement1));
      ghg4.ghg5("productPlacement?", { decision: 0 === a })
    }
  };
  a.productPlacement1Finished = {
    trigger: function(a) { return a.flags.productPlacement1Active && !a.flags.productPlacement1Finished && 0 < a.gameLog.length && -1 != a.gameLog.last().features.indexOf(Research.ProductPlacement1) },
    id: "productPlacement1Finished",
    getNotification: function(a) {
      a.flags.productPlacement1Finished = !0;
      a.specialItems.remove(Research.ProductPlacement1);
      var b = a.gameLog.last().genre ===
        GameGenre.Action,
        c = "Dave Johnson here! Listen! You did well placing our beloved barrels in {0} - my marketing eggheads say profits are increasing which means more science for us. Well done. Here, have this cake.".localize("see Portal 2 reference hint");
      b ? a.flags.hadCake = !0 : c = "Dave Johnson here! Listen! Those red exploding barrels I'd asked you to place in your game. Well, seems that folks didn't really enjoy them as much in {0}. Oh well, was worth a try.".localize("see Portal 2 reference hint");
      c =
        c.format(a.gameLog.last().title);
      a = new Notification("Message".localize("heading"), c, "OK".localize(), 4);
      b && (a.image = "./images/misc/cake.png", a.activateAchievement(Achievements.cake));
      ghg4.ghg5("product placement finished", { success: b });
      return a
    }
  };
})();
