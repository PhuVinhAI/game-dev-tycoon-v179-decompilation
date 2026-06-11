(function() {
  var a = DecisionNotifications;
  a.hobbyComputerClub = {
    id: "hobbyComputerClub",
    isRandomEvent: !0,
    trigger: function(a) { return !a.flags.hobbyComputerClub && 1 === a.currentLevel && 1 < a.gameLog.length && a.isEarlierOrEqualThan(2) },
    getNotification: function(a) {
      a.flags.hobbyComputerClub = !0;
      return new Notification({
        header: "Invitation".localize("heading"),
        text: "Hi, I'm Gordon Hench the host of the local hobby computer club. I just discovered that your company is close-by. I'm a huge fan of {0} and would love for you to join our meetup this week!\nEagerly awaiting your reply.\nGordon".localize().format(a.gameLog.pickRandom().title),
        sourceId: "hobbyComputerClub",
        options: ["Sure".localize("decision action button"), "No time".localize("decision action button")]
      })
    },
    complete: function(a) {
      var b = GameManager.company;
      0 === a ? (b.activeNotifications.addRangeAt(0, new Notification("Invitation".localize("heading"), "Thank you very much! I'm sure our members will love what you have to say.\nGordon".localize())), b.notifications.push(new Notification({
        header: "Computer Club".localize("heading"),
        text: "Hi I'm Frank More. We met at the Hobby Computer Club a week ago. Just wanted to say thanks for talking about your projects. I love your games and have told all my friends about them.".localize(),
        weeksUntilFired: 2
      })), a = 8 + 5 * b.getRandom(), b.currentGame ? b.currentGame.hypePoints += a : b.flags.nextGameHypeBonus += a) : (b.flags.secrecy++, b.activeNotifications.insertAt(0, new Notification("Invitation".localize("heading"), "Sorry to hear that you are busy.\nGordon".localize())))
    }
  };
  a.localNewsPaper = {
    id: "localNewsPaper",
    isRandomEvent: !0,
    trigger: function(a) { return !a.flags.localNewsPaper && 1 === a.currentLevel && 1 <= a.gameLog.length && a.isEarlierOrEqualThan(2, 7) && a.isGameProgressBetween(0.4, 0.9) },
    getNotification: function(a) {
      a.flags.localNewsPaper = !0;
      return new Notification({ header: "Local News".localize("heading"), text: "Hi, I'm Caroline Richards from the local news. I've heard rumours that you are already working on your next game and would love to do an interview about this. Do you have some time?".localize(), options: ["Sure".localize("decision action button"), "No time".localize("decision action button")], sourceId: "localNewsPaper", previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png", type: NotificationType.IndustryNews })
    },
    complete: function(a) {
      var b = GameManager.company;
      if (0 === a) {
        b.activeNotifications.addRangeAt(0, (new Notification("Local News".localize("heading"), "Great!\n\n\n ... Thank you for your time.{n}The interview should be published soon.".localize())).split());
        b.flags.interviewHypePointsBonus = 5 + 8 * b.getRandom();
        a = b.name;
        var c = b.staff[0].name,
          d = b.currentGame.flags.isNewCombination ? "not done".localize("localNewsPaperFragment") : "done".localize("localNewsPaperFragment");
        a = "{0}, a local start-up, is trying to make it big in the gaming industry. The company has already published {1} games and is working hard on their next.{n}In an interview founder {2} said that the next game is going to be a {3}/{4} game, something the company has {5} before. It's great to see small local companies enter exciting new industries. All the best of luck to {0}.".localize("{0} is company name, {1} nr. of games, {2} player name, {3} topic name, {4} genre name, {5} either not done/done (localNewsPaperFragment)").format(a,
          b.gameLog.length, c, b.currentGame.topic.name, b.currentGame.genre.name, d);
        b.notifications.push(new Notification({ header: "Local News".localize("heading"), text: a, weeksUntilFired: 0.5, sourceId: "localNewsActiveCallback", previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png", type: NotificationType.IndustryNews }))
      } else b.flags.secrecy++, b.activeNotifications.insertAt(0, new Notification("Local News".localize("heading"), "Sorry to bother you".localize()))
    }
  };
  a.localNewsActiveCallback = { id: "localNewsActiveCallback", trigger: function() { return !1 }, complete: function() { GameManager.company.currentGame && GameManager.company.flags.interviewHypePointsBonus && (GameManager.company.currentGame.hypePoints += GameManager.company.flags.interviewHypePointsBonus);
      GameManager.company.flags.interviewHypePointsBonus = 0 } };
  a.firstMatureGame = {
    id: "firstAdultGame",
    trigger: function(a) {
      return a.isGameProgressBetween(0.35, 0.9) && "mature" === a.currentGame.targetAudience && !a.flags.firstMatureGame ? a.flags.firstMatureGame = !0 : !1
    },
    getNotification: function() {
      var a = "Media Enquiry".localize("heading"),
        b = "Hi, I'm Steve O'Connell, a reporter for Planet GG.\nWe've heard a rumour that your company is developing a game for mature audiences.\nWould you be willing to give an interview about this?".localize();
      return new Notification({
        sourceId: "firstAdultGame",
        header: a,
        text: b,
        options: ["Give interview".localize("decision action button"), "No comment".localize("decision action button")],
        weeksUntilFired: 2,
        previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
        type: NotificationType.IndustryNews
      })
    },
    complete: function(a) {
      var b = GameManager.company,
        c = "Many industry experts say that sooner or later games with mature themes will become more common. We are curious to see how the market will react to these games.".localize();
      void 0 == b.flags.secrecy && (b.flags.secrecy = 0);
      0 === a ? (b.staff[0].adjustBoostRechargeProgress(0.3), b.staff[0].adjustEfficiency(0.3), b.flags.interviewHypePointsBonus = 5 + 12 * b.getRandom(), b.notifications.push(new Notification({
        header: "Industry News".localize("heading"),
        text: "Planet GG has recently published an interview with {0}. According to the interview the company is working on its first game targeted at mature players. {1}, owner and CEO of {0} said, 'We think that players are looking for more mature content in games and we are willing to take a risk to give it to them.'{n}".localize("{0} company name, {1} staff name").format(b.name, b.staff[0].name) + c,
        weeksUntilFired: 1,
        sourceId: "firstMatureGameInterviewActiveCallback",
        previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
        type: NotificationType.IndustryNews
      })), b.activeNotifications.addRangeAt(0, (new Notification("Media Enquiry".localize("heading"), "Great!\n\n\n ... Thank you for your time.{n}We will publish the interview next week.".localize())).split())) : (b.flags.secrecy++, b.flags.interviewHypePointsBonus = 2 + 4 * b.getRandom(), b.notifications.push(new Notification({
        header: "Industry News".localize("heading"),
        text: "There have been rumours circulating in the industry that {0} might be working on a game for mature audiences.".localize("{0} company name").format(b.name) +
          c,
        weeksUntilFired: 3,
        sourceId: "firstMatureGameInterviewActiveCallback",
        previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
        type: NotificationType.IndustryNews
      })), b.activeNotifications.insertAt(0, new Notification("Media Enquiry".localize("heading"), "Okay. Thank you for your time.".localize())))
    }
  };
  a.firstMatureGameInterviewActiveCallback = {
    id: "firstMatureGameInterviewActiveCallback",
    trigger: function() { return !1 },
    complete: function() {
      GameManager.company.currentGame && GameManager.company.flags.interviewHypePointsBonus &&
        (GameManager.company.currentGame.hypePoints += GameManager.company.flags.interviewHypePointsBonus);
      GameManager.company.flags.interviewHypePointsBonus = 0
    }
  };
})();
