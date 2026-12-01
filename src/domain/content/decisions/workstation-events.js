/**
 * domain/content/decisions/workstation-events.js — Sự kiện quyết định liên quan máy trạm:
 *   - workstationVendorOffer: nhà cung cấp đề xuất giảm giá part (random event).
 *   - workstationLegacyCrisis: cảnh báo phần cứng cũ gây bug (trigger-based).
 *   - workstationRepairEmergency: hỏng hóc khẩn cấp cần sửa (random event).
 *   - workstationBulkDeal: hợp đồng mua sỉ workstation (trigger-based).
 * Đăng ký vào DecisionNotifications (xem decisions/core.js).
 */

import { DecisionNotifications } from "./core.js";
import { WorkstationService } from "../../workstation/workstation-service.js";
import { Notification } from "../../models/notification.js";
import { GameManager } from "../../../core/game-manager.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  const decisions = DecisionNotifications;

  function countWorkstations(company) {
    if (!company || !company.workstations) return 0;
    let count = 0;
    for (let slot in company.workstations) if (company.workstations.hasOwnProperty(slot)) count++;
    return count;
  }

  function countLegacyWorkstations(company) {
    if (!company || !company.workstations) return 0;
    let count = 0;
    for (let slot in company.workstations)
      if (
        company.workstations.hasOwnProperty(slot) &&
        WorkstationService.hasLegacyInstalledParts(company, parseInt(slot, 10))
      )
        count++;
    return count;
  }

  function findWeakestWorkstationSlot(company) {
    let bestSlot = null,
      bestTier = 999;
    for (let slot in company.workstations)
      if (company.workstations.hasOwnProperty(slot)) {
        let workstation = company.workstations[slot];
        if (!workstation || !workstation.parts) continue;
        let totalTier = 0;
        for (let i = 0; i < WorkstationService.PART_CATEGORIES.length; i++) {
          let category = WorkstationService.PART_CATEGORIES[i],
            partIds = workstation.parts[category] || [];
          for (let j = 0; j < partIds.length; j++) {
            let part = partIds[j] ? WorkstationService.getPart(partIds[j], category) : null;
            part && (totalTier += part.tier);
          }
        }
        totalTier < bestTier && ((bestTier = totalTier), (bestSlot = parseInt(slot, 10)));
      }
    return bestSlot;
  }

  function pickVendorAndPart(company) {
    const candidates = [];
    for (let i = 0; i < WorkstationService.PART_CATEGORIES.length; i++) {
      let category = WorkstationService.PART_CATEGORIES[i],
        vendors = WorkstationService.getVendorsByCategory(category);
      for (let j = 0; j < vendors.length; j++) {
        let vendor = vendors[j],
          parts = WorkstationService.getActivePartsByVendor(company, category, vendor);
        if (2 > parts.length) continue;
        candidates.push({ vendor: vendor, category: category, parts: parts });
      }
    }
    if (!candidates.length) return null;
    const pick = candidates.pickRandom(),
      upgradePart = pick.parts.last();
    return { vendor: pick.vendor, category: pick.category, part: upgradePart };
  }

  decisions.workstationVendorOffer = {
    id: "workstationVendorOffer",
    isRandomEvent: true,
    maxTriggers: 6,
    trigger: function (company) {
      if (24 > company.currentWeek) return false;
      if (2 > countWorkstations(company)) return false;
      return !!pickVendorAndPart(company);
    },
    getNotification: function (company) {
      const offer = pickVendorAndPart(company);
      if (!offer) return null;
      const discount = 0.2 + 0.1 * company.getRandom(),
        originalCost = offer.part.cost || 0,
        discountedCost = Math.floor(originalCost * (1 - discount));
      company.flags.workstationVendorOfferData = {
        vendor: offer.vendor,
        category: offer.category,
        partId: offer.part.id,
        originalCost: originalCost,
        discountedCost: discountedCost,
      };
      return new Notification({
        sourceId: "workstationVendorOffer",
        header: offer.vendor,
        text: "Hello from {0}! We have a special limited-time offer just for you. Upgrade to our {1} at a {2}% discount — only {3} instead of {4}. This offer is only available right now!{n}Would you like to take advantage of this deal?"
          .localize("workstation vendor offer notification text")
          .format(
            offer.vendor,
            offer.part.name,
            Math.round(discount * 100),
            runtimeGlobals.UI.getShortNumberString(discountedCost),
            runtimeGlobals.UI.getShortNumberString(originalCost)
          ),
        options: [
          "Accept ({0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(discountedCost)),
          "Decline".localize("decision action button"),
        ],
      });
    },
    complete: function (choice) {
      const company = GameManager.company,
        data = company.flags.workstationVendorOfferData;
      if (0 === choice && data) {
        const part = WorkstationService.getPart(data.partId, data.category),
          slot = findWeakestWorkstationSlot(company);
        if (part && null !== slot) {
          company.adjustCash(
            -data.discountedCost,
            "Vendor offer".localize("cash log") + ": " + part.name.localize()
          );
          const workstation = WorkstationService.getWorkstation(company, slot);
          if (workstation) {
            const chassis = WorkstationService.getChassis(workstation.chassisId);
            if (part.tier <= (chassis ? chassis.tierMax : 18)) {
              const partIndex = 0,
                currentPartId =
                  workstation.parts && workstation.parts[data.category]
                    ? workstation.parts[data.category][0]
                    : null,
                currentPart = currentPartId
                  ? WorkstationService.getPart(currentPartId, data.category)
                  : null;
              if (!currentPart || part.tier > currentPart.tier) {
                workstation.parts[data.category][0] = part.id;
                workstation.partCostBasis || (workstation.partCostBasis = {});
                workstation.partCostBasis[data.category] ||
                  (workstation.partCostBasis[data.category] = []);
                workstation.partCostBasis[data.category][0] = data.discountedCost;
              }
            }
          }
          company.activeNotifications.insertAt(
            0,
            new Notification({
              header: data.vendor,
              text: "Thank you for your purchase! Your {0} has been installed."
                .localize("workstation vendor offer accepted")
                .format(part.name),
            })
          );
        }
      } else {
        company.activeNotifications.insertAt(
          0,
          new Notification({
            header: data ? data.vendor : "Vendor".localize("heading"),
            text: "No problem. Maybe next time!".localize("workstation vendor offer declined"),
          })
        );
      }
    },
  };

  decisions.workstationLegacyCrisis = {
    id: "workstationLegacyCrisis",
    maxTriggers: 1,
    trigger: function (company) {
      const total = countWorkstations(company);
      if (2 > total) return false;
      const legacy = countLegacyWorkstations(company);
      return legacy > 0 && legacy / total > 0.5;
    },
    getNotification: function (company) {
      const legacy = countLegacyWorkstations(company),
        total = countWorkstations(company);
      company.flags.workstationLegacyCrisisData = { legacyCount: legacy, totalCount: total };
      return new Notification({
        sourceId: "workstationLegacyCrisis",
        header: "Technical Alert".localize("heading"),
        text: "Your technician reports that {0} out of {1} workstations are running on discontinued hardware. This is causing increased bug rates and slower development.{n}Upgrading all legacy workstations would resolve these issues. Should we proceed?"
          .localize("workstation legacy crisis notification text")
          .format(legacy, total),
        options: [
          "Upgrade all".localize("decision action button"),
          "Not now".localize("decision action button"),
        ],
      });
    },
    complete: function (choice) {
      const company = GameManager.company,
        data = company.flags.workstationLegacyCrisisData;
      if (0 === choice) {
        let totalCost = 0,
          upgradedSlots = [];
        for (let slot in company.workstations)
          if (
            company.workstations.hasOwnProperty(slot) &&
            WorkstationService.hasLegacyInstalledParts(company, parseInt(slot, 10))
          ) {
            let quickResult = WorkstationService.canQuickUpgradeParts(company, parseInt(slot, 10));
            if (quickResult.ok) {
              WorkstationService.quickUpgradeParts(company, parseInt(slot, 10));
              totalCost += quickResult.netCost;
              upgradedSlots.push(parseInt(slot, 10));
            }
          }
        company.flags.legacyCrisisUpgraded = true;
        company.activeNotifications.insertAt(
          0,
          new Notification({
            header: "Technical Alert".localize("heading"),
            text: "{0} workstation(s) upgraded successfully for {1}. Bug rates should improve noticeably."
              .localize("workstation legacy crisis upgraded")
              .format(upgradedSlots.length, runtimeGlobals.UI.getShortNumberString(totalCost)),
          })
        );
      } else {
        company.flags.legacyCrisisPenaltyWeeks = 8;
        company.flags.legacyCrisisPenaltyStart = Math.floor(company.currentWeek);
        company.activeNotifications.insertAt(
          0,
          new Notification({
            header: "Technical Alert".localize("heading"),
            text: "Understood. Note that running legacy hardware may increase bug rates in your projects.".localize(
              "workstation legacy crisis declined"
            ),
          })
        );
      }
    },
  };

  decisions.workstationRepairEmergency = {
    id: "workstationRepairEmergency",
    isRandomEvent: true,
    maxTriggers: 2,
    trigger: function (company) {
      if (2 > countWorkstations(company)) return false;
      for (let slot in company.workstations)
        if (company.workstations.hasOwnProperty(slot)) {
          let workstation = company.workstations[slot];
          if (!workstation || !workstation.parts) continue;
          for (let i = 0; i < WorkstationService.PART_CATEGORIES.length; i++) {
            let category = WorkstationService.PART_CATEGORIES[i],
              partIds = workstation.parts[category] || [];
            for (let j = 0; j < partIds.length; j++) {
              let part = partIds[j] ? WorkstationService.getPart(partIds[j], category) : null;
              if (part && 10 <= part.tier) return true;
            }
          }
        }
      return false;
    },
    getNotification: function (company) {
      const candidates = [];
      for (let slot in company.workstations)
        if (company.workstations.hasOwnProperty(slot)) {
          let workstation = company.workstations[slot];
          if (
            !workstation ||
            !workstation.parts ||
            !WorkstationService.isSlotOccupied(company, parseInt(slot, 10))
          )
            continue;
          for (let i = 0; i < WorkstationService.PART_CATEGORIES.length; i++) {
            let category = WorkstationService.PART_CATEGORIES[i],
              partIds = workstation.parts[category] || [];
            for (let j = 0; j < partIds.length; j++) {
              let part = partIds[j] ? WorkstationService.getPart(partIds[j], category) : null;
              if (part && 10 <= part.tier)
                candidates.push({ slot: parseInt(slot, 10), category: category, part: part });
            }
          }
        }
      if (!candidates.length) return null;
      let broken = candidates.pickRandom(),
        brokenCategory = broken.category,
        brokenLabels = { cpu: "CPU", ram: "RAM module", gpu: "GPU", storage: "hard drive" },
        brokenLabel = brokenLabels[brokenCategory] || brokenCategory,
        staffMember = null;
      for (let s = 0; s < company.staff.length; s++)
        if (company.staff[s].slot === broken.slot) {
          staffMember = company.staff[s];
          break;
        }
      const staffName = staffMember ? staffMember.name : "Staff".localize("heading"),
        repairCost = Math.floor(5e4 + 15e4 * company.getRandom());
      company.flags.workstationRepairEmergencyData = {
        slot: broken.slot,
        category: brokenCategory,
        repairCost: repairCost,
        staffName: staffName,
      };
      return new Notification({
        sourceId: "workstationRepairEmergency",
        header: staffName,
        text: "Boss, my {0} just crashed and my workstation is down! I can't work like this. We need to get it repaired immediately.{n}The repair will cost {1}. Alternatively I could take a break for a couple of weeks until a replacement arrives."
          .localize("workstation repair emergency notification text")
          .format(brokenLabel, runtimeGlobals.UI.getShortNumberString(repairCost)),
        options: [
          "Repair ({0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(repairCost)),
          "Take a break".localize("decision action button"),
        ],
      });
    },
    complete: function (choice) {
      const company = GameManager.company,
        data = company.flags.workstationRepairEmergencyData;
      if (0 === choice && data) {
        company.adjustCash(-data.repairCost, "Emergency repair".localize("cash log"));
        company.activeNotifications.insertAt(
          0,
          new Notification({
            header: data.staffName,
            text: "Great, the repair team is on it. My workstation should be back up shortly. Thanks Boss!".localize(
              "workstation repair emergency accepted"
            ),
          })
        );
      } else if (data) {
        let staffMember = null;
        for (let s = 0; s < company.staff.length; s++)
          if (company.staff[s].slot === data.slot) {
            staffMember = company.staff[s];
            break;
          }
        if (staffMember) {
          staffMember.adjustEfficiency(-1);
          company.flags.workstationRepairPenaltyStaffId = staffMember.id;
          company.flags.workstationRepairPenaltyEnd = Math.floor(company.currentWeek) + 8;
        }
        company.activeNotifications.insertAt(
          0,
          new Notification({
            header: data.staffName,
            text: "Okay, I'll take a short break. Hope it doesn't set us back too much...".localize(
              "workstation repair emergency declined"
            ),
          })
        );
      }
    },
  };

  decisions.workstationBulkDeal = {
    id: "workstationBulkDeal",
    maxTriggers: 3,
    trigger: function (company) {
      if (4 > company.staff.length) return false;
      const openSlot = WorkstationService.getFirstOpenStaffSlot(company);
      if (null === openSlot) return false;
      return !WorkstationService.hasWorkstation(company, openSlot);
    },
    getNotification: function (company) {
      let slot;

      const openSlots = [],
        maxSlot = WorkstationService.getMaxStaffSlot(company);
      for (slot = 1; slot <= maxSlot; slot++)
        if (
          !WorkstationService.hasWorkstation(company, slot) &&
          !company.staff.some((member) => {
            return member.slot == slot;
          })
        )
          openSlots.push(slot);
      if (2 > openSlots.length) return null;
      const activeChassis = WorkstationService.getActiveChassis(company);
      if (!activeChassis.length) return null;
      const chosenChassis = activeChassis.pickRandom(),
        preset = WorkstationService.getDefaultPresetForChassis(chosenChassis.id),
        bundleCount = Math.min(openSlots.length, 2 + Math.floor(company.getRandom())),
        totalCost = Math.floor(chassisCostWithDiscount(chosenChassis, preset, bundleCount, 0.15));
      company.flags.workstationBulkDealData = {
        chassisId: chosenChassis.id,
        presetId: preset ? preset.id : null,
        slots: openSlots.slice(0, bundleCount),
        totalCost: totalCost,
        normalCost: chosenChassis.cost * bundleCount,
      };
      return new Notification({
        sourceId: "workstationBulkDeal",
        header: "Bulk Deal".localize("heading"),
        text: "A hardware distributor is offering a 15% discount if you purchase {0} workstations at once!{n}Normal price: {1}{n}Bundle price: {2}{n}Would you like to take the bulk deal?"
          .localize("workstation bulk deal notification text")
          .format(
            bundleCount,
            runtimeGlobals.UI.getShortNumberString(chosenChassis.cost * bundleCount),
            runtimeGlobals.UI.getShortNumberString(totalCost)
          ),
        options: [
          "Accept deal ({0})"
            .localize("decision action button")
            .format(runtimeGlobals.UI.getShortNumberString(totalCost)),
          "Buy individually".localize("decision action button"),
        ],
      });
    },
    complete: function (choice) {
      const company = GameManager.company,
        data = company.flags.workstationBulkDealData;
      if (0 === choice && data) {
        company.adjustCash(-data.totalCost, "Bulk workstation deal".localize("cash log"));
        for (let i = 0; i < data.slots.length; i++) {
          let slot = data.slots[i];
          company.workstations[slot] = WorkstationService.createWorkstation(
            slot,
            data.chassisId,
            data.presetId,
            false
          );
          company.workstations[slot].chassisCostBasis =
            WorkstationService.getChassis(data.chassisId).cost * 0.85;
        }
        company.activeNotifications.insertAt(
          0,
          new Notification({
            header: "Bulk Deal".localize("heading"),
            text: "{0} workstation(s) have been set up and are ready for new staff!"
              .localize("workstation bulk deal accepted")
              .format(data.slots.length),
          })
        );
      } else if (data) {
        company.activeNotifications.insertAt(
          0,
          new Notification({
            header: "Bulk Deal".localize("heading"),
            text: "Alright, you can always purchase workstations individually from the Workstation shop.".localize(
              "workstation bulk deal declined"
            ),
          })
        );
      }
    },
  };

  function chassisCostWithDiscount(chassis, preset, count, discountFactor) {
    return (chassis.cost || 0) * count * (1 - discountFactor);
  }
})();
