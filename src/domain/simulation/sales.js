/**
 * domain/simulation/sales.js — Mô phỏng doanh số bán game & console.
 * Định nghĩa global: Sales.
 *
 * Luồng chính (mỗi tuần, gọi từ General.proceedOneWeek):
 * - calculateSales: tính tổng tiềm năng tuần đầu khi game ra mắt (market size
 *   từng platform x điểm review x hype x fan x DRM/piracy) -> totalSalesCash.
 * - processSales: gộp expansion pack vào game gốc rồi gọi sellGame/sellConsole
 *   cho mọi sản phẩm đang bán.
 * - sellGame/sellConsole: mỗi tuần "rút" một phần totalSalesCash còn lại thành
 *   nextSalesCash (cộng tiền tuần sau), cập nhật rank/fan/bảo trì MMO và vẽ
 *   sales card trên UI (UI.addSalesCard/updateSalesCard/removeSalesCard).
 * - spawnPirateStory/spawnDrmStory: thư người chơi gửi về than phiền (pirate mode).
 *
 * QUIRK gốc đáng chú ý (giữ nguyên):
 * - Nhiều hàm tái sử dụng THAM SỐ làm biến khác (vd sellGame dùng lại `company`
 *   làm tỉ lệ tiến độ, sellConsole dùng lại `company` làm anomaly) — chú thích tại chỗ.
 * - getMMOIncome/getConsoleIncome: phép tính đầu trong câu var bị khai báo đè
 *   ngay sau đó (kết quả vứt đi) — artifact của minifier.
 * - getSalesLengthInWeek trả về undefined với gameSize lạ (không có default).
 * - sellConsole: chuỗi "off the market" được format xong rồi VỨT ĐI (console
 *   rời thị trường không có notification).
 */

