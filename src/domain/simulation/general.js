/**
 * domain/simulation/general.js — "Nhạc trưởng" mô phỏng: nhịp tuần + công thức cốt lõi.
 * Định nghĩa global: General, LOGWEEKSALES (cờ dev để log doanh số tối đa mỗi tuần).
 *
 * Nhiệm vụ chính:
 * - proceedOneWeek: tick mỗi tuần — bán hàng, chi phí tháng, cổ tức (pirate mode),
 *   trend, hội chợ game (E3/convention riêng), platform ra mắt/khai tử.
 * - releaseGame/trashGame: chốt một dự án game (review + tính doanh số + hợp đồng).
 * - getD/getT/getR/getDuration: công thức sinh điểm Design/Tech/Research và thời
 *   lượng cho từng work item ("focus" = giai đoạn dev, "feature" = công nghệ).
 * - Các helper tra cứu: mission/feature, genre khả dụng, topic ngẫu nhiên theo seed,
 *   audience label/weighting, team size tối ưu, base points theo techLevel...
 *
 * QUIRK gốc (giữ nguyên, KHÔNG sửa):
 * - Tên hàm public sai chính tả: broadCastNofificationComplete (Nofification),
 *   getAudienceWeightinIndex (Weightin) — API public, giữ nguyên.
 * - getAudienceWeighting: nhánh throw tham chiếu biến KHÔNG TỒN TẠI `genre`
 *   -> audience lạ sẽ ném ReferenceError thay vì chuỗi lỗi (bug tiềm ẩn gốc,
 *   giống Platforms.getPlatformsAudienceWeighting).
 * - checkAndRemoveRetiredPlatforms: tên nói "Remove" nhưng KHÔNG xoá gì cả,
 *   chỉ đẩy notification (việc xoá nằm ở chỗ khác).
 * - getR: nhánh "feature" trả về `General.getFeature(b.id), 0` — tra cứu xong
 *   VỨT KẾT QUẢ, luôn trả 0 (feature không sinh điểm research).
 * - Nhãn cash log "MSCDPN_88" (creditCardStolen) là chuỗi thô, không localize.
 * - "use strict"; cuối file nằm NGOÀI IIFE — vô tác dụng nhưng giữ nguyên vị trí.
 */

import { GameManager } from "../../core/game-manager.js";
import { GameTrends } from "./game-trends.js";
import { GameFlags } from "../../boot/game-flags.js";
import { Notification, NotificationType } from "../models/notification.js";
import { Company } from "../models/company.js";
import { Game } from "../models/game.js";
import { GameGenre } from "../models/game-genre.js";
import { WorkstationService } from "../workstation/workstation-service.js";
import { GameState } from "../models/game-state.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let LOGWEEKSALES = false,
  General = {};
