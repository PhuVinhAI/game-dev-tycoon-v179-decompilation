/**
 * DecisionNotifications — engine sự kiện/quyết định (event có lựa chọn).
 * Các file decisions/*.js đăng ký sự kiện bằng cách gán property vào object này
 * (mỗi entry có id + date hẹn giờ hoặc trigger() điều kiện); mod thêm qua
 * mảng modNotifications. Số lần đã nổ lưu ở company.eventTriggerCounts.
 * Random event: nổ cách nhau 36-84 tuần, không lặp lại event vừa nổ.
 * Tự đăng ký làm nguồn notification với General ở cuối file.
 */

import { GameManager } from "../../../core/game-manager.js";
import { General } from "../../simulation/general.js";
import { publishRuntime } from "../../../runtime/compatibility.js";

let DecisionNotifications = {};
(function () {
  const decisions = DecisionNotifications;
  decisions.modNotifications = [];
  // Sự kiện đủ điều kiện nổ chưa? (đến ngày hẹn / trigger() đúng / chưa vượt maxTriggers)
  const canTrigger = function (event) {
      if (
        event.date &&
        Math.floor(GameManager.company.currentWeek) <
          General.getWeekFromDateString(event.date, event.ignoreGameLengthModifier)
      )
        return false;
      if (event.maxTriggers || event.date) {
        const triggeredCount = GameManager.company.eventTriggerCounts[event.id],
          maxAllowed = event.date ? 1 : event.maxTriggers;
        if (triggeredCount && triggeredCount >= maxAllowed) return false;
      }
      return event.date || (event.trigger && event.trigger(GameManager.company));
    },
    // Ghi nhận sự kiện đã nổ thêm một lần
    countTrigger = function (event) {
      const company = GameManager.company;
      company.eventTriggerCounts[event.id]
        ? company.eventTriggerCounts[event.id]++
        : (company.eventTriggerCounts[event.id] = 1);
    };
  // Lấy các notification mới tuần này (sự kiện thường trước; trống thì thử random event)
  decisions.getNewNotifications = function (company) {
    company = GameManager.company;
    let notifications = decisions
      .getAllNotificationsObjects()
      .filter((event) => {
        return !event.isRandomEvent && canTrigger(event);
      })
      .map((event) => {
        countTrigger(event);
        return event.notification ? event.notification : event.getNotification(company);
      });
    0 == notifications.length && (notifications = decisions.getRandomEvents(company));
    return notifications;
  };
  decisions.getRandomEvents = function (company) {
    const isDue =
      company.flags.nextRandomEvent && company.flags.nextRandomEvent <= GameManager.gameTime;
    // Lần đầu: hẹn random event sau 48-72 tuần (quirk gốc: không cộng gameTime hiện tại)
    company.flags.nextRandomEvent ||
      (company.flags.nextRandomEvent =
        (48 + 24 * company.getRandom()) * GameManager.SECONDS_PER_WEEK * 1e3);
    if (isDue) {
      const delayWeeks = 36 + 48 * company.getRandom();
      company.flags.nextRandomEvent =
        GameManager.gameTime + delayWeeks * GameManager.SECONDS_PER_WEEK * 1e3;
      const picked = decisions
        .getAllNotificationsObjects()
        .filter((event) => {
          return (
            event.isRandomEvent && company.flags.lastRandomEventId != event.id && canTrigger(event)
          );
        })
        .pickRandom();
      if (!picked) return [];
      company.flags.lastRandomEventId = picked.id;
      countTrigger(picked);
      return [picked.getNotification(company)];
    }
    return [];
  };
  // Gom mọi định nghĩa sự kiện: property có id trên DecisionNotifications + mod
  decisions.getAllNotificationsObjects = function () {
    let events = [],
      key;
    for (key in decisions)
      if (decisions.hasOwnProperty(key)) {
        let entry = decisions[key];
        undefined != entry.id && events.push(entry);
      }
    events.addRange(decisions.modNotifications);
    return events;
  };
  General.registerAsNotificationSource(decisions);
})();

publishRuntime({
  get DecisionNotifications() {
    return DecisionNotifications;
  },
  set DecisionNotifications(value) {
    DecisionNotifications = value;
  },
});

export { DecisionNotifications };
