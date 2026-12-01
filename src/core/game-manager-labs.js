/**
 * Mở rộng GameManager cho dự án phòng lab: start/finish/cancel project,
 * hoàn thiện console custom, trọng số genre/audience cho console tự làm,
 * chi phí lab theo tháng và cộng dồn theo tick.
 */

import { GameManager } from "./game-manager.js";
import { runtimeGlobals } from "../runtime/compatibility.js";

(function () {
  const manager = GameManager;
  manager.MAX_RND_COST = 3e6;
  manager.RND_DECREASE_PER_SPECIALIST = 1e5;
  manager.MAX_HW_COST = 3e6;
  manager.HW_DECREASE_PER_SPECIALIST = 1e5;
  // Khởi động một dự án lab từ định nghĩa research (zone 0 = HW, 2 = R&D).
  manager.startProject = function (projectDef) {
    const targetZone = projectDef.targetZone,
      project = {};
    "custom console" === projectDef.id && $.extend(project, projectDef);
    $.extend(project, {
      id: projectDef.id,
      name: projectDef.name,
      progress: 0,
      startPoints: projectDef.pointsCost,
      remainingPoints: projectDef.pointsCost,
      iconUri: projectDef.iconUri,
      targetZone: targetZone,
      startTime: GameManager.gameTime,
    });
    0 == targetZone
      ? ((manager.currentHwProject = project), runtimeGlobals.VisualsManager.putConsoleToPedestal())
      : 2 == targetZone &&
        ((manager.currentRnDProject = project), runtimeGlobals.Tutorial.rndProjectStarted());
  };
  manager.finishProject = function (project) {
    manager.currentHwProject == project
      ? (manager.currentHwProject = null)
      : manager.currentRnDProject == project && (manager.currentRnDProject = null);
    "custom console" === project.id
      ? (manager.finishCustomConsole(project), runtimeGlobals.VisualsManager.putConsoleToPedestal())
      : runtimeGlobals.Research.bigProjects
          .first(function (item) {
            return item.id == project.id;
          })
          .complete(GameManager.company);
  };
  manager.cancelProject = function (project) {
    GameManager.currentHwProject == project &&
      ((GameManager.currentHwProject = null), runtimeGlobals.VisualsManager.putConsoleToPedestal());
    GameManager.currentRnDProject == project && (GameManager.currentRnDProject = null);
    runtimeGlobals.VisualsManager.updateProjectStatusCards();
    const definition = runtimeGlobals.Research.bigProjects.first(function (item) {
      return item.id == project.id;
    });
    definition && definition.cancel && definition.cancel(GameManager.company);
  };
  manager.canDevelopConsole = function () {
    if (manager.currentHwProject) return false;
    const company = manager.company;
    return company ? company.flags.hwLabUnlocked : false;
  };
  // Hoàn thiện console custom: tính successFactor từ tech level / chất lượng / feature,
  // ước lượng startAmount + tốc độ bán, huỷ bán các console custom cũ rồi thêm platform mới.
  manager.finishCustomConsole = function (consoleProject) {
    let tmpD, tmpK, tmpM, tmpL, tmpG, startAmount, tmpQ;

    const company = GameManager.company;
    if (company) {
      company.flags["console" + consoleProject.variation + "Used"] = true;
      ((tmpD = company.getDate(company.currentWeek / GameManager.flags.gameLengthModifier)), // tmpD pha 1: ngày phát hành
        (tmpK = 1.1), // tmpK pha 1: successFactor (khởi điểm 1.1, chỉnh dần bên dưới)
        (tmpM = company.availablePlatforms.concat(company.licencedPlatforms).max(function (platform) {
          return platform.techLevel;
        })), // tmpM pha 1: tech level cao nhất trên thị trường
        (tmpL = consoleProject.techLevel >= tmpM), // tmpL pha 1: cờ isGoodTech
        (tmpG = consoleProject.techLevel - tmpM), // tmpG pha 1: chênh lệch tech so với thị trường
        (tmpK = tmpK + tmpG / 5),
        (tmpM = consoleProject.qF), // tmpM pha 2: hệ số chất lượng qF
        (tmpG = 10 * tmpM - consoleProject.techLevel), // tmpG pha 2: chất lượng so với tech (qF×10 − tech)
        (tmpK = tmpK + (tmpG / 20).clamp(-0.2, 0.2)),
        (tmpG =
          consoleProject.features
            .map((featureId) => {
              return runtimeGlobals.Research.getAllItems().first(function (item) {
                return item.id === featureId;
              });
            })
            .filter((item) => {
              return item.category != "Graphic".localize();
            })
            .sum(function (item) {
              return item.v;
            }) / 22), // tmpG pha 3: featureFactor (tổng giá trị feature ngoài đồ hoạ / 22)
        (tmpK = 0.7 * tmpK + 0.3 * tmpG));
      1 < tmpK && (tmpK = 1 + 0.3 * (tmpK - 1)); // vượt 1 thì chỉ ăn 30% phần dư
      // startAmount: lấy theo platform cùng tầm tech có startAmount lớn nhất × successFactor.
      // tmpQ pha 1: market size lớn nhất (tuần +144) -> pha 2: tốc độ bán (/5E6 × successFactor).
      // tmpD pha 2: object platform console custom mới. tmpK pha 2: danh sách console custom cũ chưa huỷ bán.
      // tmpL pha 2: chỉ số lặp huỷ bán console cũ.
      for (
        startAmount = runtimeGlobals.Platforms.allPlatforms
          .filter((platform) => {
            return platform.techLevel <= consoleProject.techLevel;
          })
          .max(function (platform) {
            return platform.startAmount;
          }),
          startAmount = startAmount * tmpK,
          tmpQ = runtimeGlobals.Platforms.allPlatforms
            .filter((platform) => {
              return platform.techLevel <= consoleProject.techLevel;
            })
            .max(function (platform) {
              return runtimeGlobals.Platforms.getMarketSizeForWeek(
                platform,
                company.currentWeek + 144,
                company
              );
            }),
          tmpQ = (tmpQ / 5e6) * tmpK,
          tmpD = {
            id: manager.getGUID(),
            isCustom: true,
            iconUri: consoleProject.iconUri,
            name: consoleProject.name,
            company: company.name,
            published: "{0}/{1}/{2}".format(tmpD.year, tmpD.month, tmpD.week),
            developmentCosts: 0,
            genreWeightings: GameManager.getCalculatedPlatformGenreWeightings(),
            audienceWeightings: GameManager.getCalculatedPlatformAudienceWeightings(),
            techLevel: consoleProject.techLevel,
            isGoodTech: tmpL,
            featureFactor: tmpG,
            startAmount: startAmount,
            unitsSold: tmpQ,
            qF: tmpM,
            successFactor: tmpK,
            version: consoleProject.version,
          },
          tmpK = company.licencedPlatforms.filter((platform) => {
            return platform.isCustom && !platform.saleCancelled;
          }),
          tmpL = 0;
        tmpL < tmpK.length;
        tmpL++
      )
        tmpK[tmpL].saleCancelled = true;
      company.licencedPlatforms.push(tmpD);
      runtimeGlobals.Media.createConsoleStartStory(tmpD);
      runtimeGlobals.Tutorial.consoleReleased(1.4);
    }
  };
  // Cộng dồn điểm xuất hiện của một genre vào mảng trọng số theo GameGenre.getAll().
  const addGenreWeight = function (weights, genre, amount) {
    const index = runtimeGlobals.GameGenre.getIndexOf(genre);
    -1 != index && (weights[index] += amount);
  };
  // Trọng số genre cho console custom: genre hay làm nhất nhận 1, giảm dần theo hạng
  // (bảng [1, 1, 0.9, 0.8, 0.8, 0.7]); genre chưa làm giữ mặc định 0.8.
  manager.getCalculatedPlatformGenreWeightings = function () {
    let genres, weights, counts, i, tmpD;

    for (
      genres = runtimeGlobals.GameGenre.getAll(), weights = [], counts = [], i = 0;
      i < genres.length;
      i++
    )
      (weights.push(0.8), counts.push(0));
    for (tmpD = manager.company.gameLog, i = 0; i < tmpD.length; i++)
      (addGenreWeight(counts, tmpD[i].genre, 1),
        tmpD[i].secondGenre && addGenreWeight(counts, tmpD[i].secondGenre, 0.5)); // tmpD pha 1: gameLog (genre phụ chỉ tính nửa điểm)
    tmpD = [1, 1, 0.9, 0.8, 0.8, 0.7]; // tmpD pha 2: bảng trọng số theo hạng
    for (i = 0; i < counts.length; i++)
      for (
        let maxCount = counts.max(function (count) {
            return count;
          }),
          j = 0;
        j < counts.length;
        j++
      )
        if (counts[j] == maxCount) {
          weights[j] = tmpD[Math.min(i, tmpD.length - 1)];
          counts[j] = -1;
          break;
        }
    return weights;
  };
  // Trọng số audience (young/everyone/mature) cho console custom, cùng thuật toán xếp hạng.
  manager.getCalculatedPlatformAudienceWeightings = function () {
    let weights, counts, tmpD, i;

    for (
      weights = [0.8, 0.8, 0.8], counts = [0, 0, 0], tmpD = manager.company.gameLog, i = 0;
      i < tmpD.length;
      i++
    )
      counts["young" === tmpD[i].targetAudience ? 0 : "mature" === tmpD[i].targetAudience ? 2 : 1]++; // tmpD pha 1: gameLog
    tmpD = [1, 0.9, 0.8]; // tmpD pha 2: bảng trọng số theo hạng
    for (i = 0; i < tmpD.length; i++)
      for (
        let maxCount = counts.max(function (count) {
            return count;
          }),
          j = 0;
        j < counts.length;
        j++
      )
        if (counts[j] == maxCount) {
          weights[j] = tmpD[i];
          counts[j] = -1;
          break;
        }
    return weights;
  };
  // Chi phí lab mỗi tháng = maxBudget × tỉ lệ slider, làm tròn xuống bội 10k.
  // QUIRK gốc: `return zone = ...` gán đè tham số ngay trong câu return, giữ nguyên.
  manager.getLabCostPerMonth = function (zone) {
    if (!GameManager.company) return 0;
    let budgetFraction = 0,
      maxBudget = 1;
    0 === zone && GameManager.company.flags.hwLabUnlocked
      ? ((budgetFraction = GameManager.company.flags.hwBudget), (maxBudget = manager.getMaxHwBudget()))
      : 2 == zone &&
        GameManager.company.flags.rndLabUnlocked &&
        ((budgetFraction = GameManager.company.flags.rndBudget),
        (maxBudget = manager.getMaxRndBudget()));
    return (zone = 1e4 * Math.floor((maxBudget * budgetFraction) / 1e4));
  };
  // Cộng dồn chi phí lab theo thời gian thực (elapsedMs): chia chi phí tháng về ms.
  manager.calculateFractionalLabCosts = function (elapsedMs) {
    let cost;

    if (GameManager.company && 0 !== elapsedMs) {
      if (GameManager.company.flags.hwLabUnlocked) {
        cost = manager.getLabCostPerMonth(0);
        0 != cost &&
          ((cost /= 4 * GameManager.SECONDS_PER_WEEK),
          (GameManager.company.flags.fractionalHwLabCosts += (cost / 1e3) * elapsedMs));
      }
      GameManager.company.flags.rndLabUnlocked &&
        ((cost = manager.getLabCostPerMonth(2)),
        0 != cost &&
          ((cost /= 4 * GameManager.SECONDS_PER_WEEK),
          (GameManager.company.flags.fractionalRndLabCosts += (cost / 1e3) * elapsedMs)));
    }
  };
  // Tick: trừ dần chi phí lab + cập nhật thẻ dự án; console custom đạt 75% tiến độ
  // thì bắn notification "công bố console" (một lần, cờ announceQ).
  manager.addTickListener(function (tmpB) {
    // tmpB pha 1: elapsedMs của tick
    GameManager.company &&
      4 === GameManager.company.currentLevel &&
      (GameManager.company.flags.hwLabUnlocked || GameManager.company.flags.rndLabUnlocked) &&
      (manager.calculateFractionalLabCosts(tmpB),
      runtimeGlobals.VisualsManager.updateProjectStatusCards());
    // tmpB pha 2: notification công bố console (tái sử dụng tham số).
    manager.currentHwProject &&
      0.75 <= manager.currentHwProject.progress &&
      !manager.currentHwProject.announceQ &&
      "custom console" === manager.currentHwProject.id &&
      ((manager.currentHwProject.announceQ = true),
      (tmpB = runtimeGlobals.DecisionNotifications.announceConsole.getNotification(manager.company)) &&
        manager.company.notifications.push(tmpB));
  }, true);
})();
