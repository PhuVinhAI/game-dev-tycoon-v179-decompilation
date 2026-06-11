(function() {
  var a = DecisionNotifications;
  a.announceConsole = {
    id: "announceConsole",
    trigger: function(a) { return !1 },
    getNotification: function(a) {
      a = GameManager.currentHwProject;
      a = "Boss, I think it's time to announce the {0} to the world. Should we go ahead and make a press release?".localize("{0} custom console name").format(a.name);
      return new Notification({ sourceId: "announceConsole", header: "Hardware lab".localize(), text: a, options: ["Announce".localize("decision action button"), "Don't announce".localize("decision action button")], type: NotificationType.AutoPopup })
    },
    complete: function(a) {
      var b = GameManager.company;
      if (0 === a) {
        var c = GameManager.currentHwProject,
          d;
        if (1 === GameManager.currentHwProject.version) d = "In a surprise announcement {0}, a company known for games such as {1} has revealed that they have been working on their very own game console. The console which is called {2} is said to compete with the high end consoles from companies like Mirconoft and Vonny.{n}We are eager to see how much of an impact this new console will have.".localize().format(b.name,
          b.getBestSeller().title, c.name);
        else {
          d = b.licencedPlatforms.last(function(a) { return a.isCustom });
          var f = 0.7 > d.successFactor ? " which had only limited commercial success.".localize("consoleAnnouncementPastSuccessFragment") : 1 >= d.successFactor ? "which had moderate commercial success.".localize("consoleAnnouncementPastSuccessFragment") : "which had a sizeable following and really made an impact in the market.".localize("consoleAnnouncementPastSuccessFragment");
          d = "{0} has announced that they are working on a new game console. The console named {1} is planned as a successor to their earlier contender, the {2} ".localize("{2} is consoleAnnouncementPastSuccessFragment").format(b.name,
            c.name, d.name) + f
        }
        b.activeNotifications.insertAt(0, new Notification("Hardware lab".localize(), "I will get right to it.".localize()));
        d = new Notification({ header: "Industry News".localize("heading"), text: d, image: GameManager.currentHwProject.iconUri, weeksUntilFired: 0.7 });
        c.announced = !0;
        b.notifications.push(d)
      } else b.activeNotifications.insertAt(0, new Notification("Hardware lab".localize(), "Okay, you are the boss.".localize()));
      ghg4.ghg5("announce console?", { decision: 0 === a })
    }
  };
  a.endOfGame1 = {
    id: "endOfGame1",
    trigger: function() { return !1 },
    isRandom: !1,
    getNotification: function(a) {
      a = DataStore.remoteSettings.supporterPacksEnabled;
      var b = "Congratulations on finishing Game Dev Tycoon and thank you for playing! If you enjoyed our little game then please consider rating the game on the Store. You can also send us some feedback".localize("gameFinishMsg, either stops with a . or continues with fragment"),
        b = a ? b + " and, if you really loved the game, you can (if you wish) vote with your wallet to support us even further.".localize("fragment of gameFinishMsg") :
        b + ".";
      return new Notification({ sourceId: "endOfGame1", header: "Thank you".localize("heading"), text: b, image: "images/greenheart.png", options: ["See options...".localize("decision action button"), "No, thanks".localize("decision action button")], type: NotificationType.AutoPopup })
    },
    complete: function(a) {
      var b = GameManager.company,
        c = new Notification("Continue game".localize("heading"), "If you wish you can continue playing but please note that there will be no more platform releases or other story elements.".localize(), { type: NotificationType.AutoPopup });
      0 === a && b.notifications.push(new Notification("{SupportGreenheartGames}"));
      b.notifications.push(c);
      ghg4.ghg5("show support options?", { decision: 0 === a })
    }
  };
  a.endOfGameNative = {
    id: "endOfGameNative",
    trigger: function() { return !1 },
    isRandom: !1,
    getNotification: function(a) {
      a = "Congratulations on finishing Game Dev Tycoon and thank you for playing! If you enjoyed our little game then please consider telling your friends about it.".localize() + "{n}" + "If you wish you can continue playing but please note that there will be no more platform releases or other story elements.".localize();
      return new Notification({ header: "Thank you".localize("heading"), text: a, image: "images/greenheart.png", type: NotificationType.AutoPopup })
    }
  };
  a.gameinterview = {
    id: "gameinterview",
    trigger: function(a) { return a.isGameProgressBetween(0.2, 0.9) && 1E4 < a.fans && (!a.flags.lastInterviewEvent || a.flags.lastInterviewEvent < GameManager.gameTime - 8E4 * GameManager.SECONDS_PER_WEEK) },
    isRandom: !0,
    getNotification: function(a) {
      if (a.currentGame) {
        var b = SalesEvents.getPossibleSources(a).pickRandom();
        a.flags.lastInterviewEvent = GameManager.gameTime;
        a.flags.interviewSource = b;
        a = "Hi, this is {0} from {1}. I got word that {2} is working on a new game.\nWould you be willing to share some information on your current game project and do an interview about it?".localize().format(b.author, b.name, a.name);
        return new Notification({ sourceId: "gameinterview", header: "Media Enquiry".localize("heading"), text: a, options: ["Agree".localize("decision action button"), "Decline".localize("decision action button")], previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png" })
      }
    },
    complete: function(b) {
      var c = GameManager.company,
        d = c.flags.interviewSource,
        f = c.currentGame;
      if (0 === b) c.flags.secrecy--, c.activeNotifications.addRangeAt(0, a.gameInterviewQuestions.getNotification(c, f).split());
      else if (c.flags.secrecy++, 0.5 <= c.getRandom()) {
        var k = c.gameLog.slice(-1)[0],
          m = "{0} has declined a request for an interview about their current project.\n".localize().format(c.name);
        b = 0;
        7 <= k.score ? (m += "Given that their most recent game {0} enjoyed universal success we simply cannot wait for them to unveil their new project!".localize().format(k.title),
          b += 20 + 20 * c.getRandom()) : 5 < k.score ? (m += "With {0} only receiving a lukewarm reception, fans are sure to be expecting better from them and we are curious about their next title.".localize().format(k.title), b += 10 + 10 * c.getRandom()) : (m += "Hopefully the company can do better than last time. We don't need another {0}.".localize().format(k.title), b += 5 + 5 * c.getRandom());
        b *= General.getGameSizePointsFactor(f);
        2 < c.flags.secrecy && (b *= 2);
        b = Math.round(b);
        d = new Notification({
          header: d.name,
          text: m,
          weeksUntilFired: 0.2 +
            0.2 * c.getRandom(),
          previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png"
        });
        d.adjustHype(b);
        c.notifications.push(d)
      }
    }
  };
})();
