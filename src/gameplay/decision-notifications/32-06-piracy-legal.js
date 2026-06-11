(function() {
  var a = DecisionNotifications;
  a.womenInTech = {
    id: "womenInTech",
    isRandomEvent: !0,
    trigger: function(a) { return !a.flags.womenInTech && 0 < a.cash && a.isLaterOrEqualThan(9) && 1 < a.staff.length },
    getNotification: function(a) {
      var b = a.staff.skip(1).pickRandom(),
        c = 4 + 7 * a.getRandom(),
        c = 1E4 * Math.floor(c);
      a.flags.womenInTechAmount =
        c;
      a.flags.womenInTech = !0;
      a = "Hi Boss! A friend of mine is greatly involved in an organization which aims to get more women into technology. They are looking for a sponsor and I thought that this would be a perfect opportunity for us.\nWould you like to help out?".localize();
      return new Notification({ sourceId: "womenInTech", header: b.name, text: a, options: ["Sponsor (pay {0})".localize("decision action button").format(UI.getShortNumberString(c)), "Decline".localize("decision action button")] })
    },
    complete: function(a) {
      var b =
        GameManager.company;
      if (0 === a) {
        b.adjustCash(-b.flags.womenInTechAmount, "Sponsorship".localize("heading"));
        b.staff.forEach(function(a) { a.adjustBoostRechargeProgress(0.3);
          a.adjustEfficiency(0.3) });
        var c = "We have got word that {0} has recently sponsored a highly praised move to get more women into technology roles.\n{1}, the CEO at {0} said, 'We would love to see more women in the game industry.'".localize("{0} company name, {1} staff name").format(b.name, b.staff[0].name),
          c = new Notification({
            header: "News".localize("heading"),
            text: c,
            weeksUntilFired: 2 + 6 * b.getRandom(),
            type: NotificationType.Others,
            previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png"
          });
        b.flags.sponsoredWomenInTech = !0;
        b.notifications.push(c);
        b.flags.good++;
        ghg4.ghg5("good")
      } else b.staff.skip(1).forEach(function(a) { a.adjustEfficiency(-0.3) });
      ghg4.ghg5("womenInTech?", { decision: 0 === a })
    }
  };
  a.piracy1 = {
    id: "piracy1",
    isRandomEvent: !0,
    trigger: function(a) { return 1 < a.staff.length && a.isLaterOrEqualThan(5) && !a.flags.piracy1 },
    getNotification: function(a) {
      var b =
        a.staff.skip(1).pickRandom(),
        c = a.gameLog.last();
      a.flags.piracy1 = c.title;
      a.flags.selectedStaffName = b.name;
      return new Notification({ sourceId: "piracy1", header: b.name, text: "Boss, it seems that quite a few players use illegal copies of {0}.\nI've managed to identify some of them.\nWe could either sue them to defend our copyright or send them warnings to ask them to stop.\nWhat do you want to do?".localize("{0} game title").format(c.title), options: ["Sue them".localize("decision action button"), "Warn them".localize("decision action button")] })
    },
    complete: function(a) {
      var b = GameManager.company;
      b.activeNotifications.insertAt(0, new Notification({ header: b.flags.selectedStaffName, text: "Right away!".localize() }));
      var c = b.flags.piracy1,
        d = "{n}" + "Piracy is an increasingly big problem in the industry. Some companies invest a lot of money and effort to fight piracy while others argue that it's better to take a more relaxed approach and invest in better games instead.".localize(),
        f = 0 === a ? Math.floor(-(1E3 + 1300 * b.getRandom())) : Math.floor(100 + 300 * b.getRandom());
      if (0 === a) {
        b.flags.evil++;
        ghg4.ghg5("evil");
        var k = 1E4 * Math.floor(2 + 7 * b.getRandom()),
          d = d + ("{n}" + "We have lost {0} fans but won {1} in legal claims.".localize("{0} nr of fans, {1} cash amount").format(UI.getLongNumberString(f), UI.getShortNumberString(k))),
          c = new Notification({
            header: "News".localize("heading"),
            text: "In what some have called a drastic move, {0} has recently taken legal action against illegal players of their game {1}.".localize("{0} company name, {1} game name").format(b.name, c) + d,
            weeksUntilFired: 2 +
              3 * b.getRandom(),
            type: NotificationType.Others,
            previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png"
          });
        c.adjustCash(k, "legal claims".localize("expense label"))
      } else b.flags.good++, ghg4.ghg5("good"), d += "{n}" + "We have gained {0} fans!".localize().format(UI.getLongNumberString(f)), c = new Notification({
        header: "News".localize("heading"),
        text: "{0} has recently sent warnings to several players using illegal copies of their game {1}.".localize("{0} company name, {1} game title").format(b.name,
          c) + d,
        weeksUntilFired: 2 + 3 * b.getRandom(),
        type: NotificationType.Others,
        previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png"
      });
      c.adjustFans(f);
      b.notifications.push(c);
      ghg4.ghg5("piracy?", { decision: 0 === a })
    }
  };
  a.infringment = {
    id: "infringment",
    isRandomEvent: !0,
    trigger: function(a) { return void 0 === a.flags.infringment && a.gameLog.some(function(a) { return 6 < a.score }) && 1 < a.staff.length },
    getNotification: function(a) {
      a.flags.infringment = !0;
      var b = a.staff.skip(1).pickRandom(),
        c = a.gameLog.filter(function(a) {
          return 6 <
            a.score
        }).pickRandom();
      a.flags.selectedStaffName = b.name;
      a.flags.infringmentGameName = c.title;
      return new Notification({
        sourceId: "infringment",
        header: b.name,
        text: "Boss, I've discovered that some really dedicated fans of {0} have created a fan game using a lot of the material from our game.\nThey don't make any money with it and just seem to do it for fellow fans. Our legal advisors strongly suggest that we shouldn't allow this to go on. What do you want to do?".localize("{0} game title").format(c.title),
        options: ["Stop them".localize("decision action button"), "Let them be".localize("decision action button")]
      })
    },
    complete: function(a) {
      var b = GameManager.company;
      0 === a ? (b.flags.infringment = !0, b.activeNotifications.insertAt(0, new Notification({ header: b.flags.selectedStaffName, text: "Right away!".localize() })), b.flags.evil++, ghg4.ghg5("evil"), b.notifications.push(new Notification({
        sourceId: "infringmentCallback",
        header: "Project disbanded".localize("heading"),
        text: "Hi, I'm Denise Ried the main developer of the {0} fan game. I just want to tell you that upon your recent 'request' from your legal department my project has shut down.{n}I poured a lot of effort into this and have always loved your company but I guarantee you that I shall not 'bother' nor support you ever again.".localize("{0} game name").format(b.flags.infringmentGameName),
        weeksUntilFired: 2 + 3 * b.getRandom()
      }))) : (b.flags.infringment = !1, b.flags.good++, ghg4.ghg5("good"), b.notifications.push(new Notification({
        sourceId: "infringmentCallback",
        header: "Thank you".localize("heading"),
        text: "Hi, I'm Denise Ried the main developer of the {0} fan game. I've recently been informed that your legal department has advised you to stop us and I just wanted to say that I'm very grateful that you didn't.{n}{1} is the best company in the world and I'm glad I can be part of the fan community.".localize("{0} game name, {1} company name").format(b.flags.infringmentGameName,
          b.name),
        weeksUntilFired: 2 + 3 * b.getRandom()
      })));
      ghg4.ghg5("infringement?", { decision: 0 === a })
    }
  };
  a.infringmentCallback = {
    id: "infringmentCallback",
    complete: function() {
      var a = GameManager.company,
        b = a.flags.infringment,
        c = a.fans,
        c = Math.floor(0.05 * c + 0.05 * c * a.getRandom());
      b && (c *= -1);
      a.adjustFans(c);
      0 < c ? a.activeNotifications.insertAt(0, new Notification("Fans".localize("heading"), "We have gained {0} fans!".localize().format(UI.getLongNumberString(c)), ":-)")) : 0 > c && a.activeNotifications.insertAt(0, new Notification("Fans".localize("heading"),
        "We have lost {0} fans!".localize().format(UI.getLongNumberString(c)), ":-("))
    }
  };
  a.codingContest = {
    id: "codingContest",
    isRandomEvent: !0,
    trigger: function(a) { return 2 > a.currentLevel || a.flags.codingContest || 4 >= a.staff.length || 15E4 >= a.cash || null != a.currentGame || a.staff.some(function(a) { return a.state === CharacterState.Researching || a.state === CharacterState.Training || a.state === CharacterState.Vacation }) ? !1 : !0 },
    getNotification: function(a) {
      var b = a.staff.skip(1).pickRandom();
      a.flags.selectedStaffName = b.name;
      return new Notification({
        sourceId: "codingContest",
        header: b.name,
        text: "Boss, we would like to stage an internal coding contest! I think we could all learn a lot by doing this. As an incentive we would need a prize for the winner ({0}). We agreed that the prize will go to charity. Should we do it?".localize().format(UI.getShortNumberString(9E4)),
        options: ["Yes".localize(), "No".localize()]
      })
    },
    complete: function(a) {
      var b = GameManager.company;
      if (0 === a) b.flags.codingContest = !0, b.activeNotifications.insertAt(0, new Notification({
        header: b.flags.selectedStaffName,
        text: "Great! We will start right away!".localize()
      })), b.staff.forEach(function(a) { GameManager.uiSettings.selectedChar = a.id;
        GameManager.codingContest(Training.codingContest, "training", a) });
      else { for (a = 0; a < b.staff.length; a++) b.staff[a].name === b.flags.selectedStaffName && b.staff[a].adjustEfficiency(-0.4);
        b.activeNotifications.insertAt(0, new Notification({ header: b.flags.selectedStaffName, text: "Okay, maybe another time...".localize(), buttonText: "OK".localize() })) }
    }
  };
  a.codingContestParticipationFinished =
    function() {
      for (var a = 0; a < GameManager.company.staff.length; a++)
        if (GameManager.company.staff[a].currentResearch && "codingContest" === GameManager.company.staff[a].currentResearch.id) return !1;
      a = GameManager.company.staff.slice().sort(function(a, b) { return a.flags.codingContestDone - b.flags.codingContestDone }).first();
      GameManager.company.notifications.push(new Notification({
        header: "Coding Contest".localize("heading"),
        text: "Thanks for agreeing to the coding contest. It was a big success! {0} won the contest and is lucky to distribute the prize of {1} to charity. We have also learned a lot in the process.".localize().format(a.name,
          UI.getShortNumberString(9E4)),
        weeksUntilFired: 0.6
      }))
    };
})();
