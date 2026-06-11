(function() {
  var a = DecisionNotifications;
  a.fireEmployee = {
    id: "fireEmployee",
    trigger: function() { return !1 },
    getNotification: function(a, b) {
      if (b) return a.flags.fireEmployeeId = b.id, new Notification({
        sourceId: "fireEmployee",
        header: "Fire employee?".localize("heading"),
        text: "Are you sure you want to fire {0}?".localize("{0} staff name").format(b.name),
        options: ["Yes".localize(),
          "No".localize()
        ],
        type: NotificationType.AutoPopup
      })
    },
    complete: function(a) { 0 === a && (a = GameManager.company.staff.first(function(a) { return a.id === GameManager.company.flags.fireEmployeeId })) && (a.currentResearch && GameManager.currentResearches.remove(a.currentResearch), a.fire(), GDT.fire(GameManager, GDT.eventKeys.gameplay.staffFired, { character: a }), ghg4.ghg5("fired staff")) }
  };
  a.securityUpgrade = {
    id: "securityUpgrade1",
    isRandomEvent: !0,
    trigger: function(a) { return 2 <= a.staff.length && !a.flags.securityUpgrades },
    getNotification: function(a) {
      var b =
        a.staff.skip(1).pickRandom();
      a.flags.securityUpgradeStaffRef = b.id;
      return new Notification({
        sourceId: "securityUpgrade1",
        header: b.name,
        text: "Hi Boss! I have a knack for security and I think we could really do with some security upgrades in our office.\nI have done some research and I think with an investment of {0} we would be a lot safer than we are now.\nWhat do you say?".localize("{0} amount").format(UI.getShortNumberString(5E4)),
        options: ["Yes (invest {0})".localize("decision action button").format(UI.getShortNumberString(5E4)),
          "No".localize()
        ]
      })
    },
    complete: function(a) { var b = GameManager.company,
        c = "",
        d = b.staff.first(function(a) { return a.id === b.flags.securityUpgradeStaffRef }),
        f = 0.3;
      1 == a && (f *= -1);
      d && (d.adjustEfficiency(f), c = d.name);
      0 === a ? (a = "Thanks Boss!\nI will get right to it.".localize(), b.flags.securityUpgrades = 1, b.cash -= 5E4, b.cashLog.push({ amount: -5E4, label: "security upgrades" })) : a = "Okay, sorry that I bothered you.".localize();
      GameManager.company.activeNotifications.insertAt(0, new Notification({ header: c, text: a })) }
  };
  var f =
    function() { var a = GameManager.company; return 0.3 < a.getRandom() ? a.name : d(a.name) },
    d = function(a) { if (3 < a.length) { var b = a[3];
        a = a.replaceAt(3, a[2]);
        a = a.replaceAt(2, b) } 7 < a.length && (b = a[6], a = a.replaceAt(6, a[5]), a = a.replaceAt(5, b)); return a };
})();
