/**
 * domain/simulation/reviews.js — Engine chấm điểm review khi phát hành game.
 * Định nghĩa global: Reviews.
 *
 * Luồng chính: General gọi Reviews.reviewGame(company) khi game ra mắt
 *   -> rateGame tính điểm 1..10 (hiếm khi 11) dựa trên: cân bằng tech/design
 *      (golden ratio), phân bổ thời gian cho feature hợp genre, combo
 *      topic+genre, độ hợp platform/audience, bug, trend, sequel, tech level...
 *   -> so với "điểm đỉnh" (top score) lịch sử của company để ra tỉ lệ
 *   -> getReviews sinh 4 review (Star Games/Informed Gamer/Game Hero/All Games).
 * Hệ thống "bracket" nâng điểm sàn cho team tốt; hệ thống top-score chống
 * điểm 9-10 liên tục (phải vượt đỉnh cũ + tăng trưởng kỳ vọng).
 *
 * QUIRK gốc đáng chú ý (giữ nguyên):
 * - Reviews.topScore không bao giờ được gán -> dòng log "achieved ... / top
 *   game ..." luôn in undefined.
 * - rateGame dùng các biến "thanh ghi" bị minifier tái sử dụng cho nhiều nghĩa
 *   khác nhau (đặt tên tmpR/tmpV/tmpA/tmpB/tmpW, chú thích tại từng giai đoạn).
 * - "use strict"; cuối file nằm NGOÀI IIFE — vô tác dụng nhưng giữ nguyên vị trí.
 */

