/**
 * SavegameMigrator — nâng cấp save cũ lên format hiện tại (v1 → v10) từng bước:
 *   v1→2: vá save bản preview (merge company mặc định, đổi mission "finishing"
 *          thành "BugFixing", reset bug game đang dev, cảnh báo người chơi).
 *   v2→3: hoàn tiền console project bị kẹt do bug; dọn notification
 *          Training/Research treo; chuyển notification airCon thành cờ flags.
 *   v3→4: flags.gameLengthModifier = 1 (giữ nhịp cũ cho save cũ).
 *   v4→5: bỏ notification ngoài đã nghỉ.
 *   v5→6: đổi platform "XboxSeriesX"→"XboxOne"; game.platform (đơn) →
 *          game.platforms (mảng); tặng research mới; topic "Startups"→"Business".
 *   v6→7: licencedPlatforms custom: ghg7/ghg8 → genreWeightings/audienceWeightings.
 *   v7→8: chỉ ghi lịch sử nâng cấp.
 *   v8→9: thêm Workstation theo slot vào Company.
 *   v9→10: chuẩn hoá Workstation sang Chassis + Preset bundle mặc định.
 * Mỗi bước đều ghi upgradeHistory (from/to, app-version, ngày).
 *
 * Global: `SavegameMigrator`.
 * BUG GỐC GIỮ NGUYÊN: nhánh airCon trong v2→3 gọi `isNan(...)` (sai chính tả
 * isNaN) — nếu save v2 có notification airCon1/2Callback sẽ ném ReferenceError
 * (giữ nguyên).
 */

import { GameManager } from "../core/game-manager.js";
import { Company } from "../domain/models/company.js";
import { PlatformShim } from "../core/platform-shim.js";
import { UI } from "../presentation/ui/init.js";
import { WorkstationService } from "../domain/workstation/workstation-service.js";
import { GameFlags } from "../boot/game-flags.js";
import { Research } from "../domain/content/research/items.js";
import { General } from "../domain/simulation/general.js";
import { publishRuntime } from "../runtime/compatibility.js";

