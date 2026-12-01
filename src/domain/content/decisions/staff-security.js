/**
 * domain/content/decisions/staff-security.js — Sự kiện liên quan nhân sự & an ninh văn phòng:
 *   - fireEmployee: hộp thoại xác nhận đuổi nhân viên (kích hoạt từ UI, không tự nổ).
 *   - securityUpgrade: nhân viên đề nghị nâng cấp an ninh (random event).
 * Đăng ký vào DecisionNotifications (xem decisions/core.js).
 *
 */

import { DecisionNotifications } from "./core.js";
import { Notification, NotificationType } from "../../models/notification.js";
import { GameManager } from "../../../core/game-manager.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  const decisions = DecisionNotifications;
  decisions.fireEmployee = {
    id: "fireEmployee",
    trigger: function () {
      return false;
    },
    // staffMember: nhân viên đang bị nhắm đuổi (id lưu tạm vào flags để complete() tra lại)
    getNotification: function (company, staffMember) {
      if (staffMember)
        return (
          (company.flags.fireEmployeeId = staffMember.id),
          new Notification({
            sourceId: "fireEmployee",
            header: "Fire employee?".localize("heading"),
            text: "Are you sure you want to fire {0}?"
              .localize("{0} staff name")
              .format(staffMember.name),
            options: ["Yes".localize(), "No".localize()],
            type: NotificationType.AutoPopup,
          })
        );
    },
    // Tái sử dụng biến (quirk gốc): choice (0 = Yes) -> object nhân viên tìm được
    complete: function (choice) {
      0 === choice &&
        (choice = GameManager.company.staff.first(function (member) {
          return member.id === GameManager.company.flags.fireEmployeeId;
        })) &&
        (choice.currentResearch && GameManager.currentResearches.remove(choice.currentResearch),
        choice.fire(),
        TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.staffFired, { character: choice }));
    },
  };
  decisions.securityUpgrade = {
    id: "securityUpgrade1",
    isRandomEvent: true,
    trigger: function (company) {
      return 2 <= company.staff.length && !company.flags.securityUpgrades;
    },
    getNotification: function (company) {
      const staffMember = company.staff.skip(1).pickRandom();
      company.flags.securityUpgradeStaffRef = staffMember.id;
      return new Notification({
        sourceId: "securityUpgrade1",
        header: staffMember.name,
        text: "Hi Boss! I have a knack for security and I think we could really do with some security upgrades in our office.\nI have done some research and I think with an investment of {0} we would be a lot safer than we are now.\nWhat do you say?"
          .localize("{0} amount")
          .format(runtimeGlobals.UI.getShortNumberString(5e4)),
        options: [
          "Yes (invest {0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(5e4)),
          "No".localize(),
        ],
      });
    },
    // Đồng ý: -50k, nhân viên +0.3 hiệu suất; từ chối: nhân viên -0.3 hiệu suất
    complete: function (choice) {
      let company = GameManager.company,
        replyHeader = "",
        staffMember = company.staff.first(function (member) {
          return member.id === company.flags.securityUpgradeStaffRef;
        }),
        efficiencyDelta = 0.3;
      1 == choice && (efficiencyDelta *= -1);
      staffMember && (staffMember.adjustEfficiency(efficiencyDelta), (replyHeader = staffMember.name));
      // Tái sử dụng biến (quirk gốc): choice -> chuỗi trả lời
      0 === choice
        ? ((choice = "Thanks Boss!\nI will get right to it.".localize()),
          (company.flags.securityUpgrades = 1),
          (company.cash -= 5e4),
          company.cashLog.push({ amount: -5e4, label: "security upgrades" }))
        : (choice = "Okay, sorry that I bothered you.".localize());
      GameManager.company.activeNotifications.insertAt(
        0,
        new Notification({ header: replyHeader, text: choice })
      );
    },
  };
})();