import { General } from "./general.js";
import { Notification, NotificationType } from "../models/notification.js";
import { Media } from "./media.js";
import { Missions } from "./missions.js";
import { GameManager } from "../../core/game-manager.js";
import { GameGenre } from "../models/game-genre.js";
import { Platforms } from "../content/platforms.js";
import { GameTrends } from "./game-trends.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let Reviews = {};
(function () {
  // (gốc: var a) Điểm "đỉnh" mục tiêu hiện tại của company — đỉnh cũ cộng mức
  // tăng kỳ vọng (x1.15 trước năm 6, x1.2 năm 6..23, x1.1 sau năm 23), tăng dần
  // (ramp) trong ~6-15 tuần sau lần đạt đỉnh trước. Chưa có đỉnh -> 20 điểm.
  // Lưu ý: biến target khai báo 2 lần (hệ số tăng trưởng -> điểm mục tiêu).
  const getTopScoreTarget = function (company) {
      let target, baseline, rampWeeks;
      if (company.lastTopScore) {
        ((target =
          6 >= company.getCurrentDate().year ? 1.15 : 23 < company.getCurrentDate().year ? 1.1 : 1.2),
          (baseline = company.previousTopScore ? company.previousTopScore : 20),
          (target = Math.floor(company.lastTopScore + company.lastTopScoreIncrease * target)),
          (rampWeeks = 6 + 9 * General.getGameSizeDurationFactor(company.lastTopScoreGameSize)));
        return !company.lastTopScoreWeek || company.currentWeek >= company.lastTopScoreWeek + rampWeeks
          ? target
          : Math.floor(
              baseline +
                ((target - baseline) * (company.currentWeek - company.lastTopScoreWeek)) / rampWeeks
            );
      }
      return 20;
    },
    // (gốc: var b) Ghi nhận đỉnh điểm mới (points = điểm chất lượng thô vừa đạt):
    // cập nhật lastTopScore/Increase/Week/GameSize + previousTopScore (mốc nội suy).
    recordTopScore = function (company, points) {
      if (!company.lastTopScore || company.lastTopScore < points) {
        const target = getTopScoreTarget(company);
        company.lastTopScore
          ? ((company.lastTopScoreIncrease = Math.max(points - company.lastTopScore, 0.1 * target)),
            2 <= company.currentLevel &&
              company.lastTopScoreIncrease > 0.2 * company.lastTopScore &&
              (company.lastTopScoreIncrease = 0.2 * company.lastTopScore))
          : (company.lastTopScoreIncrease = Math.max(points - target, 0.1 * target));
        const baseline = 20 < company.lastTopScore ? company.lastTopScore : 20;
        company.previousTopScore = baseline > target ? target : baseline;
        company.previousTopScore += Math.abs((points - company.previousTopScore) / 3);
        company.previousTopScore > points && (company.previousTopScore = points);
        company.lastTopScore = points;
        company.lastTopScoreWeek = company.currentWeek;
        company.lastTopScoreGameSize = company.currentGame.gameSize;
      }
    },
    // (gốc: var c) Trao "top score": tăng bộ đếm thành tích, gắn cờ cho game
    // hiện tại rồi ghi nhận đỉnh mới.
    awardTopScore = function (company, points) {
      company.topScoreAchievements++;
      company.currentGame.flags.topScore = true;
      recordTopScore(company, points);
    };
  // Chấm điểm game hiện tại rồi xếp lịch các notification review/news.
  // QUIRK gốc: biến reviews (mảng review) bị tái sử dụng làm chuỗi thông báo;
  // biến game bị tái sử dụng làm news story (Notification) ở dòng cuối.
  Reviews.reviewGame = function (company) {
    let game = company.currentGame,
      reviews = Reviews.rateGame(company),
      weeksUntilRelease = game.releaseWeek - company.currentWeek;
    company.currentGame.reviews = reviews;
    reviews = "The first reviews for our newly released game, {0}, came in!"
      .localize()
      .format(company.currentGame.title);
    company.notifications.push(
      new Notification(
        "Game review".localize("heading"),
        reviews,
        "OK".localize(),
        weeksUntilRelease + 0.3,
        { type: NotificationType.AutoPopup }
      )
    );
    company.notifications.push(new Notification("{Reviews}", null, null, weeksUntilRelease + 0.3));
    0 === company.gameLog.length &&
      company.notifications.push(
        new Notification(
          "News".localize("heading"),
          Media.createFirstGameStory(company),
          "OK".localize(),
          weeksUntilRelease + 0.7,
          {
            type: NotificationType.CompanyMilestones,
            previewImage: "./images/notificationIcons/icon_notification_reviews.png",
          }
        )
      );
    game.flags.sameGenreTopic &&
      (game = Media.createSameGenreTopicStory(company, game)) &&
      ((game.weeksUntilFired = weeksUntilRelease + 1), company.notifications.push(game));
  };
  // (gốc: var f) Trần điểm theo công nghệ: đếm feature hợp genre (weighting>=0.9)
  // được giao đúng cho chuyên gia (expert) -> 2 expert trở lên bật cờ psEnabled
  // (cho phép điểm 11). Game small ở level 2+ / medium khi <=100k fans bị trần 9.
  // large/aaa bị trừ theo độ tụt hậu techLevel (aaa trừ thêm nếu thiếu expert).
  // QUIRK gốc: biến techLevel bị tái sử dụng làm mức phạt sau clamp.
  const getTechCapScore = function (company, game) {
    let expertCount = Missions.getAllMissions()
      .filter((mission) => {
        return "dev" === mission.missionType && 0.9 <= Missions.getGenreWeighting(mission, game);
      })
      .count(function (mission) {
        if (game.flags.featureResponsibility.hasOwnProperty(mission.id)) {
          const assignedStaffId = game.flags.featureResponsibility[mission.id],
            assignedStaff = company.staff.first(function (staffMember) {
              return staffMember.id === assignedStaffId;
            });
          if (assignedStaff && assignedStaff.flags.expert === mission.id) return true;
        }
        return false;
      });
    2 <= expertCount && (game.flags.psEnabled = true);
    if (
      ("small" === game.gameSize && 2 <= company.currentLevel) ||
      ("medium" === game.gameSize && 1e5 >= company.fans)
    )
      return 9;
    let techLevel = game.flags.techLevel;
    return "large" === game.gameSize
      ? ((techLevel = (3 - techLevel).clamp(0, 3)), 10 - techLevel)
      : "aaa" === game.gameSize
        ? ((techLevel = (5 - techLevel).clamp(0, 3)),
          (expertCount = (3 - expertCount).clamp(0, 3)),
          10 - (techLevel + 0.6 * expertCount))
        : 10;
  };
  // Trái tim của engine: chấm điểm game hiện tại của company, trả về mảng
  // 4 review. LƯU Ý: hàm gốc tái sử dụng biến cực mạnh — các biến tmpR/tmpV/
  // tmpA/tmpB/tmpW là "thanh ghi" đổi nghĩa theo từng giai đoạn (đọc chú thích
  // tại chỗ); techPoints/designPoints/goodPoints/badPoints cũng bị đổi nghĩa
  // ở nửa sau hàm (giữ nguyên hành vi gốc, chỉ chú thích).
  Reviews.rateGame = function (company) {
    let tmpR, tmpV, score, tmpB, minTechLevel, idx, tmpW;

    let negatives = [],
      positives = [],
      rawScore = 1,
      game = company.currentGame;
    TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.beforeGameReview, {
      company: company,
      game: game,
    });
    // rawScore khởi đầu là HỆ SỐ nhân (MMO = 2), sau mới thành điểm chất lượng thô.
    game.flags.mmo && (rawScore = 2);
    let sequelSource = null;
    game.sequelTo &&
      ((sequelSource = company.getGameById(game.sequelTo)),
      sequelSource.releaseWeek > company.currentWeek - 40 && (game.flags.sequelsTooClose = true));
    let techPoints = game.technologyPoints,
      designPoints = game.designPoints,
      modifier = 0,
      goodPoints = 0,
      badPoints = 0;
    // --- Cân bằng tech/design so với "golden ratio" của genre ---
    // tmpR = chênh lệch có dấu; tmpV = % lệch. Lệch <=25%: thưởng; >50%: phạt + lời chê.
    if (30 <= designPoints + techPoints) {
      ((tmpR = GameGenre.getGoldenRatio(game.genre, game.secondGenre)),
        (tmpR = designPoints * tmpR - techPoints),
        (tmpV = 0),
        (tmpV =
          techPoints > designPoints
            ? Math.abs((tmpR / techPoints) * 100)
            : Math.abs((tmpR / designPoints) * 100)));
      "goldenRatio percentDifference: {0}".format(tmpV).log();
      25 >= Math.abs(tmpV)
        ? ((modifier += 0.1),
          (goodPoints += 1),
          positives.push("They achieved a great balance between technology and design.".localize()))
        : 50 < Math.abs(tmpV) &&
          ((modifier -= 0.1),
          0 > tmpR
            ? negatives.push("They should focus more on design.".localize())
            : negatives.push("They should focus more on technology.".localize()));
    }
    // --- Phân bổ thời gian dev cho các feature (mission) ---
    // tmpR = danh sách feature "mission"; tmpV = các feature hợp genre (>=0.9)
    // được đầu tư >=40% thời gian chuẩn -> thưởng; thiếu hoàn toàn -> phạt (x2 nếu MMO).
    tmpR = game.featureLog.filter((feature) => {
      return "mission" === feature.missionType;
    });
    tmpV = tmpR.filter((feature) => {
      const timeShare = feature.duration / General.getDevStageDurationBase(game);
      return 0.9 <= Missions.getGenreWeighting(feature, game) && 0.4 <= timeShare;
    });
    2 <= tmpV.length
      ? ((modifier += 0.2),
        (goodPoints += tmpV.length),
        positives.push(
          "Their focus on {0} served this game very well.".localize().format(
            tmpV
              .map((feature) => {
                return Missions.getMissionWithId(feature.id);
              })
              .pickRandom().name
          )
        ))
      : 1 === tmpV.length
        ? ((modifier += 0.1), (goodPoints += 1))
        : (modifier -= 0.15 * rawScore);
    // tmpA = các feature KHÔNG hợp genre (<0.8) nhưng lại được đầu tư nhiều -> phạt.
    let tmpA = tmpR.filter((feature) => {
      const timeShare = feature.duration / General.getDevStageDurationBase(game);
      return 0.8 > Missions.getGenreWeighting(feature, game) && 0.4 <= timeShare;
    });
    2 === tmpA.length
      ? ((tmpV = Missions.getMissionWithId(tmpA.pickRandom().id)),
        (modifier -= 0.2 * rawScore),
        (badPoints += tmpA.length),
        negatives.push("Their focus on {0} is a bit odd.".localize().format(tmpV.name)))
      : 1 === tmpA.length && ((modifier -= 0.1 * rawScore), (badPoints += 1));
    // tmpA = các feature hợp genre nhưng bị bỏ bê (<=20% thời gian) -> phạt từng cái.
    tmpA = tmpR.filter((feature) => {
      const timeShare = feature.duration / General.getDevStageDurationBase(game);
      return 0.9 <= Missions.getGenreWeighting(feature, game) && 0.2 >= timeShare;
    });
    for (tmpR = 0; tmpR < tmpA.length; tmpR++)
      ((tmpV = Missions.getMissionWithId(tmpA[tmpR].id)),
        (modifier -= 0.15 * rawScore),
        (badPoints += 1),
        negatives.push("They shouldn't forget about {0}.".localize().format(tmpV.name)));
    // rawScore giờ là điểm chất lượng thô = trung bình điểm T/D chia hệ số cỡ game.
    rawScore = (designPoints + techPoints) / 2 / General.getGameSizePointsFactor(game);
    // designPoints bị TÁI SỬ DỤNG: giờ là trọng số combo topic+genre (quirk gốc).
    designPoints = GameGenre.getGenreWeighting(
      game.topic.genreWeightings,
      game.genre,
      game.secondGenre
    );
    0.6 >= designPoints
      ? negatives.push(
          "{0} and {1} is a terrible combination."
            .localize()
            .format(game.topic.name, game.getGenreDisplayName())
        )
      : 1 === designPoints &&
        positives.push(
          "{0} and {1} is a great combination."
            .localize()
            .format(game.topic.name, game.getGenreDisplayName())
        );
    // tmpV = tên genre hiển thị ("Action-RPG"...).
    tmpV = game.genre.name;
    game.secondGenre && (tmpV += "-" + game.secondGenre.name);
    // techPoints bị TÁI SỬ DỤNG: giờ là game phát hành gần nhất, rồi câu chê (quirk gốc).
    // Lặp lại đúng combo genre+topic của game trước (không phải expansion) -> phạt nặng.
    (techPoints = company.gameLog.last()) &&
      !game.flags.isExtensionPack &&
      techPoints.genre === game.genre &&
      techPoints.secondGenre === game.secondGenre &&
      techPoints.topic === game.topic &&
      ((badPoints += 1),
      (techPoints = "Another {0}/{1} game?".localize().format(tmpV, game.topic.name)),
      negatives.push(techPoints),
      (game.flags.sameGenreTopic = true),
      "repeat genre/topic penalty: {0}:".format(-0.4).log(),
      (modifier += -0.4));
    // techPoints bị TÁI SỬ DỤNG lần nữa: giờ là trọng số genre của các platform.
    techPoints = Platforms.getGenreWeighting(game.platforms, game.genre, game.secondGenre);
    // score (gốc: z) tạm dùng làm trọng số platform[0] để tìm platform tệ/tốt nhất.
    // QUIRK gốc: score không được cập nhật trong vòng lặp nên tmpB thực ra là
    // platform CUỐI CÙNG có trọng số thấp/cao hơn platform[0], không hẳn min/max.
    if (0.6 >= techPoints) {
      for (
        score = Platforms.getNormGenreWeighting(
          game.platforms[0].genreWeightings,
          game.genre,
          game.secondGenre
        ),
          tmpB = 0,
          tmpR = 1;
        tmpR < game.platforms.length;
        tmpR++
      )
        ((tmpA = Platforms.getNormGenreWeighting(
          game.platforms[tmpR].genreWeightings,
          game.genre,
          game.secondGenre
        )),
          tmpA < score && (tmpB = tmpR));
      negatives.push(
        "{0} games don't work well on {1}.".localize().format(tmpV, game.platforms[tmpB].name)
      );
    } else if (1 < techPoints) {
      score = Platforms.getNormGenreWeighting(
        game.platforms[0].genreWeightings,
        game.genre,
        game.secondGenre
      );
      tmpB = 0;
      for (tmpR = 1; tmpR < game.platforms.length; tmpR++)
        ((tmpA = Platforms.getNormGenreWeighting(
          game.platforms[tmpR].genreWeightings,
          game.genre,
          game.secondGenre
        )),
          tmpA > score && (tmpB = tmpR));
      positives.push("{0} games work well on {1}.".localize().format(tmpV, game.platforms[tmpB].name));
    }
    // tmpV bị TÁI SỬ DỤNG: giờ là trọng số audience của topic (đọc lại ở dưới).
    tmpV = General.getAudienceWeighting(game.topic.audienceWeightings, game.targetAudience);
    0.6 >= tmpV &&
      negatives.push(
        "{0} is a horrible topic for {1} audiences."
          .localize()
          .format(game.topic.name, General.getAudienceLabel(game.targetAudience))
      );
    // Sequel quá gần (<40 tuần) / dùng lại engine cũ / engine tốt hơn bản trước.
    game.flags.sequelsTooClose &&
      ((modifier -= 0.4),
      (badPoints += 1),
      game.flags.isExtensionPack
        ? negatives.push("Already a expansion pack?".localize())
        : negatives.push("Didn't we just play {0} recently?".localize().format(sequelSource.title)));
    game.flags.usesSameEngineAsSequel && !game.flags.isExtensionPack
      ? ((modifier -= 0.1), (badPoints += 1))
      : game.flags.hasBetterEngineThanSequel && ((modifier += 0.2), (goodPoints += 1));
    game.flags.mmo &&
      1 > GameGenre.getGenreWeighting(game.topic.genreWeightings, game.genre, game.secondGenre) &&
      (modifier -= 0.15);
    // tmpA bị TÁI SỬ DỤNG: giờ là hệ số bug (1 = sạch bug, càng nhiều bug càng giảm).
    tmpA = 1;
    0 < game.bugs &&
      ((tmpA =
        1 -
        0.8 *
          General.getQABugPenaltyFactor(game) *
          (((100 / (game.technologyPoints + game.designPoints)) * game.bugs).clamp(0, 100) / 100)),
      0.6 >= tmpA
        ? negatives.push("Riddled with bugs.".localize())
        : 0.9 > tmpA && negatives.push("Too many bugs.".localize()));
    // tmpR bị TÁI SỬ DỤNG: hệ số phạt chênh lệch techLevel khi phát hành đa nền tảng
    // (bỏ qua PC khi tìm mốc; mỗi 1 bậc chênh lệch trừ 5%).
    tmpR = 1;
    if (1 < game.platforms.length) {
      tmpB = game.platforms[0].techLevel;
      "PC" == game.platforms[0].id && (tmpB = game.platforms[1].techLevel);
      for (minTechLevel = tmpB, idx = 1; idx < game.platforms.length; idx++)
        "PC" != game.platforms[idx].id &&
          ((tmpB = Math.max(tmpB, game.platforms[idx].techLevel)),
          (minTechLevel = Math.min(minTechLevel, game.platforms[idx].techLevel)));
      tmpR -= (tmpB - minTechLevel) / 20;
    }
    // Tổng hợp điểm thô: áp modifier, trọng số platform-genre (techPoints),
    // audience (tmpV), bug (tmpA), đa nền tảng (tmpR) rồi trend.
    rawScore = (rawScore + rawScore * modifier) * techPoints;
    rawScore *= tmpV;
    rawScore *= tmpA;
    rawScore *= tmpR;
    tmpR = GameTrends.getCurrentTrendFactor(game);
    game.flags.trendModifier = tmpR;
    rawScore *= tmpR;
    // tmpB = điểm đỉnh mục tiêu; score = tỉ lệ đạt được so với đỉnh.
    tmpB = getTopScoreTarget(company);
    score = rawScore / tmpB;
    // Audience/combo kém thì nén nửa phần vượt 0.6 (khó đạt điểm cao).
    0.6 <= score && (0.7 >= tmpV || 0.7 >= designPoints) && (score = 0.6 + (score - 0.6) / 2);
    // Điểm khá cao nhưng có platform lệch audience -> nhân thêm hệ số phạt.
    if (0.7 < score)
      for (tmpR = 0; tmpR < game.platforms.length; tmpR++)
        if (
          0.8 >=
          Platforms.getPlatformsAudienceWeighting(
            game.platforms[tmpR].audienceWeightings,
            game.targetAudience
          )
        ) {
          rawScore *= Platforms.getPlatformsAudienceWeighting(
            game.platforms[tmpR].audienceWeightings,
            game.targetAudience,
            true
          );
          score = rawScore / tmpB;
          break;
        }
    // QUIRK gốc: Reviews.topScore không tồn tại -> log in undefined.
    "achieved {0} / top game {1} = {2}".format(rawScore, Reviews.topScore, score).log();
    // designPoints bị TÁI SỬ DỤNG lần nữa: giờ là cờ "chặn điểm 9+" (xem dưới).
    designPoints = false;
    score = (10 * score).clamp(1, 10);
    // Mức đóng góp của team: nhân viên "mới" (chưa làm đủ 1 game) tính tròn 1.
    game.flags.teamContribution = 0;
    company.staff.forEach((staffMember) => {
      game.flags.teamContribution =
        1 > staffMember.flags.gamesContributed
          ? game.flags.teamContribution + 1
          : game.flags.teamContribution + game.getRatioWorked(staffMember);
    });
    game.flags.teamContribution /= company.staff.length;
    // --- Hệ thống "bracket" (điểm sàn): team làm tốt (nhiều điểm cộng hơn trừ,
    // đóng góp >=80%) mà điểm vẫn thấp -> nâng lên điểm sàn tính từ 6, trừ dần
    // theo: lệch cỡ team tối ưu, nhân viên mới, bug, platform/audience kém,
    // chênh lệch techLevel (chia 0.5 — phạt mạnh gấp 40 lần so với /20 ở trên).
    if (
      0 < company.lastTopScore &&
      score <= 5.2 - 0.2 * game.platforms.length &&
      0 < goodPoints &&
      goodPoints > badPoints &&
      0.8 <= game.flags.teamContribution
    ) {
      ((tmpR = 6), (tmpB = 0));
      // tmpB = số staff có đóng góp; tmpW = key duyệt -> cỡ team tối ưu -> độ lệch.
      for (tmpW in game.flags.staffContribution)
        game.flags.staffContribution.hasOwnProperty(tmpW) && tmpB++;
      tmpW = General.getOptimalTeamSize(game);
      tmpW = Math.abs(tmpW - tmpB);
      1 < tmpW && (tmpR -= tmpW - 1);
      // tmpW bị TÁI SỬ DỤNG: giờ là danh sách nhân viên mới tham gia game này.
      (tmpW = Reviews.getNewStaff(game)) && 0 < tmpW.length && (tmpR -= tmpW.length / 2);
      tmpR += goodPoints / 2 - badPoints / 2;
      0.9 > tmpA ? (tmpR -= 0.5) : 0.6 >= tmpA && (tmpR -= 1);
      0.8 >= techPoints && (tmpR -= 1 - techPoints);
      0.8 >= tmpV && (tmpR -= 1 - tmpV);
      if (1 < game.platforms.length) {
        tmpB = game.platforms[0].techLevel;
        "PC" == game.platforms[0].id && (tmpB = game.platforms[1].techLevel);
        minTechLevel = tmpB;
        for (idx = 1; idx < game.platforms.length; idx++)
          "PC" != game.platforms[idx].id &&
            ((tmpB = Math.max(tmpB, game.platforms[idx].techLevel)),
            (minTechLevel = Math.min(minTechLevel, game.platforms[idx].techLevel)));
        tmpR -= (tmpB - minTechLevel) / 0.5;
      }
      tmpR -= company.getRandom();
      tmpR = Math.min(tmpR, 7.7);
      // Nâng điểm lên sàn, lưu điểm thật vào scoreWithoutBrackets.
      score < tmpR && ((game.flags.scoreWithoutBrackets = score), (score = tmpR));
      // goodPoints bị TÁI SỬ DỤNG: cờ "3 game gần nhất đều điểm cao tự lực";
      // badPoints bị TÁI SỬ DỤNG: game gần đây đang xét. Nếu đúng vậy thì hạ
      // chuẩn đỉnh xuống điểm thô hiện tại (chống kẹt đỉnh quá cao).
      if (3 < company.gameLog.length) {
        goodPoints = true;
        for (tmpR = 1; 3 >= tmpR; tmpR++)
          if (
            ((badPoints = company.gameLog[company.gameLog.length - tmpR]),
            badPoints.score > 5.2 - 0.2 * badPoints.platforms.length &&
              !badPoints.flags.scoreWithoutBrackets)
          ) {
            goodPoints = false;
            break;
          }
        goodPoints && ((company.lastTopScore = rawScore), (game.flags.topScoreDecreased = true));
      }
    }
    // goodPoints bị TÁI SỬ DỤNG: giờ là hệ số trần công nghệ (getTechCapScore/10).
    goodPoints = getTechCapScore(company, game) / 10;
    "medium" != game.gameSize &&
      "small" != game.gameSize &&
      1 > goodPoints &&
      negatives.push("Technology is not state of the art.".localize());
    score *= goodPoints;
    // --- Chặn điểm 9+: nếu ít điểm cộng (modifier<0.1, 80% xác suất) hoặc team
    // có nhân viên mới -> hạ về ~8.15-9.1 và VẪN ghi nhận đỉnh (recordTopScore).
    9 <= score &&
      (0.1 > modifier && 0.8 > company.getRandom()
        ? (designPoints = true)
        : ((tmpW = Reviews.getNewStaff(game)),
          0 < tmpW.length &&
            ((designPoints = true),
            (game.flags.newStaffIds = tmpW.map((staffMember) => {
              return staffMember.id;
            })))),
      designPoints &&
        ((score =
          game.flags.newStaffIds && 0 < game.flags.newStaffIds.length
            ? 8.15 + (0.95 / game.flags.newStaffIds.length) * company.getRandom()
            : 8.45 + 0.65 * company.getRandom()),
        0.1 > company.getRandom() && (score = 9 + 0.25 * company.getRandom()),
        recordTopScore(company, rawScore)));
    // Lời bình riêng cho sequel/expansion theo 3 mức điểm.
    sequelSource &&
      (4 >= score
        ? game.flags.isExtensionPack
          ? negatives.push("What a horrible expansion pack!".localize())
          : negatives.push("What a horrible sequel!".localize())
        : 7 >= score
          ? game.flags.isExtensionPack
            ? negatives.push("Average expansion pack.".localize())
            : negatives.push("Average sequel.".localize())
          : game.flags.isExtensionPack
            ? negatives.push("Great expansion pack.".localize())
            : positives.push("Great sequel!".localize()));
    // 4 năm đầu game khó đạt điểm tuyệt đối: 2 lần "top score" đầu bị trừ điểm
    // (nhưng vẫn được tính thành tích + ghi nhận đỉnh).
    2 > company.topScoreAchievements &&
      4 > company.getCurrentDate().year &&
      (10 == score
        ? ((score -= 1.05 + 0.45 * company.getRandom()), awardTopScore(company, rawScore))
        : 9 <= score
          ? ((score -= 1.05 + 0.2 * company.getRandom()), awardTopScore(company, rawScore))
          : 8.5 < score && (score -= 0.4 + 0.2 * company.getRandom()));
    9 <= score && awardTopScore(company, rawScore);
    // Lần đạt top score thứ 3 được "tròn trịa" thành 10.
    10 != score && game.flags.topScore && 3 === company.topScoreAchievements && (score = 10);
    game.score = score;
    "final score: {0}".format(score).log();
    // Sequel/expansion có 50% cơ hội (hoặc chắc chắn nếu là sequel đầu tiên) lên báo.
    sequelSource &&
      (0.5 >= company.getRandom() ||
        !company.gameLog.some((loggedGame) => {
          return null != loggedGame.sequelTo;
        })) &&
      (game.flags.isExtensionPack
        ? Media.createExtensionPackStory(company, game)
        : Media.createSequelStory(company, game));
    // QUIRK gốc: negatives bị tái sử dụng làm mảng review kết quả trả về.
    negatives = Reviews.getReviews(game, score, positives, negatives);
    TechTycoon.fire(GameManager, TechTycoon.eventKeys.gameplay.afterGameReview, {
      company: company,
      game: game,
      reviews: negatives,
    });
    return negatives;
  };
  // Nhân viên "mới" có đóng góp vào game: đã làm 0.2..2 game (bỏ qua founder
  // ở index 0). Dùng để trừ điểm sàn bracket và chặn điểm 9+.
  Reviews.getNewStaff = function (game) {
    let company, newStaff, i;
    for (company = GameManager.company, newStaff = [], i = 1; i < company.staff.length; i++) {
      let staffMember = company.staff[i];
      if (game.flags.staffContribution && game.flags.staffContribution.hasOwnProperty(staffMember.id)) {
        let contributed = staffMember.flags.gamesContributed;
        0.2 <= contributed && 2 >= contributed && newStaff.push(staffMember);
      }
    }
    return newStaff;
  };
  // Sinh 4 review từ điểm tổng: mỗi reviewer lệch ngẫu nhiên ±1 (±2 với xác
  // suất 5% khi điểm 5-6), kèm câu bình luận không trùng nhau.
  Reviews.getReviews = function (game, score, positives, negatives) {
    let reviewerNames, reviews, usedMessages, scores, variance, i;

    let baseScore = Math.floor(score).clamp(1, 10);
    9.5 <= score && (baseScore = 10);
    for (
      reviewerNames = ["Star Games", "Informed Gamer", "Game Hero", "All Games"],
        reviews = [],
        usedMessages = [],
        scores = [],
        variance = 1,
        i = 0;
      4 > i;
      i++
    ) {
      if (5 === baseScore || 6 === baseScore) variance = 0.05 > GameManager.company.getRandom() ? 2 : 1;
      let offset = 1 == Math.randomSign() ? 0 : variance * Math.randomSign(),
        reviewScore = (baseScore + offset).clamp(1, 10);
      // Nếu 3 reviewer đầu đều cho 10: có psEnabled (2+ expert) thì 40% cơ hội
      // reviewer cuối cho 11/10 (huyền thoại!); không thì thường bị hạ còn 9.
      10 === reviewScore &&
        3 === scores.length &&
        10 === scores.average() &&
        (game.flags.psEnabled
          ? 10 == Math.floor(score) && 0.4 > GameManager.company.getRandom() && reviewScore++
          : (10 > Math.floor(score) || 0.8 > GameManager.company.getRandom()) && reviewScore--);
      let message = undefined;
      // 20% cơ hội dùng lời khen/chê cụ thể (khớp hướng lệch điểm), còn lại dùng
      // câu generic theo điểm. QUIRK gốc: điều kiện "0 != negatives" so sánh MẢNG
      // với số (mảng rỗng == 0 do ép kiểu) — tình cờ hoạt động đúng.
      do
        (0.2 >= GameManager.company.getRandom()
          ? 0 <= offset && 6 <= reviewScore && 0 != positives.length
            ? (message = positives.pickRandom())
            : 0 > offset && 6 > reviewScore && 0 != negatives && (message = negatives.pickRandom())
          : (message = undefined),
          message || (message = Reviews.getGenericReviewMessage(game, reviewScore)));
      while (-1 != usedMessages.weakIndexOf(message));
      usedMessages.push(message);
      scores.push(reviewScore);
      reviews.push({ score: reviewScore, message: message, reviewerName: reviewerNames[i] });
    }
    return reviews;
  };
  // Câu bình luận generic theo điểm (1..11). Game dùng tên mặc định (không tự
  // đặt tên) có 10% cơ hội bị châm chọc riêng. QUIRK gốc: tham số score bị ghi
  // đè sau Math.floor; điểm ngoài 1..11 sẽ throw chuỗi.
  Reviews.getGenericReviewMessage = function (game, score) {
    score = Math.floor(score);
    if (3 < score && 7 > score && !game.flags.hasCustomName && 0.1 >= GameManager.company.getRandom())
      return [
        "As {0} as the name."
          .localize("{0} adjective")
          .format(
            [
              "boring".localize(),
              "generic".localize("used as adjective"),
              "blunt".localize(),
              "uninspired".localize(),
              "dull".localize(),
            ].pickRandom()
          ),
        "The name says it all.".localize(),
        "They put as much thought into the game as into the game's name.".localize(),
        "Our review inspired by the game's name: bad review #{0}."
          .localize()
          .format([1, 2, 3, 4, 5, 6].pickRandom()),
      ].pickRandom();
    if (7 <= score && !game.flags.hasCustomName && 0.1 >= GameManager.company.getRandom())
      return [
        "Good, despite the name.".localize(),
        "It's better than the name.".localize(),
      ].pickRandom();
    if (1 === score)
      return [
        "N/A not worth a statement.".localize(),
        "One of the worst!".localize(),
        "Makes you cry.".localize(),
        "Don't buy!".localize(),
        "Horrible.".localize(),
        "I still have nightmares!".localize(),
        "A disaster!".localize(),
        "Really bad.".localize(),
      ].pickRandom();
    if (2 === score)
      return [
        "Utterly uninspiring.".localize(),
        "Not fun.".localize(),
        "Boring.".localize(),
        "Disappointing.".localize(),
        "Bin material.".localize(),
        "Bad.".localize(),
        "Abysmal.".localize(),
      ].pickRandom();
    if (3 === score)
      return [
        "Disappointing.".localize(),
        "Waste of money.".localize(),
        "Waste of time.".localize(),
        "Not much fun.".localize(),
        "Pretty bad.".localize(),
      ].pickRandom();
    if (4 === score)
      return [
        "Not bad. Not good.".localize(),
        "Meh!".localize(),
        "OK.".localize(),
        "Uninspiring.".localize(),
      ].pickRandom();
    if (5 === score)
      return [
        "Falls a bit short.".localize(),
        "Fun at stages.".localize(),
        "Has its moments.".localize(),
        "Have seen better.".localize(),
      ].pickRandom();
    if (6 === score)
      return [
        "Shows potential.".localize(),
        "Could have been better.".localize(),
        "Quirky but good.".localize(),
        "I like it.".localize(),
      ].pickRandom();
    if (7 === score)
      return [
        "Good game.".localize(),
        "Enjoyable.".localize(),
        "Nice experience.".localize(),
        "Beautiful.".localize(),
      ].pickRandom();
    if (8 === score)
      return [
        "Very good.".localize(),
        "Very enjoyable.".localize(),
        "Love it!".localize(),
        "Played it for days.".localize(),
      ].pickRandom();
    if (9 === score)
      return [
        "Great!".localize(),
        "Almost perfect.".localize(),
        "One of the best.".localize(),
        "More please.".localize(),
        "Great game.".localize(),
        "Outstanding game.".localize(),
        "Can't wait for the sequel.".localize(),
      ].pickRandom();
    if (10 === score)
      return [
        "A masterpiece.".localize(),
        "Best of its kind.".localize(),
        "Truly great.".localize(),
        "Everyone loves it!".localize(),
        "Must have!".localize(),
        "Outstanding achievement.".localize(),
        "Awesome!".localize(),
        "My new favorite!".localize(),
      ].pickRandom();
    if (11 === score)
      return [
        "11 out of 10. Game of the year, any year!".localize(),
        "11 out of 10. Nuff said.".localize(),
        "11 out of 10. A exceptional score for an exceptional game.".localize(),
        "11 out of 10. Rules don't apply to this outstanding game.".localize(),
      ].pickRandom();
    throw "score cannot be " + score;
  };
})();
// "use strict" này nằm NGOÀI IIFE — vô tác dụng, giữ nguyên vị trí.
("use strict");

publishRuntime({
  get Reviews() {
    return Reviews;
  },
  set Reviews(value) {
    Reviews = value;
  },
});

export { Reviews };
