var DecisionNotifications = {};
(function() {
  var a = DecisionNotifications;
  a.modNotifications = [];
  var b = function(a) { if (a.date && Math.floor(GameManager.company.currentWeek) < General.getWeekFromDateString(a.date, a.ignoreGameLengthModifier)) return !1; if (a.maxTriggers || a.date) { var b = GameManager.company.eventTriggerCounts[a.id],
          c = a.date ? 1 : a.maxTriggers; if (b && b >= c) return !1 } return a.date || a.trigger && a.trigger(GameManager.company) },
    c = function(a) {
      var b = GameManager.company;
      b.eventTriggerCounts[a.id] ? b.eventTriggerCounts[a.id]++ : b.eventTriggerCounts[a.id] =
        1
    };
  a.getNewNotifications = function(l) { l = GameManager.company; var g = a.getAllNotificationsObjects().filter(function(a) { return !a.isRandomEvent && b(a) }).map(function(a) { c(a); return a.notification ? a.notification : a.getNotification(l) });
    0 == g.length && (g = a.getRandomEvents(l)); return g };
  a.getRandomEvents = function(l) {
    var g = l.flags.nextRandomEvent && l.flags.nextRandomEvent <= GameManager.gameTime;
    l.flags.nextRandomEvent || (l.flags.nextRandomEvent = (48 + 24 * l.getRandom()) * GameManager.SECONDS_PER_WEEK * 1E3);
    if (g) {
      g = 36 + 48 *
        l.getRandom();
      l.flags.nextRandomEvent = GameManager.gameTime + g * GameManager.SECONDS_PER_WEEK * 1E3;
      g = a.getAllNotificationsObjects().filter(function(a) { return a.isRandomEvent && l.flags.lastRandomEventId != a.id && b(a) }).pickRandom();
      if (!g) return [];
      l.flags.lastRandomEventId = g.id;
      c(g);
      return [g.getNotification(l)]
    }
    return []
  };
  a.getAllNotificationsObjects = function() { var b = [],
      c; for (c in a)
      if (a.hasOwnProperty(c)) { var d = a[c];
        void 0 != d.id && b.push(d) } b.addRange(a.modNotifications); return b };
  General.registerAsNotificationSource(a);
})();
