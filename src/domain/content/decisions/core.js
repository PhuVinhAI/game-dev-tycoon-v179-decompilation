/**
 * DecisionNotifications — engine sự kiện/quyết định (event có lựa chọn).
 * Các file decisions/*.js đăng ký sự kiện bằng cách gán property vào object này
 * (mỗi entry có id + date hẹn giờ hoặc trigger() điều kiện); mod thêm qua
 * mảng modNotifications. Số lần đã nổ lưu ở company.eventTriggerCounts.
 * Random event: nổ cách nhau 36-84 tuần, không lặp lại event vừa nổ.
 * Tự đăng ký làm nguồn notification với General ở cuối file.
 */
var DecisionNotifications = {};
(function() {
  var decisions = DecisionNotifications;
  decisions.modNotifications = [];
  // Sự kiện đủ điều kiện nổ chưa? (đến ngày hẹn / trigger() đúng / chưa vượt maxTriggers)
  var canTrigger = function(event) { if (event.date && Math.floor(GameManager.company.currentWeek) < General.getWeekFromDateString(event.date, event.ignoreGameLengthModifier)) return !1; if (event.maxTriggers || event.date) { var triggeredCount = GameManager.company.eventTriggerCounts[event.id],
          maxAllowed = event.date ? 1 : event.maxTriggers; if (triggeredCount && triggeredCount >= maxAllowed) return !1 } return event.date || event.trigger && event.trigger(GameManager.company) },
    // Ghi nhận sự kiện đã nổ thêm một lần
    countTrigger = function(event) {
      var company = GameManager.company;
      company.eventTriggerCounts[event.id] ? company.eventTriggerCounts[event.id]++ : company.eventTriggerCounts[event.id] =
        1
    };
  // Lấy các notification mới tuần này (sự kiện thường trước; trống thì thử random event)
  decisions.getNewNotifications = function(company) { company = GameManager.company; var notifications = decisions.getAllNotificationsObjects().filter(function(event) { return !event.isRandomEvent && canTrigger(event) }).map(function(event) { countTrigger(event); return event.notification ? event.notification : event.getNotification(company) });
    0 == notifications.length && (notifications = decisions.getRandomEvents(company)); return notifications };
  decisions.getRandomEvents = function(company) {
    var isDue = company.flags.nextRandomEvent && company.flags.nextRandomEvent <= GameManager.gameTime;
    // Lần đầu: hẹn random event sau 48-72 tuần (quirk gốc: không cộng gameTime hiện tại)
    company.flags.nextRandomEvent || (company.flags.nextRandomEvent = (48 + 24 * company.getRandom()) * GameManager.SECONDS_PER_WEEK * 1E3);
    if (isDue) {
      var delayWeeks = 36 + 48 *
        company.getRandom();
      company.flags.nextRandomEvent = GameManager.gameTime + delayWeeks * GameManager.SECONDS_PER_WEEK * 1E3;
      var picked = decisions.getAllNotificationsObjects().filter(function(event) { return event.isRandomEvent && company.flags.lastRandomEventId != event.id && canTrigger(event) }).pickRandom();
      if (!picked) return [];
      company.flags.lastRandomEventId = picked.id;
      countTrigger(picked);
      return [picked.getNotification(company)]
    }
    return []
  };
  // Gom mọi định nghĩa sự kiện: property có id trên DecisionNotifications + mod
  decisions.getAllNotificationsObjects = function() { var events = [],
      key; for (key in decisions)
      if (decisions.hasOwnProperty(key)) { var entry = decisions[key];
        void 0 != entry.id && events.push(entry) } events.addRange(decisions.modNotifications); return events };
  General.registerAsNotificationSource(decisions);
})();
