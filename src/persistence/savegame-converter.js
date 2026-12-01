/**
 * SavegameConverter — chuyển save qua lại giữa format desktop và format mobile
 * (bản iOS/Android lưu khác: parts theo id, weightings dạng {weights,isInit},
 * ngày dạng object {year,month,week}, buttonText là mảng, state/sex là SỐ).
 *
 * Xuất `SavegameConverter` với hai phương thức toMobileFormat và fromMobileFormat.
 *
 * CẢNH BÁO: mọi tên property (partsIds, sideNotifications, projectContractSettings,
 * iconUri…) là format save mobile — KHÔNG đổi.
 */

import { GameManager } from "../core/game-manager.js";
import { SavegameMigrator } from "./savegame-migrator.js";
import { UI } from "../presentation/ui/init.js";
import { publishRuntime } from "../runtime/compatibility.js";

let SavegameConverter = {};
(function () {
  let toMobile,
    toDateObject,
    convertPlatformsToMobile,
    convertMarketKeyPointsToMobile,
    convertNotificationToMobile,
    toIdList,
    convertGameToMobile,
    convertKnowledgeToMobile,
    toMobileWeightings,
    convertPlatformsFromMobile,
    toDesktopIconUri,
    convertMarketKeyPointsFromMobile,
    toDateString,
    isNumeric,
    characterStateNames,
    sexNames,
    gameStateNames,
    fromIdList,
    convertGameFromMobile,
    convertKnowledgeFromMobile,
    fromMobileWeightings,
    convertNotificationFromMobile;

  SavegameConverter.toMobileFormat = function (data) {
    data.version != GameManager.VERSION && (data = SavegameMigrator.migrate(data));
    return toMobile(data);
  };
  // Desktop -> mobile. Thanh ghi: tmpF = engines -> gameLog -> trashedGames -> flags -> findStaffData.
  toMobile = function (data) {
    let tmpF;

    if (data) {
      const company = data.company;
      if (company) {
        tmpF = company.engines;
        // QUIRK gốc (lặp lại ở nhiều forEach dưới): tham số index bị tái sử dụng làm biến tạm.
        tmpF &&
          tmpF.forEach((engine, index, list) => {
            if ((index = engine.parts)) ((engine.partsIds = toIdList(index)), delete engine.parts);
          });
        convertGameToMobile(company.currentGame);
        (tmpF = company.gameLog) &&
          tmpF.forEach((game, index, list) => {
            convertGameToMobile(game);
          });
        (tmpF = company.trashedGames) &&
          tmpF.forEach((game, index, list) => {
            convertGameToMobile(game);
          });
        company.engineParts && (company.engineParts = toIdList(company.engineParts));
        company.knowledge &&
          (convertKnowledgeToMobile(company.knowledge.combos),
          convertKnowledgeToMobile(company.knowledge.missionWeightings),
          convertKnowledgeToMobile(company.knowledge.platformKnowledge),
          convertKnowledgeToMobile(company.knowledge.topicKnowledge),
          convertKnowledgeToMobile(company.knowledge.trainingKnowledge));
        company.notifications &&
          company.notifications.forEach((notification, index, list) => {
            convertNotificationToMobile(notification);
          });
        company.activeNotifications &&
          company.activeNotifications.forEach((notification, index, list) => {
            convertNotificationToMobile(notification);
          });
        // sidebarNotifications (mảng) -> sideNotifications {delayed/spawned} kèm mốc thời gian fade-in.
        if (company.sidebarNotifications) {
          const lifetime = 1e3 * UI.sideBarNotificationLifeTimeInSeconds;
          company.sideNotifications = {};
          company.sideNotifications.delayedNotifications = [];
          company.sideNotifications.spawnedNotifications = [];
          company.sidebarNotifications.forEach((notification, index, list) => {
            convertNotificationToMobile(notification);
            index = {};
            index.notification = notification;
            index.timeGameAtFadeInFinish = notification.dismissTime - lifetime;
            company.sideNotifications.spawnedNotifications.push(index);
          });
          delete company.sidebarNotifications;
        }
        convertPlatformsToMobile(company.licencedPlatforms);
        convertPlatformsToMobile(company.availablePlatforms);
        // Icon console tự làm: đường dẫn desktop dài -> tên file mobile "custom{N}v{M}.png"
        // (N/M trích từ vị trí 38/40 của chuỗi đường dẫn desktop).
        data.currentHwProject &&
          "custom console" == data.currentHwProject.Id &&
          (data.currentHwProject.iconUri =
            "custom" +
            data.currentHwProject.iconUri[38] +
            "v" +
            data.currentHwProject.iconUri[40] +
            ".png");
        if ((tmpF = company.flags))
          ((tmpF.projectContractSettings = {}),
            toMobileProjectContractSettings(tmpF, "publisher"),
            toMobileProjectContractSettings(tmpF, "small"),
            toMobileProjectContractSettings(tmpF, "medium"),
            toMobileProjectContractSettings(tmpF, "large"));
      }
      data.uiSettings &&
        (tmpF = data.uiSettings.findStaffData) &&
        tmpF.tests &&
        (tmpF.tests = tmpF.tests.first());
    }
    return data;
  };
  // Gom flags["contracts" + size] vào flags.projectContractSettings.
  const toMobileProjectContractSettings = function (flags, sizeKey) {
    const key = "contracts" + sizeKey,
      settings = flags[key];
    settings && ((flags.projectContractSettings[key] = settings), delete flags[key]);
  };
  // "năm/tháng/tuần" -> {year, month, week}. QUIRK gốc: tham số bị tái sử dụng làm mảng split.
  ((toDateObject = function (dateString) {
    const result = {};
    dateString &&
      dateString.split &&
      (dateString = dateString.split("/")) &&
      3 == dateString.length &&
      ((result.year = dateString[0]), (result.month = dateString[1]), (result.week = dateString[2]));
    return result;
  }),
    (convertPlatformsToMobile = function (platforms) {
      platforms &&
        platforms.forEach((platform, index, list) => {
          platform.published && (platform.published = toDateObject(platform.published));
          platform.platformRetireDate &&
            (platform.platformRetireDate = toDateObject(platform.platformRetireDate));
          platform.marketKeyPoints && convertMarketKeyPointsToMobile(platform.marketKeyPoints);
          platform.isCustom &&
            (platform.iconUri = "custom" + platform.iconUri[38] + "v" + platform.iconUri[40] + ".png");
          platform.genreWeightings &&
            (platform.genreWeightings = toMobileWeightings(platform.genreWeightings));
          platform.audienceWeightings &&
            (platform.audienceWeightings = toMobileWeightings(platform.audienceWeightings));
        });
    }),
    (convertMarketKeyPointsToMobile = function (points) {
      points.forEach((point, index, list) => {
        point && point.date && (point.date = toDateObject(point.date));
      });
    }),
    // buttonText chuỗi -> mảng 1 phần tử (mobile luôn dùng mảng nút).
    (convertNotificationToMobile = function (notification) {
      if (notification && notification.buttonText && "string" === typeof notification.buttonText) {
        const text = notification.buttonText;
        notification.buttonText = [];
        notification.buttonText.push(text);
      }
      return notification;
    }),
    (toIdList = function (items) {
      const ids = [];
      items.forEach((item, index, list) => {
        ids.push(item.id);
      });
      return ids;
    }),
    (convertGameToMobile = function (game) {
      game && game.platforms && (game.platforms = toIdList(game.platforms));
      return game;
    }),
    (convertKnowledgeToMobile = function (entries) {
      entries &&
        entries.forEach((entry, index, list) => {
          entry.genreWeightings && (entry.genreWeightings = toMobileWeightings(entry.genreWeightings));
          entry.audienceWeightings &&
            (entry.audienceWeightings = toMobileWeightings(entry.audienceWeightings));
        });
      return entries;
    }),
    // Mảng weighting (có thể lỗ chỗ undefined) -> {weights: [...], isInit: [true...]}.
    (toMobileWeightings = function (weightings) {
      const result = {};
      weightings &&
        ((result.weights = []),
        (result.isInit = []),
        weightings.forEach((weight, index, list) => {
          result.weights.push(weight);
          result.isInit.push(true);
        }));
      return result;
    }));
  // Mobile -> desktop (chiều ngược của toMobile, kèm map số -> tên state/sex).
  // Thanh ghi: tmpC = engines -> gameLog -> trashedGames -> sideNotifications -> staff -> flags -> findStaffData.
  SavegameConverter.fromMobileFormat = function (data) {
    let tmpC;

    if (data) {
      const company = data.company;
      if (company) {
        tmpC = company.engines;
        tmpC &&
          tmpC.forEach((engine, index, list) => {
            if ((index = engine.partsIds)) ((engine.parts = fromIdList(index)), delete engine.partsIds);
          });
        convertGameFromMobile(company.currentGame);
        (tmpC = company.gameLog) &&
          tmpC.forEach((game, index, list) => {
            convertGameFromMobile(game);
          });
        (tmpC = company.trashedGames) &&
          tmpC.forEach((game, index, list) => {
            convertGameFromMobile(game);
          });
        company.engineParts && (company.engineParts = fromIdList(company.engineParts));
        company.knowledge &&
          (convertKnowledgeFromMobile(company.knowledge.combos),
          convertKnowledgeFromMobile(company.knowledge.missionWeightings),
          convertKnowledgeFromMobile(company.knowledge.platformKnowledge),
          convertKnowledgeFromMobile(company.knowledge.topicKnowledge),
          convertKnowledgeFromMobile(company.knowledge.trainingKnowledge));
        company.notifications &&
          company.notifications.forEach((notification, index, list) => {
            convertNotificationFromMobile(notification);
          });
        company.activeNotifications &&
          company.activeNotifications.forEach((notification, index, list) => {
            convertNotificationFromMobile(notification);
          });
        const lifetime = 1e3 * UI.sideBarNotificationLifeTimeInSeconds;
        company.sidebarNotifications = [];
        // QUIRK gốc: tham số index bị tái sử dụng làm notification đã convert;
        // notification bắt buộc (isMandatory) chuyển sang hàng modal.
        (tmpC = company.sideNotifications) &&
          tmpC.spawnedNotifications &&
          tmpC.spawnedNotifications.forEach((entry, index, list) => {
            index = convertNotificationFromMobile(entry.notification);
            index.isMandatory
              ? company.activeNotifications.push(index)
              : (company.sidebarNotifications.push(index),
                (entry.notification.dismissTime = entry.timeGameAtFadeInFinish + lifetime));
          });
        tmpC &&
          tmpC.delayedNotifications &&
          tmpC.delayedNotifications.forEach((notification, index, list) => {
            company.sidebarNotifications.push(convertNotificationFromMobile(notification));
            notification.dismissTime = data.gameTime + lifetime;
          });
        delete company.sideNotifications;
        (tmpC = company.staff) &&
          tmpC.forEach((staffMember, index, list) => {
            isNumeric(staffMember.sex) && (staffMember.sex = sexNames[staffMember.sex]);
            isNumeric(staffMember.state) &&
              (staffMember.state = characterStateNames[staffMember.state]);
          });
        company.hwCrew &&
          company.hwCrew.forEach((worker) => {
            worker.visualData && (worker.visualData.alpha = 1);
          });
        company.rndCrew &&
          company.rndCrew.forEach((worker) => {
            worker.visualData && (worker.visualData.alpha = 1);
          });
        convertPlatformsFromMobile(company.licencedPlatforms);
        convertPlatformsFromMobile(company.availablePlatforms);
        data.currentHwProject &&
          "custom console" == data.currentHwProject.Id &&
          (data.currentHwProject.iconUri = toDesktopIconUri(data.currentHwProject.iconUri));
        if ((tmpC = company.flags))
          (fromMobileProjectContractSettings(tmpC, "publisher"),
            fromMobileProjectContractSettings(tmpC, "small"),
            fromMobileProjectContractSettings(tmpC, "medium"),
            fromMobileProjectContractSettings(tmpC, "large"),
            tmpC.projectContractSettings && delete tmpC.projectContractSettings);
      }
      isNumeric(data.state) && (data.state = gameStateNames[data.state]);
      if (data.uiSettings && (tmpC = data.uiSettings.findStaffData)) {
        const tests = [];
        tmpC.tests && tests.push(tmpC.tests);
        tmpC.tests = tests;
      }
    }
    return data;
  };
  // Trả flags["contracts" + size] từ projectContractSettings về chỗ cũ.
  // QUIRK gốc: biến settings tái sử dụng (container -> settings của size cụ thể).
  const fromMobileProjectContractSettings = function (flags, sizeKey) {
    let key = "contracts" + sizeKey,
      settings = flags.projectContractSettings;
    settings && (settings = settings[key]) && (flags[key] = settings);
  };
  ((convertPlatformsFromMobile = function (platforms) {
    platforms &&
      platforms.forEach((platform, index, list) => {
        platform &&
          (platform.published && (platform.published = toDateString(platform.published)),
          platform.platformRetireDate &&
            (platform.platformRetireDate = toDateString(platform.platformRetireDate)),
          platform.marketKeyPoints && convertMarketKeyPointsFromMobile(platform.marketKeyPoints),
          platform.isCustom && (platform.iconUri = toDesktopIconUri(platform.iconUri)),
          platform.genreWeightings &&
            (platform.genreWeightings = fromMobileWeightings(platform.genreWeightings)),
          platform.audienceWeightings &&
            (platform.audienceWeightings = fromMobileWeightings(platform.audienceWeightings)));
      });
  }),
    // "custom{N}v{M}.png" (mobile, vị trí 6/8) -> đường dẫn icon desktop.
    (toDesktopIconUri = function (iconUri) {
      return "images/platforms/superb/CustomPlatform" + iconUri[6] + "V" + iconUri[8] + ".png";
    }),
    (convertMarketKeyPointsFromMobile = function (points) {
      points.forEach((point, index, list) => {
        point && point.date && (point.date = toDateString(point.date));
      });
    }),
    (toDateString = function (date) {
      return date.year + "/" + date.month + "/" + date.week;
    }),
    (isNumeric = function (value) {
      return null != value && undefined != value && false == isNaN(value);
    }),
    // Map số (format mobile) -> tên hằng (format desktop).
    (characterStateNames = {
      0: "Idle",
      1: "Working",
      2: "Researching",
      3: "CreateEngine",
      4: "WorkOnContract",
      5: "Training",
      6: "Vacation",
    }),
    (sexNames = { 0: "male", 1: "female" }),
    (gameStateNames = {
      0: "GameStarting",
      1: "Idle",
      2: "CreateGame",
      3: "GameDefinition",
      4: "PickWorkItems",
      5: "ExecuteWorkItems",
      6: "ReleaseGame",
    }),
    // QUIRK gốc: tham số index bị tái sử dụng làm object {id}.
    (fromIdList = function (ids) {
      const objects = [];
      ids.forEach((id, index, list) => {
        index = {};
        index.id = id;
        objects.push(index);
      });
      return objects;
    }),
    (convertGameFromMobile = function (game) {
      game && game.platforms && (game.platforms = fromIdList(game.platforms));
      return game;
    }),
    (convertKnowledgeFromMobile = function (entries) {
      entries &&
        entries.forEach((entry, index, list) => {
          entry.genreWeightings &&
            (entry.genreWeightings = fromMobileWeightings(entry.genreWeightings));
          entry.audienceWeightings &&
            (entry.audienceWeightings = fromMobileWeightings(entry.audienceWeightings));
        });
      return entries;
    }),
    // {weights, isInit} -> mảng weighting (chỉ lấy phần tử có isInit = true).
    (fromMobileWeightings = function (weightings) {
      const result = [];
      weightings &&
        weightings.weights &&
        weightings.isInit &&
        weightings.weights.forEach((weight, index, list) => {
          weightings.isInit[index] && result.push(weight);
        });
      return result;
    }),
    // buttonText mảng <=1 phần tử -> chuỗi; bảo đảm notification có id (GUID).
    (convertNotificationFromMobile = function (notification) {
      notification &&
        (notification.buttonText &&
          1 >= notification.buttonText.length &&
          (notification.buttonText = notification.buttonText[0]),
        notification.id || (notification.id = GameManager.getGUID()));
      return notification;
    }));
})();

publishRuntime({
  get SavegameConverter() {
    return SavegameConverter;
  },
  set SavegameConverter(value) {
    SavegameConverter = value;
  },
});

export { SavegameConverter };
