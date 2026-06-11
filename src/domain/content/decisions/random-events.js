(function() {
  var a = DecisionNotifications;
  a.scam1 = {
    id: "scam1",
    isRandomEvent: !0,
    trigger: function(a) { return a.isLaterOrEqualThan(10) && !a.flags.scam1 },
    getNotification: function(a) {
      a.flags.scam1 = !0;
      a = d(a.name);
      return new Notification({
        sourceId: "scam1",
        header: "Investment".localize("heading"),
        text: "Dear esteemed sir/madame.\nI'm financial advisor to CEO at WOMOBA OIL LIMITED in Nigeria. I'm writing because I know of your high repute and trustworthiness. Our CEO has authorzied me to invest {0} in {1}.{n}We have deposited the amount at a safe bank and will transfer this money to you but the bank requires confirmation from you. If you wish to receive the funds you must transfer a one-time verification payment of {2}. I trust in you.".localize("Note: this is a scam msg in game. immitate scammers language such as odd choice of words,  typos etc. {0} investAmount, {1} company name, {2} payment amount").format(UI.getShortNumberString(25E5),
          a, UI.getShortNumberString(12E4)),
        options: ["Pay ({0})".localize("decision action button").format(UI.getShortNumberString(12E4)), "Decline".localize("decision action button")]
      })
    },
    complete: function(a) {
      var b = GameManager.company;
      0 === a && (b.adjustCash(-12E4, "Gullibility Tax".localize("name of expense when player falls into the scam trap.")), b.staff.skip(1).forEach(function(a) { a.adjustEfficiency(-0.3) }));
      ghg4.ghg5("scam", { decision: 0 === a });
      b.notifications.push(new Notification("News".localize("heading"), "It appears that recently a few companies have fallen victim to Nigerian scammers.\nThe scammers often claimed to invest large sums of money into companies but required a sizable up-front payment to make the deal.{n}Those who were unwise enough to pay will not see their money again.\nPolice are investigating but seem helpless to stop these international scammers.".localize(),
        "OK".localize(), 5 + 4 * b.getRandom(), { type: NotificationType.Others, previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png" }))
    }
  };
  a.patchRequired = {
    id: "patchRequired",
    isRandomEvent: !0,
    trigger: function(a) { return 1 < a.currentLevel && 2 < a.gameLog.length && 100 < a.fans && a.gameLog.last().releaseWeek + 2 < a.currentWeek && a.isGameProgressBetween(0.1) && a.gameLog.last().releaseWeek + 30 > a.currentWeek && (!a.flags.patchData || a.flags.patchData.lastPatchEvent + 6E4 * GameManager.SECONDS_PER_WEEK < GameManager.gameTime) },
    getNotification: function(a) {
      a.flags.patchData || (a.flags.patchData = {});
      a.flags.patchData.lastPatchEvent = GameManager.gameTime;
      var b = a.gameLog.last(),
        c = Math.floor((0.05 * b.costs + 0.15 * b.costs * a.getRandom()) / 1E4);
      a.flags.patchData.gameName = b.title;
      a.flags.patchData.canEarnBonus = 5 > b.bugs;
      a.flags.patchData.patchCost = 1E4 * c + 1E4;
      a.flags.patchData.patchAvailableUntil = GameManager.gameTime + 3E3 * GameManager.SECONDS_PER_WEEK;
      c = Math.abs(Math.floor(0.1 * b.fansChanged + 0.2 * b.fansChanged * a.getRandom()));
      a.adjustFans(-c);
      a.flags.patchData.fansChange = c;
      c = new Notification({ flags: { isPatchNotification: !0 }, header: "News".localize("heading"), text: "The recent pleas for a patch for {0} seem to have been unanswered by {1}.\nMany fans have voiced their disappointment.".localize("{0} game title, {1} company name").format(b.title, a.name), weeksUntilFired: 7, type: NotificationType.Others, previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png" });
      a.notifications.push(c);
      return new Notification({
        header: "Bugs!".localize("heading"),
        text: "Oh no! It seems that {0} had quite a few undiscovered bugs when we released it.\nSome of our customers are having a bad time with this and they demand that we patch the game.{n}We could either spend the money and time to patch it or ignore their pleas. If you want to patch the game then {1} on a character and use the action menu to develop a patch but make sure that you don't wait for too long.".localize("{0} game title, {1} click/touch verb").format(b.title, Tutorial.getClickVerb()),
        type: NotificationType.Events,
        previewImage: "./images/notificationIcons/icon_notification_gamers_enquiry.png"
      })
    }
  };
  var k = "Administrative Expenses".localize("label of expense for illegal activity");
  a.industrialSpyTopic = {
    id: "industrialSpyTopic",
    isRandomEvent: !0,
    trigger: function(a) { return 0 < a.cash && a.isLaterOrEqualThan(4) && a.researchEnabled && 3 < Topics.topics.except(a.topics).length && (!a.flags.industrialSpyTopic || 2 > a.flags.industrialSpyTopic) },
    getNotification: function(a) {
      var b = Topics.topics.except(a.topics).pickRandom();
      a.flags.industrialSpyTopicRef =
        b.id;
      void 0 == a.flags.industrialSpyTopic ? a.flags.industrialSpyTopic = 1 : a.flags.industrialSpyTopic++;
      b = 5 + 60 * a.getRandom();
      b = 1E3 * Math.floor(b);
      a.flags.industrialSpyTopicAmount = b;
      a = "HgqNHQobJHLKypvBXJPe6+Eg1Z0Dccx Ra585nXkuRPR9AWS QZoIqQkcTm+qO7ahqZXq YL1P5qU39WUpJDrUgj 4jsQdncebVlj3oQhkAvC7z0ZH jz4yCn0h/dLlNzspebs6B7 C9QwqCY2KIizX3DRvA4 RIb1D99e6mC1mPLNlQ j9WenbAbWXGw8yK/AQeBO2G==" + "{n}This is a very special offer. Our agents have recently managed to 'borrow' some research information which might be of interest to you.\nIf you are interested then transfer {0} to the enclosed uplink location.\nWe'll contact you, Agent Blowfish".localize("use writing style of secret agent msg (in game it was decrypted). keep words 'blowfish' and 'uplink' in the message.").format(UI.getShortNumberString(b));
      return new Notification({ sourceId: "industrialSpyTopic", header: "Proposition".localize("heading"), text: a, buttonText: "Decrypt Message".localize("decision action button"), options: ["Transfer ({0})".localize("decision action button; as in Transfer amount of money").format(UI.getShortNumberString(b)), "Decline".localize("decision action button")] })
    },
    complete: function(a) {
      var b = GameManager.company;
      if (0 === a) {
        var c = b.flags.industrialSpyTopicAmount,
          d = Topics.topics.first(function(a) { return a.id === b.flags.industrialSpyTopicRef });
        b.adjustCash(-c, k);
        b.topics.push(d);
        c = "OLvsz3uLP6QeZEeL0XuUDw===={n}" + "Thank you for your business.".localize() + "\n\n" + "You have successfully researched {0}.".localize("{0} topic name").format(d.name);
        b.activeNotifications.addRangeAt(0, (new Notification({ header: "Transaction complete".localize("heading"), text: c, buttonText: ["Decrypt Message".localize("decision action button"), "OK".localize()] })).split());
        b.flags.evil++;
        ghg4.ghg5("evil")
      } else b.flags.secrecy && b.flags.secrecy++, b.flags.good++, ghg4.ghg5("good");
      ghg4.ghg5("accepted spy?", { decision: 0 === a })
    }
  };
  a.industrialSabotage = {
    id: "industrialSabotage",
    isRandomEvent: !0,
    trigger: function(a) { return 0 < a.cash && a.isLaterOrEqualThan(6) && (!a.flags.industrialSabotage || 2 > a.flags.industrialSabotage) },
    getNotification: function(a) {
      void 0 == a.flags.industrialSabotage ? a.flags.industrialSabotage = 1 : a.flags.industrialSabotage++;
      var b = 50 + 120 * a.getRandom(),
        b = 1E3 * Math.floor(b);
      a.flags.industrialSabotageAmount = b;
      a = "A9zbngUAfnu5aIo7ot2J LouBaOVUlVftN22gJaP2V3gS+N7 7vaRCtIb2TpaVPsh651s3sT6n gp21VgO2KCiFRtKhp/he OixN+XSB00RBXZhMrb1rYNWsZ+xRNBTZCljm/U QrUmzYrArkPNeusa65R+y TNXSWMZmWSSMv+mAokr0==={n}" +
        "This is a very special offer. Our agents have recently managed to gain access to some critical systems of one of your competitors.\nIf you want to play war games then transfer {0} to the enclosed location and we'll initiate sabotage.,\nAgent Blowfish".localize("use writing style of secret agent msg (in game it was decrypted). keep words 'war games' and 'blowfish' in the message.").format(UI.getShortNumberString(b));
      return new Notification({
        sourceId: "industrialSabotage",
        header: "Proposition".localize("heading"),
        text: a,
        buttonText: "Decrypt Message".localize("decision action button"),
        options: ["Sabotage ({0})".localize("decision action button").format(UI.getShortNumberString(b)), "Decline".localize("decision action button")]
      })
    },
    complete: function(a) {
      var b = GameManager.company;
      if (0 === a) {
        b.adjustCash(-b.flags.industrialSabotageAmount, k);
        var c = "0DeAZWaEfhmiEuRgn7WWdw===={n}" + "Thank you for your business.".localize();
        b.activeNotifications.addRangeAt(0, (new Notification({
          header: "Transaction complete".localize("heading"),
          text: c,
          buttonText: ["Decrypt Message".localize("decision action button"), "OK".localize()]
        })).split());
        b.flags.evil++;
        ghg4.ghg5("evil");
        b.getRandom();
        b.notifications.push(new Notification({
          header: "News".localize("heading"),
          text: "In a statement the game development company {0} has said that they have been the victim of industrial sabotage. Unfortunately development on their current project has been severely affected.\nPolice are investigating.".localize("{0} is random company name").format(CompanyNames.pickRandom()),
          weeksUntilFired: 3 + 4 * b.getRandom(),
          type: NotificationType.Others,
          previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png"
        }))
      } else b.flags.good++, ghg4.ghg5("good");
      ghg4.ghg5("sabotaged?", { decision: 0 === a })
    }
  };
})();