(function () {
  let getPointsForWorkItem, getFeatureBonus;

  // Mỗi tick (1/10 tuần) trừ dần đồng hồ weeksUntilFired của mọi notification.
  General.updateNotifications = function (company) {
    for (let i = 0; i < company.notifications.length; i++)
      company.notifications[i].weeksUntilFired -= 0.1;
  };
  // Tick MỖI TUẦN. weekOverride: ép chạy cho tuần chỉ định (dùng khi tua nhiều tuần).
  // Lưu ý: biến date bị tái sử dụng làm booth rồi làm chỉ số vòng lặp;
  // tmpG lần lượt là: cash trước khi bán -> lợi nhuận/cổ tức -> platform -> notification.
  General.proceedOneWeek = function (company, weekOverride) {
    let date, tmpG;

    let week = company.currentWeek;
    weekOverride && (week = weekOverride);
    if (0 < week) {
      date = company.getDate(week);
      // Tới năm 30 (x modifier) thì kết thúc cốt truyện.
      date.year > 30 * GameManager.flags.gameLengthModifier &&
        !company.flags.endGameShown &&
        (runtimeGlobals.Media.createFinishGameStories(), (company.flags.endGameShown = true));
      tmpG = company.cash;
      runtimeGlobals.Sales.processSales(company);
      // Tuần đầu mỗi tháng: trả chi phí + thu tiền SDK + thu nhập Grid.
      1 === date.week &&
        (General.payMonthlyCosts(company),
        runtimeGlobals.Sales.sellSDKs(company),
        runtimeGlobals.Sales.applyGridSales(company));
      // Pirate mode + đã bán cổ phần: chia 20% lợi nhuận tuần theo tỉ lệ cổ phần.
      company.flags.pirateMode &&
        0 < company.flags.sharesSold &&
        ((tmpG = company.cash - tmpG),
        0 < tmpG &&
          ((tmpG = (tmpG / 100) * 20 * (company.flags.sharesSold / 100)),
          (tmpG = Math.floor(tmpG)),
          company.adjustCash(-tmpG, "Dividends".localize("heading"))));
      GameTrends.updateTrends(company);
      // Hội chợ game: tháng 5 tuần 1 (từ năm 7, level 2+) mở chọn booth — hoặc dùng
      // convention riêng (booth id 4); tháng 6 tuần 2 thì diễn ra (runConference).
      // Lưu ý: date bị tái sử dụng làm booth; isCustomConference/customConference
      // được gán chồng chéo.
      1 < company.currentLevel && 5 === date.month && 1 === date.week && 7 < date.year
        ? GameFlags.CONFERENCE_DISABLED ||
          (company.flags.customConference
            ? ((date = company.booths.first(function (booth) {
                return 4 === booth.id;
              })),
              (company.conferenceStandFactor = date.standFactor),
              (company.flags.customConference = false),
              company.notifications.push(
                new Notification(
                  "News".localize("heading"),
                  "Our own game convention is taking place in 4 weeks!".localize(),
                  {
                    type: NotificationType.Others,
                    previewImage: "./images/notificationIcons/icon_notification_new_office.png",
                  }
                )
              ),
              (company.flags.isCustomConference = true),
              (company.flags.customConference = false))
            : company.notifications.push(new Notification("{BoothPicker}")))
        : 6 === date.month &&
          2 === date.week &&
          company.conferenceStandFactor &&
          !GameFlags.CONFERENCE_DISABLED &&
          General.runConference(company);
      TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.weekProceeded, { company: company });
    }
    // Platform mới phát hành đúng tuần này: thêm vào danh sách (miễn phí -> có ngay,
    // có phí licence -> chỉ "available"), báo tin + ép làm mới hợp đồng publisher.
    // QUIRK gốc: date làm chỉ số vòng lặp, tmpG làm platform rồi Notification.
    for (date = 0; date < runtimeGlobals.Platforms.allPlatforms.length; date++)
      ((tmpG = runtimeGlobals.Platforms.allPlatforms[date]),
        runtimeGlobals.Platforms.getPublishDate(tmpG) === Math.floor(week) &&
          (0 === tmpG.licencePrize
            ? company.licencedPlatforms.push(tmpG)
            : company.availablePlatforms.push(tmpG),
          0 < Math.floor(week) &&
            ((tmpG = new Notification({
              header: "Platform News".localize("heading"),
              text: "Today the new game platform {0} by {1} has been released."
                .localize()
                .format(tmpG.name, tmpG.company),
              image: runtimeGlobals.Platforms.getPlatformImage(tmpG, company.currentWeek),
              type: NotificationType.PlatformNews,
            })),
            company.notifications.push(tmpG),
            company.flags.contractspublisher &&
              (company.flags.contractspublisher.expireBy = GameManager.gameTime - 1))));
    General.checkAndRemoveRetiredPlatforms(company, company.licencedPlatforms, week);
    General.checkAndRemoveRetiredPlatforms(company, company.availablePlatforms, week);
    General.checkAndReleaseScheduledGame(company, week);
    LOGWEEKSALES && General.logMaxSalesForWeek(week);
  };
  // Đổi chuỗi ngày "năm/tháng/tuần" (1-based) thành số tuần tuyệt đối (48 tuần/năm).
  // ignoreModifier: bỏ qua gameLengthModifier. QUIRK gốc: biến week ban đầu giữ
  // mảng các phần của chuỗi rồi mới thành số tuần.
  General.getWeekFromDateString = function (dateString, ignoreModifier) {
    let week = dateString.split("/");
    if (3 != week.length) return 0;
    week = 48 * (week[0] - 1) + 4 * (week[1] - 1) + (week[2] - 1);
    if (!ignoreModifier) {
      const modifier = GameManager.flags ? GameManager.flags.gameLengthModifier : 1;
      modifier && 1 != modifier && (week = Math.round(week * modifier));
    }
    return week;
  };
  // Công cụ dev (chỉ chạy khi LOGWEEKSALES): log doanh số lý thuyết điểm 1..10
  // tại tuần cho trước. QUIRK gốc: vòng chọn platform ghi đè liên tục nên chỉ
  // giữ platform CUỐI còn market size; format "score {0}, income {2}" bỏ {1}.
  General.logMaxSalesForWeek = function (week) {
    let platformPool, i;

    GameManager.pause(true);
    const testCompany = new Company("SalesLogCompany");
    testCompany.currentWeek = week;
    const testGame = new Game(testCompany);
    testGame.topic = runtimeGlobals.Topics.topics[0];
    testGame.genre = GameGenre.Action;
    for (
      platformPool = GameManager.company.availablePlatforms.concat(
        GameManager.company.licencedPlatforms
      ),
        i = 0;
      i < platformPool.length;
      i++
    )
      0 < runtimeGlobals.Platforms.getMarketSizeForWeek(platformPool[i], week, testCompany) &&
        ((testGame.platforms = []), testGame.platforms.push(platformPool[i]));
    "Sales week {0}".format(week).log();
    for (i = 1; 11 > i; i++)
      ((testGame.score = i),
        runtimeGlobals.Sales.calculateSales(testCompany, testGame),
        "score {0}, income {2}"
          .format(testGame.score, testGame.unitsSold, testGame.totalSalesCash)
          .log());
    GameManager.resume(true);
  };
  // Báo tin platform sắp/đã rời thị trường + tổng kết game đã phát hành trên đó.
  // QUIRK gốc: KHÔNG hề xoá platform khỏi danh sách dù tên hàm nói vậy.
  General.checkAndRemoveRetiredPlatforms = function (company, platformList, week) {
    let gamesReleased, totalRevenue, gi;

    for (let i = 0; i < platformList.length; i++) {
      let platform = platformList[i];
      runtimeGlobals.Platforms.getRetireDate(platform) === Math.floor(week) + 8 &&
        company.notifications.push(
          new Notification(
            "News".localize("heading"),
            "In two months the {0} will be taken off the market!".localize().format(platform.name),
            { type: NotificationType.PlatformNews }
          )
        );
      if (runtimeGlobals.Platforms.getRetireDate(platform) === Math.floor(week)) {
        for (gamesReleased = 0, totalRevenue = 0, gi = 0; gi < company.gameLog.length; gi++) {
          let game = company.gameLog[gi];
          !game.flags.isExtensionPack &&
            0 <
              game.platforms.filter((gamePlatform) => {
                return gamePlatform.id === platform.id;
              }).length &&
            (gamesReleased++, (totalRevenue += game.revenue));
        }
        0 < gamesReleased
          ? 1 == gamesReleased
            ? company.notifications.push(
                new Notification(
                  "News".localize("heading"),
                  "{0} is no longer supported.\nYou've released {1} game for the platform and earned a total of {2}!"
                    .localize()
                    .format(
                      platform.name,
                      gamesReleased,
                      runtimeGlobals.UI.getShortNumberString(totalRevenue)
                    ),
                  { type: NotificationType.SalesReports }
                )
              )
            : company.notifications.push(
                new Notification(
                  "News".localize("heading"),
                  "{0} is no longer supported.\nYou've released {1} games for the platform and earned a total of {2}!"
                    .localize()
                    .format(
                      platform.name,
                      gamesReleased,
                      runtimeGlobals.UI.getShortNumberString(totalRevenue)
                    ),
                  { type: NotificationType.SalesReports }
                )
              )
          : company.notifications.push(
              new Notification(
                "News".localize("heading"),
                "{0} is no longer supported.".localize().format(platform.name),
                { type: NotificationType.PlatformNews }
              )
            );
      }
    }
  };
  // Diễn ra hội chợ game thường niên: số khách booth = nền 0.5% + tới 70% theo fan
  // (chuẩn 500k) + tới 30% theo chất lượng booth thuê; hạng booth tính từ tỉ lệ
  // khách (1 = kín khách); cộng hype cho game đang dev rồi báo kết quả.
  // QUIRK gốc — biến "thanh ghi" tái sử dụng: tmpB = fans -> tỉ lệ fan -> hạng booth;
  // tmpC = năm -> tổng khách; tmpL = tổng người dự hội chợ -> hype -> nội dung
  // thông báo; tmpG = khách "nền" -> đường dẫn icon.
  General.runConference = function (company) {
    let tmpB, tmpC, tmpL, tmpG, fanVisitors, standVisitors, visitorRatio;

    ((tmpB = company.fans),
      (tmpC = company.getCurrentDate().year),
      (tmpL = Math.floor(49876 + 47500 * tmpC)),
      (tmpG = Math.floor(0.005 * tmpL)),
      (tmpC = tmpG),
      (tmpB = (tmpB / 5e5).clamp(0, 1)),
      (fanVisitors = Math.floor(tmpL * tmpB * 0.7)),
      (standVisitors = Math.floor(tmpL * company.conferenceStandFactor * 0.3)),
      (tmpC = tmpC + fanVisitors + standVisitors),
      (tmpC = Math.floor(tmpC.clamp(0, tmpL))),
      (visitorRatio = tmpC / tmpL),
      (tmpB = Math.floor(Math.abs(200 * visitorRatio - 199))));
    "conference. attendees: {0}, booth visitors: {1}({2}min+{3}fans+{4}stand), booth-rank: {5}"
      .format(tmpL, tmpC, tmpG, fanVisitors, standVisitors, tmpB)
      .log();
    tmpL = Math.floor(10 + 20 * company.getRandom() + 100 * visitorRatio);
    company.currentGame &&
      ((company.currentGame.hypePoints += tmpL),
      "hype points generated for current game: {0}".format(tmpL).log());
    tmpL = "We had {0} people visiting our booth this year."
      .localize()
      .format(runtimeGlobals.UI.getLongNumberString(tmpC));
    tmpL =
      100 < tmpB
        ? tmpL +
          ("\n" +
            "We didn't make it in the top 100 booths this year. Once we gain more fans I'm sure we will!".localize())
        : 1 === tmpB || 0 === tmpB
          ? tmpL + ("\n" + "We were voted the number one booth this year! Congratulations!".localize())
          : tmpL +
            ("\n" +
              "We made it into the top 100 conference attractions this year at place {0}."
                .localize()
                .format(tmpB));
    company.notifications.push(new Notification("{GameConferenceAnimation}", "", tmpC, 0));
    tmpG = "./images/notificationIcons/icon_notification_convention.png";
    company.flags.isCustomConference &&
      ((tmpL = "Our convention had {0} visitors this year!"
        .localize()
        .format(runtimeGlobals.UI.getLongNumberString(tmpC))),
      (company.flags.isCustomConference = false),
      (tmpG = undefined));
    company.notifications.push(
      new Notification("Game Conference".localize("heading"), tmpL, "OK".localize(), {
        type: NotificationType.SalesReports,
        previewImage: tmpG,
      })
    );
  };
  // Chi phí tháng: nền 8k (x4 ở level 2-3, x8 ở level 4), giảm 20% nếu có điện
  // mặt trời, cộng toàn bộ lương nhân viên và maintenance Workstation.
  General.getMonthlyCosts = function (company) {
    const costs = General.getBaseMonthlyCosts(company);
    return costs + General.getWorkstationMonthlyMaintenance(company);
  };
  General.getBaseMonthlyCosts = function (company) {
    let costs = 8e3;
    2 === company.currentLevel || 3 === company.currentLevel
      ? (costs *= 4)
      : 4 === company.currentLevel && (costs *= 8);
    company.flags.solarPowerInstalled && (costs *= 0.8);
    for (let i = 0; i < company.staff.length; i++)
      company.staff[i].salary && (costs += company.staff[i].salary);
    return costs;
  };
  General.getWorkstationMonthlyMaintenance = function (company) {
    return "undefined" != typeof WorkstationService && WorkstationService.getMonthlyMaintenance
      ? WorkstationService.getMonthlyMaintenance(company)
      : 0;
  };
  // Trừ chi phí tháng (tính vào chi phí game đang dev nếu có) + các khoản treo:
  // thẻ tín dụng bị trộm (nhãn thô "MSCDPN_88" — quirk gốc), chi phí lab lẻ.
  General.payMonthlyCosts = function (company) {
    const baseCosts = General.getBaseMonthlyCosts(company),
      maintenanceCosts = General.getWorkstationMonthlyMaintenance(company),
      costs = baseCosts + maintenanceCosts;
    company.cash -= costs;
    company.cashLog.push({ amount: -baseCosts, label: "monthly costs".localize("heading") });
    0 < maintenanceCosts &&
      company.cashLog.push({
        amount: -maintenanceCosts,
        label: "Workstation maintenance".localize("cash log"),
      });
    company.currentGame && (company.currentGame.costs += costs);
    company.flags.creditCardStolen &&
      !company.flags.creditCardSwitched &&
      company.adjustCash(-Math.floor(company.flags.creditCardDamages / 3), "MSCDPN_88");
    4 <= company.currentLevel &&
      (company.flags.fractionalHwLabCosts &&
        (company.adjustCash(-company.flags.fractionalHwLabCosts, "Hardware lab".localize()),
        (company.flags.fractionalHwLabCosts = 0)),
      company.flags.fractionalRndLabCosts &&
        (company.adjustCash(-company.flags.fractionalRndLabCosts, "R&D lab".localize()),
        (company.flags.fractionalRndLabCosts = 0)));
  };
  // Phát hành game đang dev: chốt state, ghi công nhân viên (gamesContributed),
  // chấm điểm review + tính doanh số, mở research sau game đầu, mở contracts sau
  // 3 game, chốt hợp đồng publisher (fail nếu dưới minScore), trả nợ miniBailout.
  // "ghg141kph"/"ghgnogfc" là tên game cheat nội bộ (giữ nguyên).
  General.releaseGame = function (company) {
    const game = company.currentGame;
    TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.beforeReleaseGame, {
      company: company,
      game: game,
    });
    game.state = GameState.released;
    game.releaseWeek = Math.floor(company.currentWeek) + 1;
    for (let i = 0; i < company.staff.length; i++) {
      let staffMember = company.staff[i];
      game.flags.staffContribution.hasOwnProperty(staffMember.id) &&
        (staffMember.flags.gamesContributed || (staffMember.flags.gamesContributed = 0),
        (staffMember.flags.gamesContributed += game.getRatioWorked(staffMember)));
    }
    runtimeGlobals.Tutorial.gameReleased();
    runtimeGlobals.Reviews.reviewGame(company);
    runtimeGlobals.Sales.calculateSales(company, game);
    0 === company.gameLog.length &&
      ((company.researchEnabled = true),
      company.availableResearch.addRange(runtimeGlobals.Research.BasicItems),
      runtimeGlobals.Tutorial.firstGameFinished(game.releaseWeek - company.currentWeek + 0.4));
    company.gameLog.push(game);
    company.flags.contractsEnabled || (3 <= company.gameLog.length && GameManager.enableContracts());
    company.flags.featureResponsibility = $.extend({}, game.flags.featureResponsibility);
    company.currentGame = null;
    GameManager.currentContract &&
      "gameContract" == GameManager.currentContract.type &&
      GameManager.finishContract(!(game.score >= GameManager.currentContract.minScore));
    game.flags.miniBailoutAmount &&
      runtimeGlobals.DecisionNotifications.inDevBailout.triggerPayBack(
        game,
        game.releaseWeek - company.currentWeek
      );
    "ghg141kph" == game.title && (company.flags.ghg141 = true);
    "ghgnogfc" == game.title && (company.flags.ghgnogfc = true);
    TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.afterReleaseGame, {
      company: company,
      game: game,
    });
  };
  // Lên lịch phát hành game: lưu releasePlan, chuyển game sang trạng thái
  // publishing, giữ currentGame để tự động phát hành đúng tuần đã chọn.
  General.scheduleRelease = function (company, releasePlan) {
    const game = company.currentGame;
    if (!game) return;
    game.releasePlan = releasePlan;
    game.state = GameState.publishing;
    TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.releaseScheduled, {
      company: company,
      game: game,
      releasePlan: releasePlan,
    });
  };
  // Mỗi tuần: nếu có game đang đợi phát hành đến hạn thì chốt release.
  General.checkAndReleaseScheduledGame = function (company, week) {
    if (
      company.currentGame &&
      company.currentGame.releasePlan &&
      "scheduled" === company.currentGame.releasePlan.releaseMode &&
      Math.floor(week) >= company.currentGame.releasePlan.scheduledWeek
    ) {
      General.releaseGame(company);
    }
  };
  // Huỷ game đang dev: cho vào trashedGames, fail hợp đồng publisher nếu có,
  // kích hoạt trả nợ miniBailout ngay.
  General.trashGame = function (company) {
    const game = company.currentGame;
    company.trashedGames.push(company.currentGame);
    company.flags.featureResponsibility = $.extend({}, game.flags.featureResponsibility);
    company.currentGame = null;
    GameManager.currentContract &&
      "gameContract" == GameManager.currentContract.type &&
      GameManager.finishContract(true);
    game.flags.miniBailoutAmount &&
      runtimeGlobals.DecisionNotifications.inDevBailout.triggerPayBack(game, 0);
  };
  // Các engine part dùng được khi tạo engine mới: 3 part khởi điểm + mọi research
  // đã hoàn thành có điểm/chi phí engine > 0.
  General.getAvailableEngineParts = function (company) {
    return company.canDevelopEngine()
      ? [
          runtimeGlobals.Research.TwoDGraphicsV2,
          runtimeGlobals.Research.linearStory,
          runtimeGlobals.Research.saveGame,
        ].concat(
          runtimeGlobals.Research.getAllItems()
            .except(runtimeGlobals.Research.StartEngineParts.concat(runtimeGlobals.Research.BasicItems))
            .filter((item) => {
              return (
                0 != runtimeGlobals.Research.getEnginePoints(item) &&
                0 != runtimeGlobals.Research.getEngineCost(item) &&
                -1 != company.researchCompleted.indexOf(item)
              );
            })
        )
      : [];
  };
  General.hasEnginePart = function (engine, part) {
    return engine.parts.some((enginePart) => {
      return enginePart.id === part.id;
    });
  };
  // Hệ số theo nhân viên phụ trách feature: nền 0.5 + tới 0.6 theo chỉ số D/T,
  // +0.15 nếu là chuyên gia; quá tải làm giảm tới 75%, nhàn rỗi giảm tới 25%.
  // Người phụ trách đã nghỉ việc -> 0.7 cố định.
  // QUIRK gốc — tham số bị tái sử dụng: company -> nhân viên phụ trách;
  // mission -> độ lệch workload; statType -> giá trị chỉ số; game -> workload.
  General.getResponsibleStaffFactor = function (company, mission, statType) {
    let factor = 1,
      game = company.currentGame;
    if (
      game.flags.featureResponsibility &&
      game.flags.featureResponsibility.hasOwnProperty(mission.id)
    ) {
      const assignedStaffId = game.flags.featureResponsibility[mission.id];
      company = company.staff.first(function (staffMember) {
        return staffMember.id === assignedStaffId;
      });
      if (!company) return 0.7;
      game = General.getEffectiveWorkload(company, game);
      statType = "d" === statType ? company.designFactor : company.technologyFactor;
      factor = 0.5 + 0.5 * statType.clamp(0, 1) + 0.1 * statType;
      company.flags.expert === mission.id && (factor += 0.15 * statType);
      mission = (game / 100 - 1).clamp(-1, 1);
      factor = 0 < mission ? factor - 0.75 * factor * mission : factor - 0.25 * factor * -mission;
    }
    return factor;
  };
  // Workload hiệu dụng (%): 100% = đúng tải khi team đúng cỡ tối ưu (mỗi người
  // gánh 300/teamSize "điểm" workload).
  General.getEffectiveWorkload = function (staffMember, game) {
    const workload = staffMember.flags.workload;
    return (100 / (300 / General.getOptimalTeamSize(game))) * workload;
  };
  // (gốc: var a) Công thức điểm D/T cho 1 work item "focus": điểm nền theo
  // mission + điểm nền của game (techLevel/9), nhân hệ số D-hoặc-T của mission,
  // tỉ trọng slider, cộng bonus feature (theo hiệu suất focus), nhân hệ số nhân
  // viên phụ trách, cuối cùng nhân trọng số combo topic+genre.
  // QUIRK gốc: tham số workItem bị tái sử dụng làm tổng bonus feature.
  ((getPointsForWorkItem = function (game, workItem, statType) {
    let features, i;

    let genreWeighting = GameGenre.getGenreWeighting(
        game.topic.genreWeightings,
        game.genre,
        game.secondGenre
      ),
      mission = General.getMission(workItem.id),
      points = 0;
    if ("focus" != workItem.type) {
      if (GameFlags.ghg6) throw "separate features in workLog not implemented";
      return 0;
    }
    if ("preparation" === mission.missionType || "BugFixing" === mission.missionType)
      points = runtimeGlobals.Missions.BASE_POINTS / 2;
    else {
      points =
        runtimeGlobals.Missions.BASE_POINTS *
        runtimeGlobals.Missions.getGeneralFactor(GameManager.company, mission);
      points += General.getGameBasePoints(game) / 9;
      points *= "d" == statType ? mission.designFactor : mission.technologyFactor;
      points *= mission.percentage / (100 / 3);
      workItem = 0;
      for (
        features = game.features.filter((feature) => {
          return feature.category === mission.id;
        }),
          i = 0;
        i < features.length;
        i++
      ) {
        let bonus = getFeatureBonus(features[i], game, mission);
        bonus && !isNaN(bonus) && (workItem += bonus);
      }
      if (isNaN(workItem)) throw "invalid featureBonus value";
      workItem *=
        General.getFeatureEfficiencyFromMissionFocus(game, features, mission.percentage) / 100;
      points =
        (points + workItem) * General.getResponsibleStaffFactor(GameManager.company, mission, statType);
    }
    return points * genreWeighting;
  }),
    // (gốc: var b) Bonus điểm của 1 feature: giá trị v x bonus theo kinh nghiệm
    // x hiệu suất riêng (getEfficiency nếu có) x 0.8.
    // QUIRK gốc: tham số mission bị ghi đè ngay làm hệ số hiệu suất.
    (getFeatureBonus = function (feature, game, mission) {
      mission = 1;
      feature.getEfficiency && (mission = feature.getEfficiency(game));
      return (
        feature.v *
        runtimeGlobals.LevelCalculator.getLevelBonusFactor(feature.experience) *
        mission *
        0.8
      );
    }));
  // Hiệu suất feature theo mức focus slider: tổng giá trị feature càng lớn so
  // với % focus thì hiệu suất càng giảm (game lớn/aaa "chứa" được nhiều hơn).
  General.getFeatureEfficiencyFromMissionFocus = function (game, features, percentage) {
    let efficiency = 100;
    0 < features.length &&
      (efficiency = (
        (100 /
          (5 *
            features.sum(function (feature) {
              return feature.v;
            }) *
            ("aaa" == game.gameSize ? 0.4 : "large" == game.gameSize ? 0.7 : 1))) *
        percentage
      ).clamp(0, 100));
    return efficiency;
  };
  General.getD = function (game, workItem) {
    return getPointsForWorkItem(game, workItem, "d");
  };
  General.getT = function (game, workItem) {
    return getPointsForWorkItem(game, workItem, "t");
  };
  // Điểm Research cho 1 work item: chỉ giai đoạn dev thường (không prep/bugfix),
  // theo researchFactor của game + jitter 10%, giảm 5% luỹ thừa theo số nhân
  // viên và theo mỗi 200 điểm research đã tích. QUIRK gốc: biến mission bị tái
  // sử dụng làm chỉ số vòng lặp; nhánh "feature" tra cứu xong VỨT, trả 0.
  General.getR = function (game, workItem) {
    if ("focus" === workItem.type) {
      let mission = General.getMission(workItem.id),
        points = 0;
      if ("preparation" === mission.missionType || "BugFixing" === mission.missionType) return 0;
      points =
        runtimeGlobals.Missions.BASE_RESEARCH_POINTS * GameManager.company.currentGame.researchFactor;
      points += points * GameManager.company.getRandom() * 0.1;
      mission.percentage && (points *= mission.percentage / (100 / 3));
      points *= this.getGameSizePointsFactor(game);
      for (mission = 1; mission < GameManager.company.staff.length; mission++) points *= 0.95;
      for (mission = 0; mission < GameManager.company.researchPoints / 200; mission++) points *= 0.95;
      return points;
    }
    if ("feature" === workItem.type) return (General.getFeature(workItem.id), 0);
  };
  // Thời lượng 1 work item (ms logic): prep/bugfix cố định, giai đoạn dev theo %
  // slider, feature theo Research.getDuration — nhân hệ số cỡ game + đa nền tảng.
  // QUIRK gốc: biến duration ban đầu giữ mission/feature rồi mới thành số.
  General.getDuration = function (game, workItem) {
    let duration = 0,
      featureId = null;
    "focus" === workItem.type
      ? ((duration = General.getMission(workItem.id)),
        (duration =
          "preparation" === duration.missionType
            ? runtimeGlobals.Missions.PREP_DURATION
            : "BugFixing" === duration.missionType
              ? runtimeGlobals.Missions.FINISH_DURATION
              : undefined != duration.percentage
                ? ((3 * runtimeGlobals.Missions.BASE_DURATION) / 100) * duration.percentage
                : runtimeGlobals.Missions.BASE_DURATION))
      : "feature" === workItem.type &&
        ((featureId = workItem.id),
        (duration = General.getFeature(workItem.id)),
        (duration = runtimeGlobals.Research.getDuration(duration)));
    const synergyFactor = featureId
      ? General.getRaytracingCostFactor(game, featureId) *
        General.getDirectStorageBenefitFactor(game, featureId)
      : 1;
    return (
      duration *
      this.getGameSizeDurationFactor(game.gameSize) *
      General.getMultiPlatformDurationFactor(game) *
      synergyFactor *
      General.getPerformanceOptimizationFactor(game, featureId) *
      General.getPerformanceMultiPlatformFactor(game)
    );
  };
  General.getGameSizeDurationFactor = function (gameSize) {
    return "small" === gameSize
      ? GameFlags.SMALL_GAME_DURATION_FACTOR
      : "medium" === gameSize
        ? GameFlags.MEDIUM_GAME_DURATION_FACTOR
        : "large" === gameSize
          ? GameFlags.LARGE_GAME_DURATION_FACTOR
          : "aaa" === gameSize
            ? GameFlags.AAA_GAME_DURATION_FACTOR
            : 1;
  };
  // Hệ số thời lượng khi phát hành đa nền tảng (mỗi platform thêm ~x hệ số);
  // engine có part MultiPlatformOptimized giảm nửa phần cộng thêm.
  // skipEngineBonus: bỏ qua phần giảm đó (dùng bởi getMultiPlatformCostFactor).
  General.getMultiPlatformDurationFactor = function (game, skipEngineBonus) {
    let platforms = game.platforms,
      factor = 1,
      optimization = 1;
    game.engine &&
      undefined == skipEngineBonus &&
      game.engine.parts.first(function (part) {
        return "MultiPlatformOptimized" == part.id;
      }) &&
      (optimization = 0.5);
    for (let i = 1; i < platforms.length; i++)
      factor *= 1 + (GameFlags.MULTIPLATFORM_DURATION_FACTOR - 1) * optimization;
    return factor * General.getPerformanceMultiPlatformFactor(game);
  };
  // Hệ số chi phí đa nền tảng: như duration (không tính bonus engine ở trong)
  // rồi nhân 0.5 nếu engine có MultiPlatformOptimized.
  General.getMultiPlatformCostFactor = function (game) {
    if (1 >= game.platforms.length) return 1;
    let optimization = 1;
    game.engine &&
      game.engine.parts.first(function (part) {
        return "MultiPlatformOptimized" == part.id;
      }) &&
      (optimization = 0.5);
    return General.getMultiPlatformDurationFactor(game, true) * optimization;
  };
  // Số mission chính theo cỡ game: Small/Medium = 3 stage x 3 mission; Large/AAA/MMO = 4 stage x 3 mission.
  General.getMainMissionCountForGame = function (game) {
    return game &&
      ("large" === game.gameSize || "aaa" === game.gameSize || (game.flags && game.flags.mmo))
      ? 12
      : 9;
  };
  // Duration chuẩn của một stage (3 mission) sau khi áp hệ số cỡ game + đa nền tảng.
  // Dùng làm mẫu số timeShare trong review để so sánh thời gian đầu tư thực tế.
  General.getDevStageDurationBase = function (game) {
    return (
      3 *
      runtimeGlobals.Missions.BASE_DURATION *
      General.getGameSizeDurationFactor(game.gameSize) *
      General.getMultiPlatformDurationFactor(game)
    );
  };
  // Một số công nghệ mới là stage feature chứ không còn là part đóng gói vào engine.
  // Helper này giữ tên cũ vì đang phục vụ các synergy/buff đã tồn tại.
  General.hasEnginePart = function (game, partId, selectedFeatures) {
    if (!game) return false;
    if (
      game.engine &&
      game.engine.parts &&
      game.engine.parts.some((part) => {
        return part && partId === part.id;
      })
    )
      return true;
    if (
      game.features &&
      game.features.some((feature) => {
        return feature && partId === feature.id;
      })
    )
      return true;
    return !!(
      selectedFeatures &&
      selectedFeatures.some((feature) => {
        return feature && partId === feature.id;
      })
    );
  };
  General.getRaytracingCostFactor = function (game, featureId, selectedFeatures) {
    const isRT =
      "DirectXRaytracing" === featureId ||
      "PathTracing" === featureId ||
      "DirectXNeuralRendering" === featureId;
    if (!isRT) return 1;
    let factor = 1;
    if (General.hasEnginePart(game, "DLSS2", selectedFeatures)) factor *= 0.8;
    if (General.hasEnginePart(game, "FSR", selectedFeatures)) factor *= 0.85;
    if (General.hasEnginePart(game, "IntelXeSS", selectedFeatures)) factor *= 0.85;
    if (General.hasEnginePart(game, "ShaderExecutionReordering", selectedFeatures)) factor *= 0.9;
    if (General.hasEnginePart(game, "DLSS3FrameGeneration", selectedFeatures)) factor *= 0.9;
    if (General.hasEnginePart(game, "DLSS4MultiFrameGeneration", selectedFeatures)) factor *= 0.85;
    if (
      General.hasEnginePart(game, "CooperativeVectors", selectedFeatures) &&
      General.hasEnginePart(game, "DirectXNeuralRendering", selectedFeatures)
    )
      factor *= 0.9;
    return factor;
  };
  General.getDirectStorageBenefitFactor = function (game, featureId, selectedFeatures) {
    if (!General.hasEnginePart(game, "DirectStorage", selectedFeatures)) return 1;
    const isStreamingFeature =
      "DirectStorage" === featureId ||
      "SamplerFeedbackStreaming" === featureId ||
      "UE5WorldPartition" === featureId;
    if (!isStreamingFeature) return 1;
    let factor = 0.9;
    if (
      General.hasEnginePart(game, "UE5WorldPartition", selectedFeatures) &&
      "UE5WorldPartition" !== featureId
    )
      factor = 0.85;
    return factor;
  };
  General.getGameSizePointsFactor = function (game) {
    return "small" === game.gameSize
      ? GameFlags.SMALL_GAME_POINTS_FACTOR
      : "medium" === game.gameSize
        ? GameFlags.MEDIUM_GAME_POINTS_FACTOR
        : "large" === game.gameSize
          ? GameFlags.LARGE_GAME_POINTS_FACTOR
          : "aaa" === game.gameSize
            ? GameFlags.AAA_GAME_POINTS_FACTOR
            : 1;
  };
  // Stage 4 feature helpers: kiểm tra game đang dùng custom engine có part thuộc category Stage 4.
  General.hasStage4PartCategory = function (game, category) {
    if (!game) return false;
    const parts = (game.features || []).concat(
      game.engine && game.engine.parts ? game.engine.parts : []
    );
    return parts.some((part) => {
      return part && part.category === category;
    });
  };
  General.hasPerformanceOptimization = function (game) {
    return General.hasStage4PartCategory(game, "Performance Optimization");
  };
  General.hasQAPlaytesting = function (game) {
    return General.hasStage4PartCategory(game, "QA & Playtesting");
  };
  General.hasAccessibilityLocalization = function (game) {
    return General.hasStage4PartCategory(game, "Accessibility & Localization");
  };
  // Performance Optimization: giảm penalty chi phí/duration cho các feature hiệu năng nặng và đa nền tảng.
  General.getPerformanceOptimizationFactor = function (game, featureId) {
    if (!General.hasPerformanceOptimization(game)) return 1;
    const performanceFeatureIds = [
      "DirectXRaytracing",
      "PathTracing",
      "DirectXNeuralRendering",
      "UE5Nanite",
      "UE5Lumen",
      "DLSS2",
      "DLSS3FrameGeneration",
      "DLSS4MultiFrameGeneration",
      "FSR",
      "FSR3FrameGeneration",
      "IntelXeSS",
      "ShaderExecutionReordering",
      "CooperativeVectors",
    ];
    if (-1 != performanceFeatureIds.indexOf(featureId)) return 0.9;
    return 1;
  };
  // Performance Optimization: giảm nhẹ chi phí/duration đa nền tảng (stack với MultiPlatformOptimized).
  General.getPerformanceMultiPlatformFactor = function (game) {
    return General.hasPerformanceOptimization(game) ? 0.95 : 1;
  };
  // QA & Playtesting: giảm tốc độ sinh bug và penalty bug khi review.
  General.getQABugReductionFactor = function (game) {
    return General.hasQAPlaytesting(game) ? 0.7 : 1;
  };
  General.getQABugPenaltyFactor = function (game) {
    return General.hasQAPlaytesting(game) ? 0.7 : 1;
  };
  // QA & Playtesting: giảm nhẹ maintenance/support cho MMO.
  General.getMMOMaintenanceFactor = function (game) {
    return game && game.flags && game.flags.mmo && General.hasQAPlaytesting(game) ? 0.9 : 1;
  };
  // Accessibility & Localization: tăng nhẹ reach trên mọi platform.
  General.getAccessibilityReachFactor = function (game) {
    return General.hasAccessibilityLocalization(game) ? 1.05 : 1;
  };
  // Accessibility & Localization: giảm nhẹ penalty audience/platform fit.
  General.getAccessibilityAudienceFactor = function (game) {
    return General.hasAccessibilityLocalization(game) ? 0.95 : 1;
  };
  General.getFeature = function (featureId) {
    return runtimeGlobals.Research.getAllItems().first(function (item) {
      return item.id === featureId;
    });
  };
  General.getMission = function (missionId) {
    return runtimeGlobals.Missions.getAllMissions().first(function (mission) {
      return mission.id === missionId;
    });
  };
  // Notification vừa được người chơi đóng: áp action (cộng tiền/fan...) rồi báo
  // ngược cho nguồn sinh ra nó (decision/training...) kèm lựa chọn của người chơi.
  General.notificationShown = function (notification, choice) {
    notification.applyActions(GameManager.company);
    undefined != choice && General.broadCastNofificationComplete(notification, choice);
  };
  // (gốc: var c) Các nguồn notification đã đăng ký (DecisionNotifications, Training...).
  const notificationSources = [];
  General.registerAsNotificationSource = function (source) {
    notificationSources.push(source);
  };
  // Tìm object nguồn theo sourceId của notification rồi gọi complete(choice).
  // QUIRK gốc: tên hàm public sai chính tả (Nofification) — giữ nguyên.
  General.broadCastNofificationComplete = function (notification, choice) {
    if (notification.sourceId)
      for (let i = 0; i < notificationSources.length; i++) {
        let sourceObject = notificationSources[i].getAllNotificationsObjects().first(function (item) {
          return item.id === notification.sourceId;
        });
        if (sourceObject) {
          sourceObject.complete && sourceObject.complete(choice);
          break;
        }
      }
  };
  General.getAvailableFeaturesForConsole = function () {
    return General.getAvailableEngineParts(GameManager.company).filter((part) => {
      return part.consolePart;
    });
  };
  // Các dự án lớn (R&D/HW lab) khả dụng theo khu vực lab.
  General.getAvailableProjects = function (company, targetZone) {
    return runtimeGlobals.Research.bigProjects.filter((project) => {
      return project.targetZone == targetZone && project.canResearch(company);
    });
  };
  // Topic khả dụng theo timeline thị trường: topic tương lai chưa xuất hiện trong UI/research.
  General.getAvailableTopics = function (company) {
    return runtimeGlobals.Topics.topics.filter((topic) => {
      return runtimeGlobals.Topics.isAvailable(topic, company);
    });
  };
  // Thứ tự topic của company: xáo trộn cố định theo seed của company (mỗi save
  // một thứ tự riêng). QUIRK gốc: tham số company bị tái sử dụng làm twister;
  // mảng kết quả tạo bằng slice(0, 0) (mảng rỗng kiểu minifier); topics khai báo 2 lần.
  General.getTopicOrder = function (company) {
    let topics, ordered;

    const availableTopics = General.getAvailableTopics(company);
    if (!GameFlags.RANDOMIZE_TOPICS) return availableTopics;
    ((topics = availableTopics), (ordered = topics.slice(0, 0)), (topics = topics.slice(0)));
    for (company = new MersenneTwister(company.seed); 0 < topics.length;) {
      let index = Math.floor(company.random() * topics.length);
      ordered.push(topics[index]);
      topics.splice(index, 1);
    }
    return ordered;
  };
  // Các topic có thể nghiên cứu tiếp: theo thứ tự seed, bỏ topic đã có / đang
  // nghiên cứu, tối đa Research.TOPICS_VISIBLE mục.
  General.getTopicsAvailableForResearch = function (company) {
    let available, ordered, i;
    for (available = [], ordered = General.getTopicOrder(company), i = 0; i < ordered.length; i++) {
      let topic = ordered[i],
        alreadyOwned = -1 != company.topics.indexOf(topic),
        beingResearched =
          0 <
          GameManager.currentResearches.filter((research) => {
            return research.topicId === topic.id;
          }).length;
      alreadyOwned ||
        beingResearched ||
        (available.length < runtimeGlobals.Research.TOPICS_VISIBLE && available.push(topic));
    }
    return available;
  };
  // QUIRK gốc: tên hàm public thiếu chữ g (Weightin) — giữ nguyên.
  General.getAudienceWeightinIndex = function (audience) {
    return "young" === audience ? 0 : "everyone" === audience ? 1 : "mature" === audience ? 2 : -1;
  };
  // Lấy trọng số audience từ mảng [young, everyone, mature].
  // QUIRK gốc: throw tham chiếu biến `genre` KHÔNG TỒN TẠI -> audience lạ ném
  // ReferenceError (bug tiềm ẩn, giữ nguyên — xem header file).
  General.getAudienceWeighting = function (weightings, audience) {
    if (undefined === audience || undefined === weightings) return 1;
    if ("young" === audience) return weightings[0];
    if ("everyone" === audience) return weightings[1];
    if ("mature" === audience) return weightings[2];
    throw "unknown audience: " + genre;
  };
  // Genre khả dụng mở theo timeline thị trường, không còn phụ thuộc research Casual Games.
  General.getAvailableGenres = function (company) {
    return GameGenre.getAll().filter((genre) => {
      return GameGenre.isAvailable(genre, company);
    });
  };
  General.getGameSizeLabel = function (gameSize) {
    switch (gameSize) {
      case "aaa":
        return "AAA".localize();
      case "large":
        return "Large".localize().toLowerCase();
      case "medium":
        return "Medium".localize().toLowerCase();
      default:
        return "Small".localize().toLowerCase();
    }
  };
  General.getAudienceLabel = function (audience) {
    switch (audience) {
      case "young":
        return "Young".localize("audience category");
      case "mature":
        return "Mature".localize("audience category");
      default:
      case "everyone":
        return "Everyone".localize("audience category");
    }
  };
  General.getShortAudienceLabel = function (audience) {
    switch (audience) {
      case "young":
        return "Y".localize("target audience button content, Y as in young");
      case "mature":
        return "M".localize("target audience button content, M as in mature");
      default:
      case "everyone":
        return "E".localize("target audience button content, E as in everyone");
    }
  };
  // Cỡ team tối ưu theo cỡ game (1/3/5/6). QUIRK gốc: tham số game bị tái sử
  // dụng làm kết quả.
  General.getOptimalTeamSize = function (game) {
    switch (game.gameSize) {
      case "aaa":
        game = 6;
        break;
      case "large":
        game = 5;
        break;
      case "medium":
        game = 3;
        break;
      default:
        game = 1;
    }
    return game;
  };
  // (gốc: var f) Điểm nền của game theo techLevel 0..7 (nội suy tuyến tính giữa các mốc).
  const basePointsByTechLevel = [2, 5, 7, 10, 15, 20, 30, 40];
  // QUIRK gốc: tham số game bị tái sử dụng làm chỉ số nguyên; techLevel khai báo
  // 2 lần (giá trị -> phần lẻ).
  General.getGameBasePoints = function (game) {
    let techLevel, points;
    techLevel = game.flags.techLevel;
    techLevel || (techLevel = 0);
    game = Math.floor(techLevel);
    ((techLevel = techLevel - Math.floor(techLevel)), (points = basePointsByTechLevel[game]));
    0 != techLevel &&
      game + 1 < basePointsByTechLevel.length &&
      (points += (basePointsByTechLevel[game + 1] - points) * techLevel);
    return points;
  };
  // Ước lượng số tuần còn lại để hoàn thành game đang dev (cho UI).
  General.getApproxWeeksToCompletion = function (game) {
    const progress = GameManager.getCurrentGameProgress();
    return (
      (runtimeGlobals.Missions.BASE_DURATION *
        General.getMainMissionCountForGame(game) *
        General.getGameSizeDurationFactor(game.gameSize) *
        General.getMultiPlatformDurationFactor(game) *
        progress) /
      (1e3 * GameManager.SECONDS_PER_WEEK)
    );
  };
})();
// "use strict" này nằm NGOÀI IIFE — vô tác dụng, giữ nguyên vị trí.
("use strict");

publishRuntime({
  get LOGWEEKSALES() {
    return LOGWEEKSALES;
  },
  set LOGWEEKSALES(value) {
    LOGWEEKSALES = value;
  },
  get General() {
    return General;
  },
  set General(value) {
    General = value;
  },
});

export { LOGWEEKSALES, General };