import { GameManager } from "../../core/game-manager.js";
import { GameFlags } from "../../boot/game-flags.js";
import { Notification, NotificationType } from "../models/notification.js";
import { Platforms } from "../content/platforms.js";
import { General, LOGWEEKSALES } from "./general.js";
import { ReleasePlanning } from "../content/release-planning.js";
import { GameGenre } from "../models/game-genre.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let Sales = {};
(function () {
  Sales.smallUnitPrice = 7;
  Sales.mediumUnitPrice = 11;
  Sales.largeUnitPrice = 14;
  Sales.aaaUnitPrice = 18;
  Sales.consoleUnitPrice = 50;
  // (gốc: var a) Hệ số market size theo cỡ game: small=1, medium=2, large=2.2,
  // aaa=2.5. QUIRK gốc: tham số company không được dùng.
  const getGameSizeMarketFactor = function (company, game) {
    let bonus = 0;
    switch (game.gameSize) {
      case "medium":
        bonus = 1;
        break;
      case "large":
        bonus = 1.2;
        break;
      case "aaa":
        bonus = 1.5;
        break;
      default:
        return 1;
    }
    return 1 + bonus;
  };
  Sales.MediumTargetFans = 1e5;
  Sales.LargeTargetFans = 25e4;
  Sales.AAATargetFans = 1e6;
  // Số fan "chuẩn" để cỡ game này bán tốt. QUIRK gốc: tham số company không dùng.
  Sales.getTargetFans = function (company, game) {
    switch (game.gameSize) {
      case "medium":
        return Sales.MediumTargetFans;
      case "large":
        return Sales.LargeTargetFans;
      case "aaa":
        return Sales.AAATargetFans;
      default:
        return 1;
    }
  };
  // Bảng tỉ lệ thất thoát vì crack theo (điểm-1): không DRM / DRM lỗi thời (gốc: var b)
  const basePiracyByScore = [0.95, 0.9, 0.85, 0.8, 0.75, 0.8, 0.85, 0.9, 0.9, 0.92],
    // ... khi có DRM hợp thời (gốc: var c)
    drmPiracyByScore = [0.05, 0.05, 0.05, 0.1, 0.1, 0.15, 0.2, 0.25, 0.25, 0.3],
    // Các "đời" DRM (giá trị v của feature DRM) theo từng giai đoạn game (gốc: var f)
    drmTiers = [2, 4, 6, 8, 10, 12];
  // Tính tỉ lệ thất thoát vì vi phạm bản quyền (chỉ trong pirate mode).
  // drmStrength: 0 = không DRM, 1 = DRM hợp thời, -1 = lỗi thời, 2 = vượt thời đại.
  // QUIRK gốc: biến drmFeature bị tái sử dụng (feature -> chênh lệch đời -> tỉ lệ);
  // tham số score bị ghi đè thành chỉ số bảng (0..9); hasDrm thực chất giữ
  // chính giá trị phiên bản DRM (truthy) chứ không phải boolean thuần.
  Sales.calculatePiracyPenalty = function (company, game, score) {
    let drmFeature, hasDrm, year;

    if (!company.flags.pirateMode) return null;
    ((drmFeature = game.features.first(function (feature) {
      return "DRM" == feature.category;
    })),
      (hasDrm = null != drmFeature && drmFeature.v));
    score = Math.round(score).clamp(1, 10) - 1;
    if (hasDrm) {
      ((year = company.getCurrentDate().year),
        (drmFeature =
          Math.floor(year / (5 / GameManager.flags.gameLengthModifier)).clamp(0, drmTiers.length - 1) -
          drmTiers.indexOf(drmFeature.v)));
      0 == drmFeature
        ? ((drmFeature = drmPiracyByScore[score]), (game.flags.drmStrength = 1))
        : 0 < drmFeature
          ? ((drmFeature = basePiracyByScore[score] - 0.3), (game.flags.drmStrength = -1))
          : ((drmFeature = drmPiracyByScore[score] - 0.1), (game.flags.drmStrength = 2));
    } else ((drmFeature = basePiracyByScore[score]), (game.flags.drmStrength = 0));
    0 >= game.flags.drmStrength && (drmFeature -= 0.1 * company.getRandom());
    drmFeature += 0.05 * company.getRandom() * Math.randomSign();
    drmFeature = drmFeature.clamp(0, 0.98);
    return { piracyFactor: drmFeature, hasDrm: hasDrm };
  };
  // Tính tổng tiềm năng bán hàng khi game vừa phát hành (chạy 1 lần/game).
  // LƯU Ý: hàm gốc tái sử dụng biến rất mạnh — tmpC/tmpM/tmpT/tmpR/tmpV là
  // "thanh ghi" đổi nghĩa theo giai đoạn (chú thích tại chỗ).
  Sales.calculateSales = function (company, game) {
    let quality, fanBase, tmpM, tmpT, tmpR, tmpV;

    game.flags.fansAtLaunch = company.fans;
    // tmpC = năm hiện tại (sau này: tỉ lệ hype -> kết quả piracy -> biến động fan).
    let tmpC = company.getCurrentDate().year,
      score = game.score.clamp(1, 10);
    // G782 = cờ anti-piracy: bản crack từ năm 12 có 75% cơ hội doanh số sụp đổ.
    GameFlags.G782 &&
      12 <= tmpC &&
      0.75 >= company.getRandom() &&
      ((score = 1),
      company.notifications.push(
        new Notification(
          "Sales Report",
          "Boss, it seems that while many players play our new game, they steal it by downloading a cracked version rather than buying it legally.\nIf players don't buy the games they like, we will sooner or later go bankrupt.",
          ":-(",
          3.3 + 2.8 * company.getRandom(),
          { type: NotificationType.AutoPopup }
        )
      ),
      (game.flags.noSalesEvents = true));
    // quality = điểm/10; fanBase = fan hiệu dụng (trên 1.5M chỉ tính 1/10);
    // tmpM = market size từng platform; tmpT = techLevel chuẩn (min không tính PC).
    for (
      quality = score / 10,
        fanBase = Math.min(15e5, company.fans) + Math.max(0, company.fans - 15e5) / 10,
        tmpM = [0, 0, 0],
        tmpT = 8,
        tmpR = 0;
      tmpR < game.platforms.length;
      tmpR++
    )
      "PC" != game.platforms[tmpR].id && (tmpT = Math.min(tmpT, game.platforms[tmpR].techLevel));
    for (tmpR = 0; tmpR < game.platforms.length; tmpR++) {
      tmpV = game.platforms[tmpR].techLevel;
      "PC" == game.platforms[tmpR].id && (tmpV = tmpT);
      // shareFactor: phát hành đa nền tảng thì chia thị phần (70/55-40/30%).
      let shareFactor = 1;
      0 == tmpR && 1 < game.platforms.length
        ? (shareFactor = 0.7)
        : 1 == tmpR
          ? (shareFactor = 2 == game.platforms.length ? 0.55 : 0.4)
          : 2 == tmpR && (shareFactor = 0.3);
      tmpM[tmpR] +=
        Platforms.getMarketSize(game.platforms[tmpR], company) *
        shareFactor *
        (1 / tmpV) *
        tmpT *
        getGameSizeMarketFactor(company, game);
    }
    // tmpT giờ là mảng "reach" từng platform; tmpV = tỉ lệ chuyển đổi theo điểm
    // (điểm >9 tăng phi mã); tmpR = hệ số điều chỉnh theo level/năm.
    tmpT = [0, 0, 0];
    tmpV = 0;
    tmpR = 1;
    9 >= score
      ? ((tmpV = (Math.pow(score, 3) / 100) * 0.2), 4 === company.currentLevel && (tmpR = 1.25))
      : ((tmpV = Math.pow(score, 3) / (100 - 35 * (score - 9))),
        (tmpR = 6 > tmpC ? 0.65 : 4 === company.currentLevel ? 0.35 : 0.5));
    tmpV = ((tmpV * tmpR) / 15) * 0.2 + 0.008;
    tmpV = [tmpV, tmpV, tmpV];
    for (tmpR = 0; tmpR < game.platforms.length; tmpR++)
      ((tmpV[tmpR] *=
        Platforms.getAudienceWeighting([game.platforms[tmpR]], game.targetAudience) *
        General.getAccessibilityAudienceFactor(game)),
        (tmpT[tmpR] += Math.floor(tmpM[tmpR] * tmpV[tmpR])));
    // Accessibility & Localization: tăng nhẹ sales reach trên mọi platform.
    for (tmpR = 0; tmpR < game.platforms.length; tmpR++)
      tmpT[tmpR] = Math.floor(tmpT[tmpR] * General.getAccessibilityReachFactor(game));
    // Hype: điểm đủ cao (>=5, hoặc >=8 nếu đã trả lời phỏng vấn) thì hype tăng
    // reach, ngược lại hype cao + game dở làm MẤT reach. tmpC = tỉ lệ hype (0..1).
    if (game.hypePoints)
      if (
        ((tmpC = Math.min(500, game.hypePoints) / 500),
        (tmpR = 5 <= score),
        game.flags.interviewHyped && game.flags.interviewHyped.decision && (tmpR = 8 <= score),
        tmpR)
      )
        for (tmpR = 0; tmpR < game.platforms.length; tmpR++)
          tmpT[tmpR] += Math.floor(((score - 5) / 5) * tmpM[tmpR] * tmpC * 0.05);
      else
        for (tmpR = 0; tmpR < game.platforms.length; tmpR++)
          tmpT[tmpR] -= Math.floor((score / 5) * tmpV[tmpR] * 0.25 * tmpC * tmpM[tmpR]);
    for (tmpR = 0; tmpR < game.platforms.length; tmpR++)
      tmpT[tmpR] = Math.floor(Math.min(tmpT[tmpR], tmpM[tmpR]));
    // Hợp đồng publisher: cộng phần fan còn thiếu so với chuẩn rồi x10 reach
    // (publisher lo phân phối); game tự phát hành: cộng thẳng fan hiệu dụng.
    if (game.flags.royaltyRate)
      for (
        tmpT[0] += Math.max(0, Sales.getTargetFans(company, game) - fanBase) * quality, tmpR = 0;
        tmpR < game.platforms.length;
        tmpR++
      )
        tmpT[tmpR] *= 10;
    else tmpT[0] += fanBase * quality;
    LOGWEEKSALES ||
      "market size {0}. total reach {1}. existing fans {2}"
        .format(
          tmpM.sum(function (size) {
            return size;
          }),
          tmpT.sum(function (reach) {
            return reach;
          }),
          fanBase
        )
        .log();
    // tmpM giờ là TỔNG UNIT bán được (80% theo chất lượng + 20% may rủi).
    tmpM = Math.floor(
      0.8 *
        tmpT.sum(function (reach) {
          return reach;
        }) *
        quality +
        0.2 *
          tmpT.sum(function (reach) {
            return reach;
          }) *
          company.getRandom()
    );
    // Release planning MVP: nhân tổng unit theo reach của storefront, region và timing.
    "undefined" != typeof ReleasePlanning &&
      (tmpM = Math.floor(tmpM * ReleasePlanning.calculateReleaseFactor(game, company)));
    game.unitPrice = Sales.getUnitPrice(game);
    game.flags.mmo && "aaa" === game.gameSize && (tmpM *= 1.45);
    // Pirate mode: trừ unit theo piracyFactor, ghi piracyRate (%), có thể spawn
    // thư than phiền. tmpR = unit trước khi trừ -> tỉ lệ mất; tmpC = kết quả piracy.
    // Có DRM thì quality giảm 1 bậc điểm (DRM gây khó chịu).
    company.flags.pirateMode &&
      ((tmpR = tmpM), (tmpC = Sales.calculatePiracyPenalty(company, game, score))) &&
      (0 < tmpC.piracyFactor && (game.flags.pirated = true),
      0.3 >= company.getRandom() &&
        (tmpC.hasDrm
          ? 0.2 > company.getRandom() && Sales.spawnDrmStory(company, game)
          : 0 < tmpC.piracyFactor && Sales.spawnPirateStory(company, game)),
      (tmpM -= Math.round(tmpM * tmpC.piracyFactor)),
      (tmpR = Math.roundToDecimals(100 - (100 / tmpR) * tmpM, 2)),
      (game.flags.piracyRate = tmpR),
      tmpC.hasDrm && (quality = (score - 1).clamp(1, 10) / 10));
    // tmpC giờ là MỤC TIÊU biến động fan: điểm >=7 cộng % fan hiện có; điểm >=5
    // cộng theo unit bán; điểm thấp thì MẤT fan theo chất lượng.
    tmpC = 0;
    7 <= score &&
      !game.flags.sequelsTooClose &&
      (tmpC += 0.05 * fanBase + 0.05 * fanBase * company.getRandom());
    tmpC =
      5 <= score && !game.flags.sequelsTooClose
        ? game.flags.royaltyRate && 0 >= Sales.getTargetFans(company, game) - fanBase
          ? tmpC + Math.floor((0.005 * tmpM * quality + 0.005 * tmpM * company.getRandom()) / 10)
          : tmpC + Math.floor(0.005 * tmpM * quality + 0.005 * tmpM * company.getRandom())
        : -company.fans * (1 - quality) * 0.25 * company.getRandom();
    // QUIRK gốc: score bị TÁI SỬ DỤNG làm tổng tiền bán (unit x đơn giá).
    score = tmpM * game.unitPrice;
    LOGWEEKSALES || "units sold: {0}, sales: {1}$, fanMod{2}".format(tmpM, score, tmpC).log();
    game.totalSalesCash || (game.totalSalesCash = 0);
    game.totalSalesCash += score;
    game.fansChangeTarget = tmpC;
    game.initialSalesRank = Sales.getInitialSalesRank(company, game);
    game.topSalesRank = game.initialSalesRank;
    TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.salesCalculated, {
      company: company,
      game: game,
    });
  };
  // (gốc: var d) Chọn câu chào mở đầu thư. QUIRK gốc: tham số game không dùng.
  const pickGreeting = function (company, game) {
      return [
        "Hey {0},".localize("email greeting, where {0} is company name").format(company.name),
        "Hi there,".localize("email greeting"),
        "Greetings,".localize("email greeting"),
        "Dear developers,".localize("email greeting"),
        "Hello {0},".localize("email greeting, where {0} is CEO name").format(company.staff[0].name),
      ].pickRandom();
    },
    // (gốc: var k) Chọn câu "tôi thích game {0}". QUIRK gốc: tham số company không dùng.
    pickGameLikedText = function (company, game) {
      return [
        "I quite liked {0}".localize("{0} is game name, continues with piracy fragment 2"),
        "I really enjoyed your game {0}".localize("{0} is game name, continues with piracy fragment 2"),
        "{0} is really interesting".localize("{0} is game name, continues with piracy fragment 2"),
        "{0} is awesome".localize("{0} is game name, continues with piracy fragment 2"),
      ]
        .pickRandom()
        .format(game.title);
    };
  // Thư người chơi thú nhận đã crack game (pirate mode): ghép chào + khen +
  // chê (lý do nguỵ biện) + "nên tôi đã ăn cắp nó" + câu phụ + tên + PS.
  Sales.spawnPirateStory = function (company, game) {
    let message, likedText, year, complaint, stealPhrases;

    // QUIRK gốc: message ban đầu giữ lời chào, cuối cùng mới là cả bức thư.
    ((message = pickGreeting(company, game)),
      (likedText = pickGameLikedText(company, game)),
      (year = company.getCurrentDate().year),
      (complaint = [
        "but I've played more interesting {0} games before"
          .localize("piracy fragment 2 - continue with piracy fragment 3, {0} is genre name")
          .format(game.genre.name),
        "but other {0} are more innovative"
          .localize("piracy fragment 2 - continue with piracy fragment 3, {0} is genre name")
          .format(game.genre.name),
        "but I've only played {0} hours of it"
          .localize("piracy fragment 2 - continue with piracy fragment 3")
          .format(Math.floor(12 + 300 * company.getRandom())),
        "but I hated the ending".localize("piracy fragment 2 - continue with piracy fragment 3"),
        "but it really needs more features".localize(
          "piracy fragment 2 - continue with piracy fragment 3"
        ),
        "but it needs more depth".localize("piracy fragment 2 - continue with piracy fragment 3"),
        "but it could use more polish".localize("piracy fragment 2 - continue with piracy fragment 3"),
        "but it's not as good as other games".localize(
          "piracy fragment 2 - continue with piracy fragment 3"
        ),
        "but other games are better".localize("piracy fragment 2 - continue with piracy fragment 3"),
        "but I think it's too expensive".localize(
          "piracy fragment 2 - continue with piracy fragment 3"
        ),
        "but I think it needs to be at least 30% cheaper".localize(
          "piracy fragment 2 - continue with piracy fragment 3"
        ),
        "but I don't like you".localize("piracy fragment 2 - continue with piracy fragment 3"),
        "but I think parts of it should work differently".localize(
          "piracy fragment 2 - continue with piracy fragment 3"
        ),
      ]));
    1 < company.staff.length &&
      complaint.push(
        "but I don't like that {0} works for you"
          .localize("piracy fragment 2 - continue with piracy fragment 3")
          .format(company.staff.skip(1).pickRandom().name)
      );
    15 <= year &&
      (complaint.push(
        "but I'm saving up for this new graphics card".localize(
          "piracy fragment 2 - continue with piracy fragment 3"
        )
      ),
      complaint.push(
        "but I think it's not really AAA quality".localize(
          "piracy fragment 2 - continue with piracy fragment 3"
        )
      ),
      complaint.push(
        "but it isn't AAA quality".localize("piracy fragment 2 - continue with piracy fragment 3")
      ));
    // QUIRK gốc: complaint khai báo lại trong cùng scope (mảng -> câu đã chọn).
    ((complaint = complaint.pickRandom()),
      (stealPhrases = [
        "so I stole it.".localize("piracy fragment 3"),
        "so I pirated it.".localize("piracy fragment 3"),
        "so I think you don't deserve my money.".localize("piracy fragment 3"),
      ]));
    14 <= year &&
      (stealPhrases.push(
        "so I downloaded your game from a gamez website.".localize("piracy fragment 3")
      ),
      20 <= year && stealPhrases.push("so I used a torrent.".localize("piracy fragment 3")));
    // QUIRK gốc: year bị tái sử dụng làm câu chốt; stealPhrases thành câu phụ.
    year = stealPhrases.pickRandom();
    stealPhrases = "";
    0.5 > company.getRandom() &&
      (stealPhrases = [
        "Anyway, just make better games, okay?".localize(),
        "Anyway, you really should release more updates for it.".localize(),
        "Looking forward to the sequel.".localize(),
        "You should give the game away for free.".localize(),
        "But hey, I've told my friends of the game so that's free publicity for you!".localize(),
      ].pickRandom());
    const senderName =
        0.9 > company.getRandom()
          ? runtimeGlobals.UI.getRandomMaleFirstName()
          : runtimeGlobals.UI.getRandomFemaleFirstName(),
      psPool = ["PS: I want to work in the games industry. Do you have a job for me?".localize()];
    company.isLaterOrEqualThan(18, 9, 1) && psPool.push("- Sent from my iPhone.".localize());
    let psText = "";
    0.2 > company.getRandom() && (psText = "\n\n" + psPool.pickRandom());
    message = "{0}\n{1} {2} {3}\n{4}\n{5}{6}".format(
      message,
      likedText,
      complaint,
      year,
      stealPhrases,
      senderName,
      psText
    );
    company.notifications.push(
      new Notification("Mail".localize("header"), message, null, 2.5 + 7 * company.getRandom())
    );
  };
  // Thư than phiền về DRM (chỉ với DRM đời cũ, v <= 6): khen game nhưng chê
  // copy protection gây phiền.
  Sales.spawnDrmStory = function (company, game) {
    let message, likedText, complaintText, closingText, senderName;

    // QUIRK gốc: message ban đầu là feature DRM (để kiểm tra đời), sau khai báo
    // lại thành lời chào rồi thành cả bức thư.
    message = game.features.first(function (feature) {
      return "DRM" == feature.category;
    });
    if (message && 6 >= message.v) {
      ((message = pickGreeting(company, game)),
        (likedText = pickGameLikedText(company, game)),
        (complaintText = [
          "but your use of copy protection makes the game really slow.".localize("piracy fragment"),
          "but the included copy protection software is really inconvenient.".localize(
            "piracy fragment"
          ),
          "but the game stopped working saying that it wasn't a genuine copy! I swear I bought it and I'm very unhappy about this.".localize(
            "piracy fragment"
          ),
          "but the copy protection in that game constantly crashes my system.".localize(
            "piracy fragment"
          ),
          "but I hate how inconvenient the copy protection is.".localize("piracy fragment"),
        ].pickRandom()),
        (closingText = [
          "Can you please not use it in the future?".localize(),
          "A friend of mine pirated the game and he doesn't have any issues! This isn't fair!".localize(),
          "Thanks for your understanding.".localize(),
          "Please don't punish your fans for piracy!".localize(),
          "I will never buy anything from your company again!".localize(),
          "I will make sure to warn all of my friends about this.".localize(),
        ].pickRandom()),
        (senderName =
          0.5 > company.getRandom()
            ? runtimeGlobals.UI.getRandomMaleFirstName()
            : runtimeGlobals.UI.getRandomFemaleFirstName()),
        (message = "{0}\n{1} {2}\n{3}\n{4}".format(
          message,
          likedText,
          complaintText,
          closingText,
          senderName
        )));
      company.notifications.push(
        new Notification("Mail".localize("header"), message, null, 2.5 + 7 * company.getRandom())
      );
    }
  };
  // Hạng ban đầu trên bảng xếp hạng bán chạy: điểm 10 -> #1, 9 -> ~#5...,
  // dưới 5 -> không vào bảng (-1), cộng nhiễu ngẫu nhiên ±50%.
  // QUIRK gốc: kết quả GameGenre.getGenreWeighting bị vứt; biến score được
  // khai báo lại thành độ nhiễu (variation).
  Sales.getInitialSalesRank = function (company, game) {
    let score, rank;

    score = Math.floor(game.score);
    GameGenre.getGenreWeighting(game.topic.genreWeightings, game.genre, game.secondGenre);
    let baseRank = -1;
    if (10 === score) baseRank = 1;
    else if (9 === score) baseRank = 5;
    else if (8 === score) baseRank = 10;
    else if (7 === score) baseRank = 20;
    else if (6 === score) baseRank = 40;
    else if (5 === score) baseRank = 60;
    else return -1;
    ((score = baseRank * company.getRandom()),
      (score = score + 0.5 * baseRank * company.getRandom() * Math.randomSign()),
      (rank = Math.floor(baseRank + score)));
    if (100 < rank) return -1;
    0 >= rank && (rank = 1);
    LOGWEEKSALES ||
      "rank = {0} ({1}(initial)+{2}(variation))".format(rank, baseRank, Math.floor(score)).log();
    return rank;
  };
  // Số tuần bán hàng theo cỡ game. QUIRK gốc: cỡ lạ -> undefined (không default).
  Sales.getSalesLengthInWeek = function (game) {
    if ("small" === game.gameSize) return 10;
    if ("medium" === game.gameSize) return 15;
    if ("large" === game.gameSize) return 20;
    if ("aaa" === game.gameSize) return 25;
  };
  Sales.getUnitPrice = function (game) {
    return "medium" === game.gameSize
      ? Sales.mediumUnitPrice
      : "large" === game.gameSize
        ? Sales.largeUnitPrice
        : "aaa" === game.gameSize
          ? Sales.aaaUnitPrice
          : Sales.smallUnitPrice;
  };
  // Thu nhập tuần của game MMO: % phần "chưa bán" theo cỡ game, đồng thời TỰ
  // TĂNG totalSalesCash (MMO bán mãi không hết); sàn 10k/tuần.
  // QUIRK gốc: phép tính đầu bị khai báo đè (income = ... rồi income = 1 ngay);
  // khi chạm sàn 10k thì totalSalesCash bị cộng THÊM lần nữa.
  Sales.getMMOIncome = function (company, game) {
    let income;
    ((income = game.totalSalesCash - game.currentSalesCash), (income = 1));
    "medium" === game.gameSize
      ? (income = 0.75)
      : "large" === game.gameSize
        ? (income = 0.65)
        : "aaa" === game.gameSize && (income = 0.5);
    income =
      (game.totalSalesCash - game.currentSalesCash) *
      (0.05 * company.getRandom() * income + 0.05 * income);
    game.totalSalesCash += income / 2;
    1e4 > income && ((income = 1e4), (game.totalSalesCash += income));
    return income;
  };
  // Thu nhập tuần của game thường: rút ~20-40% phần còn lại (game lớn rút chậm
  // hơn); cuối vòng đời (<10% còn lại) rút nhanh ~40-80%; còn rất ít (<1%) thì
  // trả NGUYÊN phần còn lại (bán hết).
  Sales.getIncome = function (company, game) {
    let income = game.totalSalesCash - game.currentSalesCash,
      sizeFactor = 1;
    "medium" === game.gameSize
      ? (sizeFactor = 0.75)
      : "large" === game.gameSize
        ? (sizeFactor = 0.65)
        : "aaa" === game.gameSize && (sizeFactor = 0.5);
    (game.totalSalesCash - game.currentSalesCash) / game.totalSalesCash < 0.1 * sizeFactor
      ? (game.totalSalesCash - game.currentSalesCash) / game.totalSalesCash > 0.01 * sizeFactor &&
        (income =
          (game.totalSalesCash - game.currentSalesCash) *
          (0.4 * company.getRandom() * sizeFactor + 0.4 * sizeFactor))
      : (income =
          (game.totalSalesCash - game.currentSalesCash) *
          (0.2 * company.getRandom() * sizeFactor + 0.2 * sizeFactor));
    return income;
  };
  // Các game đang bán (đã phát hành, chưa hết hàng, không phải expansion pack).
  Sales.getGamesToSell = function (company) {
    const week = Math.floor(company.currentWeek);
    return company.gameLog.filter((game) => {
      return week > game.releaseWeek && !game.soldOut && !game.flags.isExtensionPack;
    });
  };
  // Các console tự sản xuất đang bán.
  Sales.getConsolesToSell = function (company) {
    const week = Math.floor(company.currentWeek);
    return company.licencedPlatforms.filter((platform) => {
      return (
        true === platform.isCustom &&
        week > General.getWeekFromDateString(platform.published) &&
        !platform.soldOut
      );
    });
  };
  // Tick bán hàng mỗi tuần: gộp expansion pack vào game gốc (cộng dồn doanh số,
  // pack tự "soldOut"; mồ côi thì bỏ cờ isExtensionPack), rồi bán game + console.
  // QUIRK gốc: biến items được tái sử dụng cho 3 danh sách liên tiếp.
  Sales.processSales = function (company) {
    let week, items, i, count;

    for (
      week = Math.floor(company.currentWeek),
        items = company.gameLog.filter((game) => {
          return week > game.releaseWeek && !game.soldOut && true === game.flags.isExtensionPack;
        }),
        i = 0,
        count = items.length;
      i < count;
      i++
    ) {
      let pack = items[i],
        parentGame = company.getGameById(pack.sequelTo);
      parentGame
        ? ((parentGame.fansChangeTarget += pack.fansChangeTarget),
          (parentGame.initialSalesRank = pack.initialSalesRank),
          (parentGame.packReleaseWeek = pack.releaseWeek),
          (parentGame.totalSalesCash += Math.floor(
            0.1 * parentGame.totalSalesCash + pack.totalSalesCash
          )),
          (parentGame.confAmount = pack.totalSalesCash),
          (pack.soldOut = true))
        : (pack.flags.isExtensionPack = false);
    }
    items = Sales.getGamesToSell(company);
    i = 0;
    for (count = items.length; i < count; i++) Sales.sellGame(company, items[i], week);
    items = Sales.getConsolesToSell(company);
    i = 0;
    for (count = items.length; i < count; i++) Sales.sellConsole(company, items[i], week);
  };
  // Bán 1 game trong 1 tuần: (1) hiện thực hoá nextSalesCash tuần trước thành
  // tiền/fan/rank; (2) tính nextSalesCash tuần sau + cập nhật sales card UI;
  // (3) hết hàng thì gỡ card + notification "off the market".
  // LƯU Ý quirk gốc: tmpF/tmpK/tmpM là biến đa dụng; THAM SỐ company bị tái sử
  // dụng làm tỉ lệ tiến độ bán, tham số week bị tái sử dụng làm rank mới.
  Sales.sellGame = function (company, game, week) {
    let tmpF, tmpK, tmpM;

    game.unitsSold || (game.unitsSold = 0);
    game.revenue || (game.revenue = 0);
    game.flags.saleCancelled && (game.totalSalesCash = game.currentSalesCash);
    const salesWeeks = Sales.getSalesLengthInWeek(game);
    if (game.nextSalesCash) {
      game.currentSalesRank = game.nextSalesRank;
      game.fansChanged += game.nextfansChange;
      // Hợp đồng publisher: nextSalesCash là tiền royalty -> chia royaltyRate để
      // ra doanh số gộp (currentSalesCash theo dõi doanh số gộp).
      game.flags.royaltyRate
        ? ((game.currentSalesCash += game.nextSalesCash / game.flags.royaltyRate),
          (game.unitsSold += Math.floor(game.nextSalesCash / game.flags.royaltyRate / game.unitPrice)))
        : ((game.currentSalesCash += game.nextSalesCash),
          (game.unitsSold += Math.floor(game.nextSalesCash / game.unitPrice)));
      0 != game.nextSalesCash &&
        (company.adjustCash(game.nextSalesCash, "{0} sales".localize().format(game.title)),
        (game.revenue += Math.floor(game.nextSalesCash)));
      game.nextMaintenance &&
        0 != game.nextMaintenance &&
        (company.adjustCash(-game.nextMaintenance, "{0} maintenance".localize().format(game.title)),
        (game.costs += Math.floor(game.nextMaintenance)));
      game.flags.mmo && (game.flags.isProfitable = game.nextSalesCash >= game.nextMaintenance);
      // tmpF = số fan thay đổi; tmpK = nội dung/notification "có fan đầu tiên".
      if (0 != game.nextfansChange) {
        tmpF = Math.floor(game.nextfansChange);
        if (0 === company.fans && 0 < tmpF) {
          ((tmpK = "{0} was so successful that we now have {1} fans!"
            .localize()
            .format(game.title, runtimeGlobals.UI.getLongNumberString(tmpF))),
            (tmpK = new Notification({
              header: "Fans".localize("heading"),
              text: tmpK,
              type: NotificationType.CompanyMilestones,
              weeksUntilFired: 0.2,
            })));
          company.notifications.push(tmpK);
        }
        company.adjustFans(tmpF);
      }
      // Tuần bán đầu tiên: notification "first week" (2 game đầu hoặc vào top 10).
      // tmpK = nội dung -> Notification; tmpF = rank hiện tại.
      if (game.firstSales) {
        if (2 > company.gameLog.length || 10 <= game.rank)
          ((tmpK = "{0} sold {1} units in its first week on the market."
            .localize()
            .format(game.title, runtimeGlobals.UI.getLongNumberString(game.unitsSold))),
            (tmpF = game.currentSalesRank),
            0 < tmpF && (tmpK += "\n" + "We made it in the charts at #{0}!".localize().format(tmpF)),
            (tmpK = new Notification({
              header: "First week of sales!".localize(),
              text: tmpK,
              type: NotificationType.CompanyMilestones,
            })),
            company.notifications.push(tmpK),
            runtimeGlobals.Tutorial.firstSales());
        game.flags.mmo && runtimeGlobals.Tutorial.mmoOnSale();
      }
      game.nextfansChange = undefined;
      game.nextSalesCash = undefined;
    }
    // Còn hàng để bán (hoặc MMO chưa huỷ) -> tính tuần kế tiếp.
    if (game.totalSalesCash > game.currentSalesCash || (game.flags.mmo && !game.flags.saleCancelled)) {
      // tmpF giờ là cờ "tuần đầu tiên"; tmpK = tiền thưởng/phạt từ sales event
      // (anomaly: 30% tổng); tmpM = anomaly -> thu nhập tuần.
      tmpF = 0 === game.currentSalesCash;
      tmpK = 0;
      if (!game.flags.mmo) {
        tmpM = game.getSalesAnomaly();
        0 < tmpM
          ? (tmpK = Math.floor(game.totalSalesCash * tmpM * 0.3))
          : 0 > tmpM && (tmpK = Math.floor(game.totalSalesCash * tmpM * 0.3));
      }
      tmpM = 0;
      tmpM = game.flags.mmo ? Sales.getMMOIncome(company, game) : Sales.getIncome(company, game);
      game.nextfansChange = Math.floor((tmpM / game.totalSalesCash) * game.fansChangeTarget);
      game.nextSalesCash = Math.floor(tmpM + tmpK / 2);
      game.flags.royaltyRate &&
        ((game.nextSalesCash = Math.floor(game.nextSalesCash * game.flags.royaltyRate)),
        (tmpK = Math.floor(tmpK * game.flags.royaltyRate)));
      // MMO: phí bảo trì = 1% doanh số tích luỹ + phần giảm dần theo số tuần đã chạy.
      game.flags.mmo &&
        (game.maintenanceLog || (game.maintenanceLog = []),
        (game.nextMaintenance = Math.floor(
          ((game.currentSalesCash + game.nextSalesCash) / 100) * General.getMMOMaintenanceFactor(game)
        )),
        (game.nextMaintenance += Math.floor(
          game.nextSalesCash / (Math.pow(game.maintenanceLog.length, 3) + 3)
        )));
      // QUIRK gốc: từ đây THAM SỐ company bị tái sử dụng làm tỉ lệ tiến độ bán,
      // THAM SỐ week bị tái sử dụng làm rank tuần sau (rank tụt dần theo tiến độ).
      0 >= game.nextSalesCash
        ? ((game.nextSalesCash = undefined),
          (game.nextMaintenance = undefined),
          (game.totalSalesCash = game.currentSalesCash))
        : (game.flags.mmo && game.maintenanceLog.push(game.nextMaintenance),
          game.salesCashLog.push(game.nextSalesCash),
          (game.totalSalesCash += Math.floor(tmpK)));
      -1 != game.initialSalesRank &&
        ((company = (week - game.releaseWeek) / salesWeeks),
        game.packReleaseWeek && (company = (week - game.packReleaseWeek) / salesWeeks),
        (week = Math.max(
          game.initialSalesRank,
          Math.floor(game.initialSalesRank + 2 * game.initialSalesRank * (company - 0.1))
        )),
        (week = GameManager.getUniqueSalesRank(week, game)),
        (game.nextSalesRank = 100 < week ? -1 : week));
      tmpF
        ? ((game.firstSales = true),
          runtimeGlobals.UI.addSalesCard(
            game.id,
            game.title,
            game.currentSalesCash,
            game.totalSalesCash,
            game.unitsSold,
            game.currentSalesRank,
            game.salesCashLog,
            game.nextSalesCash,
            game.unitPrice,
            game.nextMaintenance,
            game.maintenanceLog,
            game.flags.royaltyRate
          ))
        : ((game.firstSales = false),
          runtimeGlobals.UI.updateSalesCard(
            game.id,
            game.unitsSold,
            game.nextSalesCash,
            game.salesCashLog,
            game.unitPrice,
            game.currentSalesRank,
            game.nextMaintenance,
            game.maintenanceLog,
            game.flags.royaltyRate
          ));
    } else
      ((game.soldOut = true),
        (game.currentSalesRank = -1),
        runtimeGlobals.UI.removeSalesCard(game.id, true),
        (tmpK = "{0} is now off the market. It sold {1} units generating {2} in sales."
          .localize()
          .format(
            game.title,
            runtimeGlobals.UI.getLongNumberString(game.unitsSold),
            runtimeGlobals.UI.getLongNumberString(game.revenue)
          )),
        (tmpK = new Notification({
          header: "Game off the market.".localize("heading"),
          text: tmpK,
          type: NotificationType.SalesReports,
        })),
        company.notifications.push(tmpK));
  };
  // Thu nhập tuần của console: rút % phần tiềm năng còn lại (1tr unit/đơn giá 50),
  // tỉ lệ cao hơn trong 10-20 tuần đầu; sàn ~10k và khi chạm sàn thì unitsSold
  // được tính ngược lại từ tiền. QUIRK gốc: phép tính đầu của income bị khai báo đè.
  Sales.getConsoleIncome = function (company, consolePlatform) {
    let totalPotential, income;

    ((totalPotential = 1e6 * consolePlatform.unitsSold * Sales.consoleUnitPrice),
      (income = totalPotential - consolePlatform.currentSalesCash),
      (income = 0.1));
    General.getWeekFromDateString(consolePlatform.published) + 10 > company.currentWeek
      ? (income = 0.2)
      : General.getWeekFromDateString(consolePlatform.published) + 20 > company.currentWeek &&
        (income = 0.13);
    income =
      (totalPotential - consolePlatform.currentSalesCash) *
      (company.getRandom() * income * 0.15 + 0.15 * income);
    1e4 > income &&
      ((income = 5e3 + 5e3 * company.getRandom()),
      (consolePlatform.unitsSold = (totalPotential + income) / 1e6 / Sales.consoleUnitPrice));
    return income;
  };
  // Anomaly cho console: game đang bán chạy trên console này kéo doanh số lên
  // (theo rank tốt nhất), độ hài lòng (satisFaction — typo gốc) thấp kéo xuống.
  Sales.getSalesAnomalyForConsole = function (company, consolePlatform) {
    let week, anomaly, games, i, count;

    for (
      week = Math.floor(company.currentWeek),
        anomaly = 0,
        games = company.gameLog.filter((game) => {
          return (
            week > game.releaseWeek &&
            !game.soldOut &&
            0 <
              game.platforms.filter((platform) => {
                return platform.id === consolePlatform.id;
              }).length &&
            100 >= game.currentSalesRank &&
            0 < game.currentSalesRank
          );
        }),
        i = 0,
        count = games.length;
      i < count;
      i++
    )
      anomaly = Math.max(anomaly, (101 - games[i].currentSalesRank) / 100);
    0 > consolePlatform.satisFaction - 1 &&
      (anomaly += (consolePlatform.satisFaction - 1).clamp(-0.5, 0));
    return anomaly;
  };
  // Bán console 1 tuần: hiện thực hoá nextSalesCash, sinh điểm bảo trì, tính
  // tuần kế tiếp + cập nhật sales card. QUIRK gốc: THAM SỐ week bị tái sử dụng
  // làm cờ "tuần đầu", THAM SỐ company bị tái sử dụng làm anomaly; lệnh
  // General.getWeekFromDateString(consolePlatform.published); đứng một mình không dùng
  // kết quả; chuỗi "off the market" cuối hàm bị format xong rồi VỨT ĐI.
  Sales.sellConsole = function (company, consolePlatform, week) {
    consolePlatform.saleCancelled &&
      ((consolePlatform.unitsSold = consolePlatform.currentSalesCash / Sales.consoleUnitPrice / 1e6),
      (consolePlatform.soldOut = true));
    const totalPotential = 1e6 * consolePlatform.unitsSold * Sales.consoleUnitPrice;
    consolePlatform.currentSalesCash || (consolePlatform.currentSalesCash = 0);
    consolePlatform.currentUnitsSold || (consolePlatform.currentUnitsSold = 0);
    consolePlatform.salesCashLog || (consolePlatform.salesCashLog = []);
    consolePlatform.nextSalesCash &&
      ((consolePlatform.currentSalesCash += consolePlatform.nextSalesCash),
      (consolePlatform.currentUnitsSold += Math.floor(
        consolePlatform.nextSalesCash / Sales.consoleUnitPrice
      )),
      0 != consolePlatform.nextSalesCash &&
        company.adjustCash(
          consolePlatform.nextSalesCash,
          "{0} sales".localize().format(consolePlatform.name)
        ),
      (consolePlatform.nextSalesCash = undefined));
    if (Math.floor(totalPotential) > consolePlatform.currentSalesCash) {
      week > General.getWeekFromDateString(consolePlatform.published) + 1 &&
        Sales.generateMaintenancePoints(company, consolePlatform, week);
      week = 0 === consolePlatform.currentSalesCash;
      General.getWeekFromDateString(consolePlatform.published);
      const income = Sales.getConsoleIncome(company, consolePlatform);
      company = Sales.getSalesAnomalyForConsole(company, consolePlatform);
      let anomalyBonus = 0;
      0 != company &&
        ((anomalyBonus = Math.floor(income * company)),
        (consolePlatform.unitsSold += anomalyBonus / Sales.consoleUnitPrice / 1e6));
      consolePlatform.nextSalesCash = Math.floor(income + anomalyBonus);
      0 >= consolePlatform.nextSalesCash
        ? ((consolePlatform.nextSalesCash = undefined),
          (consolePlatform.currentUnitsSold =
            consolePlatform.currentSalesCash / Sales.consoleUnitPrice))
        : consolePlatform.salesCashLog.push(consolePlatform.nextSalesCash);
      week
        ? ((consolePlatform.firstSales = true),
          runtimeGlobals.UI.addSalesCard(
            consolePlatform.id,
            consolePlatform.name,
            consolePlatform.currentSalesCash,
            totalPotential,
            consolePlatform.currentUnitsSold,
            -1,
            consolePlatform.salesCashLog,
            consolePlatform.nextSalesCash,
            Sales.consoleUnitPrice
          ))
        : ((consolePlatform.firstSales = false),
          runtimeGlobals.UI.updateSalesCard(
            consolePlatform.id,
            consolePlatform.currentUnitsSold,
            consolePlatform.nextSalesCash,
            consolePlatform.salesCashLog,
            Sales.consoleUnitPrice,
            -1
          ));
    } else
      (runtimeGlobals.UI.removeSalesCard(consolePlatform.id, true),
        runtimeGlobals.UI.removeMaintenanceCard(consolePlatform, false),
        "{0} is now off the market. It sold {1} units generating {2} in sales."
          .localize()
          .format(
            consolePlatform.name,
            runtimeGlobals.UI.getLongNumberString(consolePlatform.currentUnitsSold),
            runtimeGlobals.UI.getLongNumberString(consolePlatform.currentSalesCash)
          ));
  };
  // (gốc: var m) Ước lượng unit bán/tuần gần đây của console: tổng 4 entry cuối
  // của salesCashLog chia đơn giá.
  const getRecentConsoleUnits = function (consolePlatform) {
    let length, sum, i;
    for (
      length = consolePlatform.salesCashLog.length, sum = 0, i = length - 1;
      i > Math.max(length - 5, 0);
      i--
    )
      sum += consolePlatform.salesCashLog[i];
    return Math.floor(sum / Sales.consoleUnitPrice);
  };
  // Sinh điểm bảo trì console hằng tuần (cho minigame sửa lỗi phần cứng):
  // nhiều unit bán ra -> nhiều điểm; chất lượng console (qF) cao -> ít điểm.
  // QUIRK gốc: THAM SỐ week bị tái sử dụng làm tỉ lệ, THAM SỐ company bị tái
  // sử dụng làm số điểm mới.
  Sales.generateMaintenancePoints = function (company, consolePlatform, week) {
    undefined === consolePlatform.maintenancePoints &&
      ((consolePlatform.repairPoints = 0),
      (consolePlatform.maintenancePoints = 0),
      (consolePlatform.maintenanceLog = []));
    week = 1e6 * consolePlatform.unitsSold;
    week = Math.min(((32.5 * getRecentConsoleUnits(consolePlatform)) / week) * 10, 45);
    company = Math.max(
      5,
      Math.floor(week - week * (0.4 * company.getRandom() + 0.6 * consolePlatform.qF))
    );
    consolePlatform.maintenancePoints += company;
    consolePlatform.maintenanceLog.push(consolePlatform.maintenancePoints);
    runtimeGlobals.UI.updateMaintenanceCard(consolePlatform);
  };
  // Thu nhập SDK: engine mới nhất (trong 96 tuần) có part SDK đem lại tiền hằng
  // tuần = chi phí engine/12, nhân tỉ lệ techLevel so với platform mạnh nhất.
  Sales.sellSDKs = function (company) {
    let sdkEngines, i;

    sdkEngines = company.engines.filter((engine) => {
      return -1 != engine.parts.indexOf(runtimeGlobals.Research.sdk);
    });
    if (0 < sdkEngines.length)
      for (
        sdkEngines = sdkEngines.sort((engineA, engineB) => {
          return engineA.techLevel - engineB.techLevel;
        }),
          i = 0;
        i < sdkEngines.length;
        i++
      )
        if (sdkEngines[i].releaseWeek + 96 > company.currentWeek) {
          let income = sdkEngines[i].costs / 12,
            maxTechLevel = Platforms.getPlatformsOnMarket(company)
              .filter((platform) => {
                return !platform.isCustom;
              })
              .max(function (platform) {
                return platform.techLevel;
              });
          maxTechLevel && (income *= sdkEngines[i].techLevel / maxTechLevel);
          company.adjustCash(
            income,
            sdkEngines[i].name + " SDK".localize("short for Software Development Kit")
          );
          break;
        }
  };
  // Thu nhập Grid (nền tảng phân phối số sau khi nghiên cứu): 2tr x % thị phần
  // của platform lớn nhất (PC hoặc console tự làm có market size cao hơn).
  // QUIRK gốc: biến platforms bị tái sử dụng làm platform được chọn.
  Sales.applyGridSales = function (company) {
    let platforms, maxMarketSize, bestId, customPlatforms, i;

    if (company.flags.grid) {
      for (
        platforms = Platforms.getPlatformsOnMarket(company),
          maxMarketSize = Platforms.getMarketSizeForWeek(
            platforms.first(function (platform) {
              return "PC" === platform.id;
            }),
            company.currentWeek,
            company,
            true
          ),
          bestId = "PC",
          customPlatforms = platforms.filter((platform) => {
            return platform.isCustom;
          }),
          i = 0;
        i < customPlatforms.length;
        i++
      ) {
        let size = Platforms.getMarketSizeForWeek(
          customPlatforms[i],
          company.currentWeek,
          company,
          true
        );
        size > maxMarketSize && ((maxMarketSize = size), (bestId = customPlatforms[i].id));
      }
      platforms = platforms.first(function (platform) {
        return platform.id === bestId;
      });
      company.adjustCash(
        (Platforms.getTotalMarketSizePercent(platforms, GameManager.company) / 100) * 2e6,
        "Grid income".localize("heading")
      );
    }
  };
})();

publishRuntime({
  get Sales() {
    return Sales;
  },
  set Sales(value) {
    Sales = value;
  },
});

export { Sales };
