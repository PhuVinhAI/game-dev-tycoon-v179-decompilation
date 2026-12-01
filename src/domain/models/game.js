/**
 * Game — model một tựa game (đang phát triển hoặc đã phát hành).
 *
 * Global: `Game` (constructor) + static `Game.load`.
 *
 * CẢNH BÁO FORMAT SAVE: save()/load() dùng nhiều key VIẾT TẮT khác tên
 * property runtime — KHÔNG đổi: currentSales↔currentSalesCash,
 * totalSales↔totalSalesCash, amountSold↔unitsSold, salesLog↔salesCashLog,
 * nextSR↔nextSalesRank, nFC↔nextfansChange, nS↔nextSalesCash, so↔soldOut.
 *
 * Phụ thuộc chính: GameManager (GUID, company), GameState, GameGenre, Topics,
 * Platforms, Missions, Sales, SalesEvents, Media, các *Serializer.
 */
"use strict";
import { GameManager } from "../../core/game-manager.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let Game = function (company) {
  this.id = GameManager.getGUID();
  this.topic = this.genre = this.title = undefined;
  this.platforms = [];
  this.engine = undefined;
  this.state = runtimeGlobals.GameState.notStarted;
  this.gameSize = "small"; // small/medium/large/AAA
  this.targetAudience = "everyone"; // everyone/young/mature
  this.missionLog = []; // các mission đã làm trong các pha dev
  this.salesCashLog = []; // doanh thu từng tuần sau phát hành
  this.featureLog = null;
  this.score = 0; // điểm review trung bình (0..10)
  this.reviews = [];
  this.topSalesRank =
    this.currentSalesRank =
    this.initialSalesRank =
    this.fansChanged =
    this.fansChangeTarget =
    this.releaseWeek =
    this.amountSold =
    this.totalSalesCash =
    this.currentSalesCash =
    this.designPoints =
    this.freeBugCount =
    this.bugs =
    this.technologyPoints =
    this.hypePoints =
    this.costs =
      0;
  this.researchFactor = 1;
  this.revenue = 0;
  this.flags = {}; // túi cờ tự do (mmo, topScore, salesAnomaly…) — cũng là format save
  this.releasePlan = null; // cấu hình phát hành (storefront, region, timing)
  this.soldOut = false;
  // Game mới "ăn" hype tích trữ từ hội chợ E3: nhận toàn bộ làm hypePoints,
  // phần hype còn lại của company giảm còn 1/3.
  company.conferenceHype &&
    ((this.hypePoints = company.conferenceHype),
    (company.conferenceHype = Math.floor(company.conferenceHype / 3)));
};
(function () {
  const proto = Game.prototype;
  proto.isOnSale = function () {
    return 0 < this.nextSalesCash;
  };
  proto._saveMissionLog = function () {
    return this.missionLog.map((mission) => {
      return mission.id;
    });
  };
  proto._loadMissionLog = function (missionIds) {
    const allMissions = runtimeGlobals.Missions.getAllMissions();
    this.missionLog = missionIds.map((id) => {
      return allMissions.first(function (mission) {
        return mission.id === id;
      });
    });
  };
  // Gọi mỗi tuần bán hàng: trả về sự kiện doanh số "bất thường" nếu có
  // (kỷ lục bán chạy, game được interview hype, top score, cú bùng nổ sớm cho
  // game điểm 10). Side-effect: có thể sinh story "lệch đối tượng khán giả".
  // flags.salesAnomaly đếm số sự kiện đã bắn để giới hạn theo điểm số.
  proto.getSalesAnomaly = function () {
    this.flags.salesAnomaly || (this.flags.salesAnomaly = 0);
    let event = runtimeGlobals.SalesEvents.getSaleRecord(GameManager.company, this);
    if (event) return (this.flags.salesAnomaly++, event);
    // Sự kiện "game được hype nhờ interview" — chỉ bắn 1 lần, từ tuần bán thứ 2.
    if (this.flags.interviewHyped && 2 <= this.salesCashLog.length && !this.flags.interviewHyped.done)
      return (
        (this.flags.interviewHyped.done = true),
        runtimeGlobals.SalesEvents.getHypedGameEvent(GameManager.company, this)
      );
    // Cảnh báo lệch khán giả: platform hợp targetAudience < 0.8 → sinh story (không return).
    GameManager.company.canSetTargetAudience() &&
      !this.flags.audienceMismatchShown &&
      3 <= this.salesCashLog.length &&
      0.8 > runtimeGlobals.Platforms.getAudienceWeighting(this.platforms, this.targetAudience) &&
      ((this.flags.audienceMismatchShown = true),
      runtimeGlobals.Media.generateAudienceMismatchStory(GameManager.company, this));
    if (!(3 >= this.salesCashLog.length)) {
      if (
        this.flags.topScore &&
        (event = runtimeGlobals.SalesEvents.getTopScoreSalesEvent(GameManager.company, this))
      )
        return event;
      // Bùng nổ doanh số sớm: chỉ cho game điểm đúng 10, sau tuần 7, chưa vượt
      // hạn mức anomaly theo điểm (10→3 lần, 8-9→2, còn lại→1), và chưa từng bắn.
      if (
        !(
          7 >= this.salesCashLog.length ||
          this.flags.salesAnomaly > (10 <= this.score ? 3 : 8 <= this.score ? 2 : 1) ||
          10 != this.score ||
          this.flags.earlySalesEvent
        ) &&
        (event = runtimeGlobals.SalesEvents.getEarlySalesEvents(GameManager.company, this))
      )
        return (this.flags.salesAnomaly++, (this.flags.earlySalesEvent = true), event);
    }
  };
  proto.getGenreDisplayName = function () {
    return this.secondGenre ? this.genre.name + "-" + this.secondGenre.name : this.genre.name;
  };
  // Serialize thành object thuần (format save) — LƯU Ý các key viết tắt (xem header).
  proto.save = function () {
    const data = {};
    data.title = this.title;
    data.id = this.id;
    this.genre && (data.genre = this.genre.id);
    this.secondGenre && (data.secondGenre = this.secondGenre.id);
    this.topic && (data.topic = this.topic.id);
    this.platforms &&
      (data.platforms = this.platforms.map((platform) => {
        return { id: platform.id };
      }));
    data.gameSize = this.gameSize;
    data.targetAudience = this.targetAudience;
    data.sequelTo = this.sequelTo;
    data.hypePoints = this.hypePoints;
    data.technologyPoints = this.technologyPoints;
    data.bugs = this.bugs;
    data.freeBugCount = this.freeBugCount;
    data.designPoints = this.designPoints;
    data.costs = this.costs;
    data.score = this.score;
    data.reviews = this.reviews;
    data.currentSales = this.currentSalesCash;
    data.totalSales = this.totalSalesCash;
    data.amountSold = this.unitsSold;
    data.salesLog = this.salesCashLog;
    data.maintenanceLog = this.maintenanceLog;
    data.nextMaintenance = this.nextMaintenance;
    data.missionLog = this._saveMissionLog();
    data.currentSalesRank = this.currentSalesRank;
    data.fansChangeTarget = this.fansChangeTarget;
    data.fansChanged = this.fansChanged;
    data.initialSalesRank = this.initialSalesRank;
    data.releaseWeek = this.releaseWeek;
    data.state = this.state;
    data.topSalesRank = this.topSalesRank;
    data.packReleaseWeek = this.packReleaseWeek;
    data.researchFactor = this.researchFactor;
    this.featureLog &&
      (data.featureLog = this.featureLog.map((item) => {
        return runtimeGlobals.CompanyFeatureSerializer.save(item);
      }));
    this.engine && (data.engine_id = this.engine.id);
    this.features &&
      (data.features = this.features.map((feature) => {
        return { id: feature.id };
      }));
    this.reviewMessageDisplayed && (data.reviewMessageDisplayed = this.reviewMessageDisplayed);
    data.flags = this.flags;
    data.nextSR = this.nextSalesRank;
    data.nFC = this.nextfansChange;
    data.nS = this.nextSalesCash;
    data.so = this.soldOut;
    data.revenue = this.revenue;
    data.releasePlan = this.releasePlan;
    this.confAmount && (data.confAmount = this.confAmount);
    return data;
  };
  // Dựng lại Game từ object save; company dùng để tra engine/platform đã licence.
  // Trả về undefined nếu data rỗng (vd save không có currentGame).
  Game.load = function (data, company) {
    if (data) {
      const game = new Game(company);
      game.title = data.title;
      game.id = data.id;
      game.id || (game.id = GameManager.getGUID());
      undefined != data.genre &&
        (game.genre = runtimeGlobals.GameGenre.getAll().first(function (genre) {
          return genre.id === data.genre;
        }));
      undefined != data.secondGenre &&
        (game.secondGenre = runtimeGlobals.GameGenre.getAll().first(function (genre) {
          return genre.id === data.secondGenre;
        }));
      undefined != data.topic &&
        (game.topic = runtimeGlobals.Topics.topics.first(function (topic) {
          return topic.id === data.topic;
        }));
      // Platform tra theo id: ưu tiên catalog chung, không có thì tìm trong console tự làm của company.
      undefined != data.platforms &&
        (game.platforms = data.platforms.map((saved) => {
          let platform = runtimeGlobals.Platforms.getPlatformById
            ? runtimeGlobals.Platforms.getPlatformById(saved.id)
            : runtimeGlobals.Platforms.allPlatforms.first(function (item) {
                return item.id === saved.id;
              });
          platform ||
            (platform = company.licencedPlatforms.first(function (item) {
              return item.id === saved.id;
            }));
          return platform;
        }));
      game.gameSize = data.gameSize;
      game.targetAudience = data.targetAudience;
      game.sequelTo = data.sequelTo;
      game.hypePoints = data.hypePoints;
      game.technologyPoints = data.technologyPoints;
      game.bugs = data.bugs;
      game.freeBugCount = data.freeBugCount;
      game.designPoints = data.designPoints;
      game.score = data.score;
      game.reviews = data.reviews;
      game.costs = data.costs;
      game.currentSalesCash = data.currentSales;
      game.totalSalesCash = data.totalSales;
      game.unitsSold = data.amountSold;
      undefined != data.salesLog && (game.salesCashLog = data.salesLog);
      undefined != data.maintenanceLog && (game.maintenanceLog = data.maintenanceLog);
      data.nextMaintenance && (game.nextMaintenance = data.nextMaintenance);
      data.packReleaseWeek && (game.packReleaseWeek = data.packReleaseWeek);
      game._loadMissionLog(data.missionLog);
      game.currentSalesRank = data.currentSalesRank;
      game.fansChangeTarget = data.fansChangeTarget;
      game.fansChanged = data.fansChanged;
      game.initialSalesRank = data.initialSalesRank;
      game.releaseWeek = data.releaseWeek;
      game.state = data.state;
      game.topSalesRank = data.topSalesRank;
      game.unitPrice = data.unitPrice ? data.unitPrice : runtimeGlobals.Sales.getUnitPrice(game);
      game.researchFactor = data.researchFactor;
      game.featureLog = null;
      data.featureLog &&
        (game.featureLog = data.featureLog
          .map((item) => {
            return runtimeGlobals.CompanyFeatureSerializer.load(item);
          })
          .filter((item) => {
            return item;
          }));
      data.engine_id &&
        (game.engine = company.engines.first(function (engine) {
          return engine.id === data.engine_id;
        }));
      data.features &&
        (game.features = data.features
          .map((item) => {
            return runtimeGlobals.FeatureSerializer.load(item);
          })
          .filter((item) => {
            return item;
          }));
      data.reviewMessageDisplayed && (game.reviewMessageDisplayed = data.reviewMessageDisplayed);
      game.flags = data.flags;
      game.flags || (game.flags = {});
      game.nextSalesRank = data.nextSR;
      game.nextfansChange = data.nFC;
      game.nextSalesCash = data.nS;
      // Save cũ không có cờ "so": suy ra soldOut khi doanh thu hiện tại đã chạm tổng.
      data.so
        ? (game.soldOut = data.so)
        : game.currentSalesCash >= game.totalSalesCash &&
          0 != game.currentSalesCash &&
          (game.soldOut = true);
      game.revenue = data.revenue ? data.revenue : Math.floor(game.unitsSold * game.unitPrice);
      data.releasePlan
        ? (game.releasePlan = data.releasePlan)
        : "undefined" != typeof runtimeGlobals.ReleasePlanning &&
          runtimeGlobals.ReleasePlanning.getDefaultReleasePlan &&
          (game.releasePlan = runtimeGlobals.ReleasePlanning.getDefaultReleasePlan(game));
      data.confAmount && (game.confAmount = data.confAmount);
      return game;
    }
  };
  // Tỉ lệ đóng góp của 1 nhân viên vào game (theo flags.staffContribution/devTime).
  // QUIRK gốc: tham số staffMember bị tái sử dụng làm id ngay dòng đầu.
  proto.getRatioWorked = function (staffMember) {
    staffMember = staffMember.id;
    return this.flags.devTime && this.flags.staffContribution.hasOwnProperty(staffMember)
      ? this.flags.staffContribution[staffMember] / this.flags.devTime
      : 0;
  };
  // Game small không chia trách nhiệm từng hạng mục cho nhân viên.
  proto.isStaffResponsibilityEnabled = function () {
    return "small" != this.gameSize;
  };
  // Được làm post-mortem khi: chưa làm, đã phát hành, phát hành trong vòng ~2 năm,
  // và chưa có nhân viên nào đang làm post-mortem cho chính game này.
  proto.canDoPostMortem = function () {
    const gameId = this.id;
    return (
      !this.flags.postMortemCompleted &&
      this.releaseWeek < GameManager.company.currentWeek &&
      GameManager.company.getDate(this.releaseWeek).year >
        GameManager.company.getCurrentDate().year - 2 &&
      !GameManager.company.staff.some((staffMember) => {
        return staffMember.flags.postMortemGameId == gameId;
      })
    );
  };
})();

publishRuntime({
  get Game() {
    return Game;
  },
  set Game(value) {
    Game = value;
  },
});

export { Game };
