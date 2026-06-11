(function() {
  var a = DecisionNotifications;
  a.moveToLevel2 = {
    id: "moveToLevel2",
    trigger: function(a) {
      var b = GameManager.isIdle() && 1 === a.currentLevel && 0 < a.gameLog.length && 1E6 <= a.cash && (!a.flags.lastMoveUpLevelQ || a.flags.lastMoveUpLevelQ <= GameManager.gameTime - 2E4 * GameManager.SECONDS_PER_WEEK);
      return b && GameManager.ghg0() ? (a.flags.shownLvl2Move || (a.notifications.push(new Notification("Lite version",
        "You have amassed over {0} in cash!\nUsually I would suggest that you should grow your company by moving into a larger office but unfortunately there don't seem to be any larger offices available in the lite version.{n}You can still continue your game until year 4 to see how much cash you will end up with and how many fans you will gain.".localize("{0} cash amount").format(UI.getShortNumberString(a.cash)))), a.flags.shownLvl2Move = !0), !1) : b
    },
    getNotification: function(a) {
      a.flags.lastMoveUpLevelQ = GameManager.gameTime;
      a = "Congratulations! You have made quite a name for yourself and have saved up a lot of capital. If you want to grow the company further then moving into a new office is the next step. I've found the perfect office, situated in a technology park. Would you like to move your company to the next level?".localize();
      return new Notification({
        sourceId: "moveToLevel2",
        header: "New Office?".localize("heading"),
        text: a,
        options: ["Move (pay {0})".localize("decision action button; move as in move to new office").format(UI.getShortNumberString(15E4)),
          "Not yet".localize("decision action button")
        ]
      })
    },
    complete: function(a) { var b = GameManager.company;
      0 === a && (b.currentLevel = 2, b.adjustCash(-15E4, "New Office".localize()), VisualsManager.nextLevel(), Media.createLevel2Notifications(), Tutorial.level2(), GameManager.save(GameManager.company.slot + "L2"));
      ghg4.ghg5("move to level 2?", { decision: 0 === a }) }
  };
  a.bailout = {
    id: "bailout",
    isRandomEvent: !1,
    trigger: function(a) { return !1 },
    canUse: function(a) {
      return a.flags.bailoutAmount ? !1 : !a.flags.bailoutPaybackTime || a.flags.bailoutPaybackTime <
        GameManager.gameTime - 24E3 * GameManager.SECONDS_PER_WEEK
    },
    getNotification: function(a) {
      var b = Math.abs(a.cash),
        b = b * [1.5, 2, 3.2, 2.5][a.currentLevel - 1],
        b = 1E3 * Math.floor(b / 1E3);
      a.flags.bailoutAmount = b;
      a.flags.bailoutPaybackAmount = 1.8 * b;
      var c = UI.getLongNumberString(b),
        d = "It seems that you have some serious financial difficulties and your company is about to go bankrupt. After careful consideration we have decided to offer you a deal.".localize(),
        d = d + ("\n" + "We will give you {0} which should move you out of the danger zone but in return you have to commit to pay us {1} in a year's time.".localize());
      return new Notification({ sourceId: "bailout", header: "Bank offer".localize("heading"), text: d.format(c, UI.getLongNumberString(a.flags.bailoutPaybackAmount)), options: ["Agree (receive {0})".localize("decision action button").format(UI.getShortNumberString(b)), "No (go bankrupt)".localize("decision action button")], image: "./images/notificationIcons/icon_notification_bancruptcy.png", type: NotificationType.AutoPopup })
    },
    complete: function(a) {
      var b = GameManager.company;
      if (0 === a) {
        var c = 1.8 * b.flags.bailoutAmount;
        b.adjustCash(b.flags.bailoutAmount, "Bailout".localize("heading"));
        b.flags.bailoutPaybackTime = GameManager.gameTime + 48E3 * GameManager.SECONDS_PER_WEEK;
        b.flags.bailouts = isNaN(b.flags.bailouts) ? 1 : b.flags.bailouts + 1;
        var d = new Notification("Bank".localize("heading"), "This is a reminder that we require you to pay back the agreed amount of {0} in three months' time.".localize().format(UI.getLongNumberString(c)), { weeksUntilFired: 36, previewImage: "./images/notificationIcons/icon_notification_bancruptcy.png" });
        d.weeksUntilFired = 36;
        b.notifications.push(d);
        d = new Notification("Bank".localize("heading"), "The amount of {0} has been deducted from your account.".localize().format(UI.getLongNumberString(c)), { previewImage: "./images/notificationIcons/icon_notification_new_money_penalty.png" });
        d.adjustCash(-c, "Bailout payback".localize("heading"));
        d.setFlag("bailoutAmount", 0);
        d.setFlag("bailoutOffered", !1);
        d.weeksUntilFired = 48;
        d.type = NotificationType.AutoPopup;
        b.notifications.push(d)
      }
      b.flags.bailoutOffered = !0;
      ghg4.ghg5("bailout?", { decision: 0 === a, year: b.getCurrentDate().year });
      0 !== a && GameManager.checkGameOver()
    }
  };
  a.miniBailout = {
    id: "miniBailout",
    canUse: function(a) { return 0 < a.gameLog.length && !a.gameLog.last().flags.miniBailoutUsed },
    getNotification: function(a) {
      a.gameLog.last().flags.miniBailoutUsed = !0;
      var b = Math.abs(a.cash) + 2 * General.getMonthlyCosts(a);
      a.flags.miniBailoutAmount = b;
      a = "We see that you are in financial difficulties. Since you've just released your latest game {0}, we are willing to offer you a mini-credit to get you over this months' payments.\n\nWe will give you {1} to cover your costs and expect to be paid back the full amount, plus a small adminstration fee of {2} in two months time.".localize().format(a.gameLog.last().title,
        UI.getLongNumberString(b), UI.getShortNumberString(25E3));
      return new Notification({ header: "Bank".localize("heading"), text: a, sourceId: "miniBailout", options: ["Agree (receive {0})".localize("decision action button").format(UI.getShortNumberString(b)), "No (go bankrupt)".localize("decision action button")], image: "./images/notificationIcons/icon_notification_bancruptcy.png", type: NotificationType.AutoPopup })
    },
    complete: function(a) {
      if (0 === a) {
        a = GameManager.company;
        var b = a.flags.miniBailoutAmount;
        a.adjustCash(b,
          "Bailout".localize("heading"));
        var c = new Notification("Bank".localize("heading"), "The amount of {0} has been deducted from your account.".localize().format(UI.getLongNumberString(-b - 25E3)), { previewImage: "./images/notificationIcons/icon_notification_new_money_penalty.png" });
        c.weeksUntilFired = 8;
        c.adjustCash(-b - 25E3, "Bailout payback".localize("heading"));
        c.type = NotificationType.AutoPopup;
        a.notifications.push(c)
      } else GameManager.checkGameOver()
    }
  };
  a.inDevBailout = {
    id: "inDevBailout",
    canUse: function(a) { return !a.currentGame.flags.miniBailoutAmount },
    getNotification: function(a) {
      var b = Math.abs(a.cash) + General.getMonthlyCosts(a) * (General.getApproxWeeksToCompletion(a.currentGame) + 6);
      a.currentGame.flags.miniBailoutAmount = b;
      a = "We see that you are, again, in serious financial difficulties. We are willing to offer you a mini-credit to tie you over until your current game is on the market.\n\nWe will give you {1} to cover your costs and expect to be paid back the full amount, plus a fee of {2}, one month after the game is released.".localize().format(a.currentGame.title,
        UI.getLongNumberString(b), UI.getShortNumberString(0.05 * b));
      return new Notification({ header: "Bank".localize("heading"), text: a, sourceId: "inDevBailout", options: ["Agree (receive {0})".localize("decision action button").format(UI.getShortNumberString(b)), "No (go bankrupt)".localize("decision action button")], image: "./images/notificationIcons/icon_notification_bancruptcy.png", type: NotificationType.AutoPopup })
    },
    complete: function(a) {
      0 === a ? (a = GameManager.company, a.adjustCash(a.currentGame.flags.miniBailoutAmount,
        "Bailout".localize("heading"))) : GameManager.checkGameOver()
    },
    triggerPayBack: function(a, b) {
      var c = GameManager.company,
        d = a.flags.miniBailoutAmount,
        f = new Notification("Bank".localize("heading"), "The amount of {0} has been deducted from your account.".localize().format(UI.getLongNumberString(-d - 25E3)), { previewImage: "./images/notificationIcons/icon_notification_new_money_penalty.png" });
      f.adjustCash(-d - 0.05 * d, "Bailout payback".localize("heading"));
      f.weeksUntilFired = b + 5;
      f.type = NotificationType.AutoPopup;
      c.notifications.push(f)
    }
  };
  a.gameOver = {
    id: "gameOver",
    trigger: function(a) { return !1 },
    getNotification: function(a) { return new Notification({ sourceId: "gameOver", header: "Game Over".localize("heading"), text: "This is the end of your journey.\n\nYou can either load a saved game, restart this level or start a new game.".localize(), options: ["Restart level".localize("decision action button"), "Start over".localize("decision action button")], image: "./images/notificationIcons/icon_notification_bancruptcy.png", type: NotificationType.AutoPopup }) },
    complete: function(a) { var b = GameManager.company;
      0 === a ? GameManager.reload(b.slot + "L" + b.currentLevel) : GameManager.startNewGame();
      ghg4.ghg5("Restart level?", { decision: 0 === a }) }
  };
  a.moveToLevel3 = {
    id: "moveToLevel3",
    trigger: function(a) { return GameManager.isIdle() && 2 === a.currentLevel && 1 < a.staff.length && 5E5 <= a.cash && a.currentWeek >= General.getWeekFromDateString("11/6/2", !0) && (!a.flags.lastMoveUpLevelQ || a.flags.lastMoveUpLevelQ <= GameManager.gameTime - 2E4 * GameManager.SECONDS_PER_WEEK) },
    getNotification: function(a) {
      a.flags.lastMoveUpLevelQ =
        GameManager.gameTime;
      a = a.staff.skip(1).pickRandom();
      var b = "Boss, our office could really do with some renovation work and our computer systems are also out of date. Investing a little bit in a more modern office and upgraded computers would be a great.\nDo you want to renovate the office?".localize();
      return new Notification({ sourceId: "moveToLevel3", header: a.name, text: b, options: ["Invest (pay {0})".localize("decision action button").format(UI.getShortNumberString(15E4)), "Not yet".localize("decision action button")] })
    },
    complete: function(a) {
      var b = GameManager.company;
      if (0 === a) {
        b.currentLevel = 3;
        b.adjustCash(-15E4, "New equipment".localize());
        VisualsManager.nextLevel();
        var c = new Notification("G3 Training".localize(), "Dear {0}!\nSince G3 has become the biggest meetup of game developers every year we have decided to use our name for the greater good. Starting today we offer different game development challenges throughout the year where game devs from around the world can compete with each other.{n}This will be a great way for game developers to learn something new. You are welcome to join in at any time. There are no prizes but it should be a great way to increase everyone's skills.\nThe G3 committee.".localize("{0} company name").format(b.name), { previewImage: "./images/notificationIcons/icon_notification_convention.png", weeksUntilFired: 2 });
        c.setFlag("trainingV2Enabled", !0);
        b.notifications.push(c);
        GameManager.save(GameManager.company.slot + "L3")
      }
      ghg4.ghg5("move to level 3?", { decision: 0 === a })
    }
  };
  a.moveToLevel4 = {
    id: "moveToLevel4",
    trigger: function(a) {
      return GameManager.isIdle() && 3 === a.currentLevel && 3 < a.staff.length && 16E6 <= a.cash && a.currentWeek >= General.getWeekFromDateString("13/9/2", !0) && (!a.flags.lastMoveUpLevelQ || a.flags.lastMoveUpLevelQ <= GameManager.gameTime -
        2E4 * GameManager.SECONDS_PER_WEEK)
    },
    getNotification: function(a) {
      a.flags.lastMoveUpLevelQ = GameManager.gameTime;
      var b = a.staff[1];
      a = "Boss, {0} has grown well under your management. I think it is time to move the company out of this technology park and into a building worthy of our success.{n}I've seen the perfect building for our new headquarters.\nIt's not cheap but will allow us to grow even further. The new office also has space for additional expansions.\nDo you want to move?".localize("{0} company name").format(a.name);
      return new Notification({ sourceId: "moveToLevel4", header: b.name, text: a, options: ["Move (pay {0})".localize("decision action button; move as in move to new office").format(UI.getShortNumberString(8E6)), "Not yet".localize("decision action button")] })
    },
    complete: function(a) {
      var b = GameManager.company;
      0 === a && (b.currentLevel = 4, b.maxStaff = 7, b.adjustCash(-8E6, "New office".localize()), VisualsManager.nextLevel(), Media.createLevel4Notifications(), GameManager.save(GameManager.company.slot + "L4"));
      ghg4.ghg5("move to level 4?", { decision: 0 === a })
    }
  };
  a.unlockHwLab = {
    id: "unlockHwLab",
    trigger: function(a) { return 4 === a.currentLevel && a.flags.customHardwareResearched && !a.flags.hwLabUnlocked && a.staff.some(function(a) { return a.flags.technologySpecialist }) && (!a.flags.lastHwQuestion || a.flags.lastHwQuestion <= GameManager.gameTime - 2E4 * GameManager.SECONDS_PER_WEEK) },
    getNotification: function(a) {
      a.flags.lastHwQuestion = GameManager.gameTime;
      var b = "We can open our own hardware lab now.".localize(),
        c = a.staff.first(function(a) { return a.flags.technologySpecialist });
      a.flags.selectedStaffName = c.name;
      return new Notification({ header: c.name, text: b, sourceId: "unlockHwLab", options: ["Let's do it! (pay {0})".localize("decision action button").format(UI.getShortNumberString(5E6)), "Not yet".localize("decision action button")] })
    },
    complete: function(a) {
      var b = GameManager.company;
      0 === a && (b.adjustCash(-5E6, "Hardware lab".localize()), b.flags.hwLabUnlocked = !0, GameManager.company.flags.hwBudget = 0, GameManager.company.flags.fractionalHwLabCosts = 0, b.notifications.push(new Notification("Hardware lab".localize(),
        "Our hardware lab is ready.".localize(), { type: NotificationType.AutoPopup })), Tutorial.hwLabReady(), GameManager.pause(!0), UI.fadeInTransitionOverlay(function() { VisualsManager.loadStage(!0);
        VisualsManager.refreshLabCrew();
        VisualsManager.updateProjectStatusCards();
        UI.fadeOutTransitionOverlay(function() { GameManager.resume(!0) }) }));
      ghg4.ghg5("unlocked hardware lab?", { decision: 0 === a })
    }
  };
  a.unlockrnDLab = {
    id: "unlockRnDLab",
    trigger: function(a) {
      return 4 === a.currentLevel && !a.flags.rndLabUnlocked && a.staff.some(function(a) { return a.flags.designSpecialist }) &&
        (!a.flags.lastRnDQuestion || a.flags.lastRnDQuestion <= GameManager.gameTime - 2E4 * GameManager.SECONDS_PER_WEEK)
    },
    getNotification: function(a) {
      a.flags.lastRnDQuestion = GameManager.gameTime;
      var b = "We can open our own research and development lab now.".localize(),
        c = a.staff.first(function(a) { return a.flags.designSpecialist });
      a.flags.selectedStaffName = c.name;
      return new Notification({
        header: c.name,
        text: b,
        sourceId: "unlockRnDLab",
        options: ["Let's do it! (pay {0})".localize("decision action button").format(UI.getShortNumberString(25E5)),
          "Not yet".localize("decision action button")
        ]
      })
    },
    complete: function(a) {
      var b = GameManager.company;
      0 === a && (b.adjustCash(-25E5, "R&D lab".localize()), b.flags.rndLabUnlocked = !0, GameManager.company.flags.rndBudget = 0, GameManager.company.flags.fractionalRndLabCosts = 0, b.notifications.push(new Notification("R&D lab".localize(), "Our R&D  lab is ready.".localize(), { type: NotificationType.AutoPopup })), Tutorial.rndLabReady(), GameManager.pause(!0), UI.fadeInTransitionOverlay(function() {
        VisualsManager.loadStage(!0);
        VisualsManager.refreshLabCrew();
        VisualsManager.updateProjectStatusCards();
        UI.fadeOutTransitionOverlay(function() { GameManager.resume(!0) })
      }));
      ghg4.ghg5("unlocked r&d lab?", { decision: 0 === a })
    }
  };
})();