let SavegameMigrator = {};
(function () {
  let recordUpgrade,
    migrateV2toV3,
    renamePlatform,
    convertGamePlatforms,
    addNewResearchItems,
    renameStartupsTopic;

  // Đường cong nội suy đa thức (kiểu Penner: time/begin/change/duration).
  // QUIRK gốc: tham số time bị tái sử dụng (chuẩn hoá rồi luỹ thừa), duration
  // bị tái sử dụng làm luỹ thừa bậc 2.
  function easePolynomial(time, begin, change, duration) {
    duration = (time /= duration) * time;
    time *= duration;
    return (
      begin + change * (-0.5 * time * duration + 3 * duration * duration + -3.5 * time + 2 * duration)
    );
  }

  // Nội suy min..max theo đường cong easeFn tại t (0..1).
  // QUIRK gốc: tham số easeFn bị tái sử dụng làm giá trị đã ease.
  function interpolate(easeFn, min, max, t) {
    easeFn = easeFn(t, 0, 1, 1);
    return min + (max - min) * easeFn;
  }
  SavegameMigrator.migrate = function (data) {
    let tmpB, tmpQ, i;

    if (GameManager.VERSION == data.version) return data;
    // Thanh ghi: tmpB = company mặc định -> chỉ số vòng lặp -> staff[0] -> danh
    // sách notification -> game/platform đang xét; tmpQ = game -> danh sách story -> gameLog.
    if (1 == data.version) {
      tmpB = new Company(data.company.name);
      tmpB.currentLevel = 1;
      data.company = $.extend(true, tmpB, data.company); // đổ field thiếu từ company mặc định vào save
      for (tmpB = 0; tmpB < data.company.gameLog.length; tmpB++)
        for (tmpQ = data.company.gameLog[tmpB], i = 0; i < tmpQ.missionLog.length; i++)
          "finishing" === tmpQ.missionLog[i] && (tmpQ.missionLog[i] = "BugFixing");
      tmpB = data.company.staff[0];
      tmpB.id = 0;
      tmpB.name = PlatformShim.getUserName();
      data.company.currentGame && (data.company.currentGame.bugs = 0);
      $.extend(data.uiSettings, UI.createDefaultUISettings());
      data.currentHwProject || (data.currentHwProject = []);
      data.currentRnDProject || (data.currentRnDProject = []);
      // currentResearch (số ít, format cũ) -> currentResearches (mảng), gán cho người chơi.
      data.currentResearches ||
        ((data.currentResearches = []),
        data.currentResearch &&
          ((data.currentResearch.staffId = data.company.staff[0].id),
          data.currentResearches.push(data.currentResearch),
          (data.currentResearch = null)));
      isNaN(data.company.cash) && (data.company.cash = 0);
      data.company.activeNotifications.insertAt(0, {
        header: "Warning".localize(),
        text: "This savegame has been imported from a preview version of Tech Industry Tycoon. You can try to continue this game but we *strongly recommend* that you start a new game. We have made many changes to the game since the first preview and you might run into issues if you continue this save game.".localize(),
      });
      recordUpgrade(data, 1, 2);
      data.version = 2;
    }
    2 == data.version && (data = migrateV2toV3(data));
    3 == data.version &&
      ((data.flags.gameLengthModifier = 1), recordUpgrade(data, 3, 4), (data.version = 4));
    4 == data.version &&
      (data.company &&
        (tmpB = data.company.activeNotifications) &&
        0 < tmpB.length &&
        "{Support" + "TechIndustryLabs}" === tmpB[0].header &&
        tmpB.splice(0, 1),
      recordUpgrade(data, 4, 5),
      (data.version = 5));
    if (5 == data.version) {
      renamePlatform(data, "XboxSeriesX", "XboxOne");
      if ((tmpB = data.company.scheduledStoriesShown))
        for (tmpQ = 0; tmpQ < tmpB.length; tmpQ++)
          "XboxSeriesX" == tmpB[tmpQ] && (tmpB[tmpQ] = "XboxOne");
      tmpQ = data.company.gameLog;
      for (tmpB = 0; tmpB < tmpQ.length; tmpB++) convertGamePlatforms(tmpQ[tmpB]);
      tmpQ = data.company.trashedGames;
      for (tmpB = 0; tmpB < tmpQ.length; tmpB++) convertGamePlatforms(tmpQ[tmpB]);
      (tmpB = data.company.currentGame) && convertGamePlatforms(tmpB);
      addNewResearchItems(data);
      renameStartupsTopic(data);
      data.company.activeNotifications.insertAt(0, {
        header: "Updated Version".localize(),
        text: "This save game has been imported from an older version of Tech Industry Tycoon. We have re-balanced the game, added new consoles, increased the story-line (runs for 35 years) and added a couple of new features. You should be able to continue this save game without issues but if you want to get the full re-worked experience, please consider starting a new game.".localize(),
      });
      recordUpgrade(data, 5, 6);
      data.version = 6;
    }
    if (6 == data.version) {
      if (data.company && data.company.licencedPlatforms)
        for (tmpB = 0; tmpB < data.company.licencedPlatforms.length; tmpB++)
          ((tmpQ = data.company.licencedPlatforms[tmpB]),
            tmpQ.isCustom &&
              ((tmpQ.genreWeightings = tmpQ.ghg7),
              delete tmpQ.ghg7,
              (tmpQ.audienceWeightings = tmpQ.ghg8),
              delete tmpQ.ghg8));
      recordUpgrade(data, 6, 7);
      data.version = 7;
    }
    7 == data.version && (recordUpgrade(data, 7, 8), (data.version = 8));
    8 == data.version &&
      (WorkstationService.migrateCompanySave(data.company),
      recordUpgrade(data, 8, 9),
      (data.version = 9));
    9 == data.version &&
      (WorkstationService.migrateCompanySave(data.company),
      recordUpgrade(data, 9, 10),
      (data.version = 10));
    if (data.version != GameManager.VERSION)
      throw "unable to load game - could not upgrade to latest file version";
    return data;
  };
  // Ghi 1 dòng lịch sử nâng cấp vào save (kèm app version + cờ debug).
  ((recordUpgrade = function (data, fromVersion, toVersion) {
    let appVersion = PlatformShim.getVersion();
    GameFlags.ghg6 && (appVersion += ";GameFlags.DEBUG");
    data.upgradeHistory || (data.upgradeHistory = []);
    data.upgradeHistory.push({
      from: fromVersion,
      to: toVersion,
      "is-win-8-version": PlatformShim.ISWIN8,
      "app-version": appVersion,
      date: new Date().toISOString(),
    });
  }),
    // v2→3. Thanh ghi: tmpF = tiền hoàn console -> danh sách notification treo
    // -> notification airCon; tmpK = hệ số chất lượng (đã ease) -> chỉ số vòng lặp.
    (migrateV2toV3 = function (data) {
      let tmpF, tmpK;

      // Console project kẹt (pointsCost = 0 do bug cũ): hoàn tiền = 10M + 100x
      // chi phí part + 1M x hệ số chất lượng, rồi xoá project.
      if (data.currentHwProject && 0 === data.currentHwProject.pointsCost) {
        tmpF =
          1e7 +
          data.currentHwProject.features.sum(function (featureId) {
            return 100 * Research.getEngineCost(General.getFeature(featureId));
          });
        ((tmpK = interpolate(easePolynomial, 1, 20, data.currentHwProject.qF)),
          (tmpK = Math.floor(tmpK)));
        tmpF += 1e6 * tmpK;
        data.company.cash += tmpF;
        data.company.cashLog.push({
          amount: tmpF,
          label: data.currentHwProject.name + " refund",
        });
        data.currentHwProject = undefined;
        data.company.activeNotifications.insertAt(0, {
          header: "Warning".localize(),
          text: "We have identified that a console project in this save game was not making any progress. This was caused by a bug in the previous version. We have fixed this bug in the version you are running now but you will need to start a new console project. The costs for the old project have been refunded.".localize(),
        });
      }
      tmpF = data.company.activeNotifications.filter((notification) => {
        return "{Training}" === notification.header || "{Research}" === notification.header;
      });
      for (tmpK = 0; tmpK < tmpF.length; tmpK++) data.company.activeNotifications.remove(tmpF[tmpK]);
      // Notification airCon đang treo -> chuyển thành cờ flags.airCon1/2 + mốc tuần.
      // BUG GỐC: isNan không tồn tại (đúng ra là isNaN) — ReferenceError nếu nhánh này chạy.
      if (
        (tmpF = data.company.activeNotifications
          .concat(data.company.notifications)
          .first(function (notification) {
            return "airCon1Callback" === notification.sourceId;
          }))
      )
        (data.company.activeNotifications.first(function (notification) {
          return "airCon1Callback" === notification.sourceId;
        })
          ? data.company.activeNotifications.remove(tmpF)
          : data.company.notifications.remove(tmpF),
          isNan(tmpF.weeksUntilFired) && (tmpF.weeksUntilFired = 0),
          (data.company.flags.airCon1 = true),
          (data.company.flags.airCon1Declined = data.company.currentWeek + tmpF.weeksUntilFired),
          (tmpF = undefined));
      else if (
        (tmpF = data.company.activeNotifications
          .concat(data.company.notifications)
          .first(function (notification) {
            return "airCon2Callback" === notification.sourceId;
          }))
      )
        (data.company.activeNotifications.first(function (notification) {
          return "airCon2Callback" === notification.sourceId;
        })
          ? data.company.activeNotifications.remove(tmpF)
          : data.company.notifications.remove(tmpF),
          isNan(tmpF.weeksUntilFired) && (tmpF.weeksUntilFired = 0),
          (data.company.flags.airCon2 = true),
          (data.company.flags.airCon2Declined = data.company.currentWeek + tmpF.weeksUntilFired),
          (tmpF = undefined));
      recordUpgrade(data, 2, 3);
      data.version = 3;
      return data;
    }),
    // Đổi tên platform trong mọi danh sách (chuỗi trần, {id}, {platform}).
    // QUIRK gốc: tham số data bị tái sử dụng làm company.
    (renamePlatform = function (data, oldName, newName) {
      data = data.company;
      const flags = data.flags,
        renameIn = function (list) {
          if (list)
            for (let i = 0; i < list.length; i++)
              list[i] &&
                (list[i] == oldName
                  ? (list[i] = newName)
                  : list[i].id == oldName
                    ? (list[i].id = newName)
                    : list[i].platform == oldName && (list[i].platform = newName));
        };
      flags && flags.contractspublisher && renameIn(flags.contractspublisher.platforms);
      renameIn(data.licencedPlatforms);
      renameIn(data.availablePlatforms);
      renameIn(data.gameLog);
    }),
    // game.platform (1 platform, format cũ) -> game.platforms ([{id}]).
    (convertGamePlatforms = function (game) {
      game.platforms = [];
      game.platforms.push({ id: game.platform });
      game.platform = undefined;
    }),
    // Tặng research mới của v6 theo số controller-research đã hoàn thành; ai cũng được mono.
    (addNewResearchItems = function (data) {
      const controllerNames = ["Mouse", "Joystick", "Controller", "Steering Wheel"],
        count = data.company.researchCompleted.count(function (item) {
          return controllerNames.first(function (name) {
            return item == name;
          });
        });
      1 <= count && data.company.researchCompleted.push(Research.GameTutorials.id);
      2 <= count && data.company.researchCompleted.push(Research.BetterUI.id);
      data.company.researchCompleted.push(Research.mono.id);
    }),
    // Topic "Startups" bị bỏ ở v6 -> thay bằng "Business" ở mọi nơi (game, topic
    // đã nghiên cứu, settings hợp đồng publisher); đã có Business thì đền 10 RP.
    // Thanh ghi: tmpB = topic Startups tìm được -> hàm đổi tên trong mảng chuỗi.
    (renameStartupsTopic = function (data) {
      data.company.gameLog.concat(data.company.trashedGames).forEach((game) => {
        "Startups" == game.topic && (game.topic = "Business");
      });
      data.company.currentGame &&
        data.company.currentGame.topic &&
        "Startups" == data.company.currentGame.topic &&
        (data.company.currentGame.topic = "Business");
      let tmpB = data.company.topics.first(function (topic) {
        return "Startups" == topic.id;
      });
      tmpB &&
        (data.company.topics.splice(data.company.topics.indexOf(tmpB), 1),
        data.company.topics.some((topic) => {
          return "Business" == topic.id;
        })
          ? (data.company.researchPoints += 10)
          : data.company.topics.push({ id: "Business" }));
      data.company.flags.contractspublisher &&
        ((tmpB = function (list) {
          if (list)
            for (let i = 0; i < list.length; i++) "Startups" == list[i] && (list[i] = "Business");
        }),
        tmpB(data.company.flags.contractspublisher.topics),
        tmpB(data.company.flags.contractspublisher.researchedTopics));
    }));
})();

publishRuntime({
  get SavegameMigrator() {
    return SavegameMigrator;
  },
  set SavegameMigrator(value) {
    SavegameMigrator = value;
  },
});

export { SavegameMigrator };
