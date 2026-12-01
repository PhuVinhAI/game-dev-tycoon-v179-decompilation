/**
 * Company — model trung tâm: hãng game của người chơi.
 *
 * Global: `Company` (constructor) + static `Company.load` / `Company.getDate`.
 *
 * CẢNH BÁO FORMAT SAVE: mọi property gán qua `this.*` / trong save()/load()
 * (cash, flags, gameLog, researchPoints…) là format save game + API mod —
 * KHÔNG được đổi tên property, chỉ đổi tên biến cục bộ.
 *
 * Constructor dựng trạng thái "hãng mới toanh": 1 nhân viên (chính người chơi,
 * lấy tên user từ PlatformShim), 4 booth E3 cố định, cash = 0 (GameManager
 * _setupNewGame sẽ gán 70k + seed + _mersenneTwister sau).
 * Company.load() dựng lại từ object save (qua các serializer chuyên dụng).
 *
 * Phụ thuộc chính: Booth, Character, Game, Notification, MersenneTwister,
 * các *Serializer, Research, Media, DecisionNotifications, GameManager, UI.
 */
"use strict";
import { Booth } from "./booth.js";
import { PlatformShim } from "../../core/platform-shim.js";
import { WorkstationService } from "../workstation/workstation-service.js";
import { GameFlags } from "../../boot/game-flags.js";
import { GameManager } from "../../core/game-manager.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let Company = function (companyName) {
  this.name = companyName;
  this.timePlayed = 0;
  this.currentGame = undefined;
  this.cash = 0;
  this.cashLog = [];
  this.fansChange = this.fans = 0;
  this.gameLog = []; // các game đã phát hành
  this.trashedGames = []; // các game huỷ giữa chừng
  this.notifications = []; // hàng đợi notification chưa tới hạn
  this.activeNotifications = []; // notification đang chờ hiển thị modal
  this.sidebarNotifications = [];
  // 4 gian hàng hội chợ E3 cố định (id, tên, standFactor, mô tả, giá, bộ ảnh) — không nằm trong save, dựng lại mỗi lần.
  this.booths = [];
  this.booths.push(
    new Booth(
      1,
      "Small Booth".localize("heading"),
      0.3,
      "This is a small pop up stand where we can show our marketing material. It isn't very impressive but a common setup at the E3.".localize(),
      8e4,
      "./images/superb/boothFloor.png",
      "./images/superb/boothSmallBg.png"
    )
  );
  this.booths.push(
    new Booth(
      2,
      "Medium Booth".localize("heading"),
      0.5,
      "This is a larger booth in a better location. We should expect more visitors with this booth and have space to give away demos of our games.".localize(),
      5e5,
      "./images/superb/boothFloor.png",
      "./images/superb/boothMediumBg.png"
    )
  );
  this.booths.push(
    new Booth(
      3,
      "Large Booth".localize("heading"),
      1.3,
      "With this package we get our own section in the main hall of the E3. We can expect a large number of visitors.".localize(),
      15e5,
      "./images/superb/boothFloor.png",
      "./images/superb/boothLargeBg.png",
      "./images/superb/boothLargeFg.png"
    )
  );
  this.booths.push(
    new Booth(
      4,
      "Custom".localize("heading, as in Custom Booth"),
      2,
      "",
      0,
      "./images/superb/boothCustomFloor.png",
      "./images/superb/boothCustom.png"
    )
  );
  this.topics = [];
  this.licencedPlatforms = []; // platform đã mua licence (gồm console tự làm)
  this.availablePlatforms = []; // platform đang có trên thị trường
  this.currentWeek = 0;
  this.currentLevel = 1; // 1..4 = văn phòng (garage → studio lớn)
  this.conferenceHype = 0;
  // Nhân viên đầu tiên chính là người chơi (id 0, không lương, chỉ số khởi điểm 0.6).
  this.staff = [];
  this.maxStaff = 1;
  this.staff.push(
    new runtimeGlobals.Character({
      id: 0,
      name: PlatformShim.getUserName(),
      dF: 0.6,
      tF: 0.6,
      speedF: 0.6,
      qualityF: 0.2,
      researchF: 0.6,
      salary: 0,
      slot: 0,
      working: false,
      loopCount: -1,
    })
  );
  this.workstations = WorkstationService.normalizeCompanyWorkstations(this);
  this.researchPoints = 0;
  this.scheduledStoriesShown = []; // id các story media theo lịch đã hiện
  this.triggerNotificationsShown = []; // id các trigger story đã hiện
  this.tutorialMessagesShown = [];
  this.conferenceStandFactor = null;
  this.trainingEnabled = this.researchEnabled = false;
  this.availableResearch = [];
  this.researchCompleted = [];
  this.engines = [];
  this.engineParts = [];
  this.specialItems = [];
  this.features = [];
  this.lastTopScore = this.topScoreAchievements = 0;
  // flags: túi cờ trạng thái tự do (decision/event ghi vào đây) — cũng là format save.
  this.flags = {
    secrecy: 0,
    good: 0,
    evil: 0,
    nextGameHypeBonus: 0,
    sharesSold: 0,
  };
  this.knowledge = {}; // kiến thức người chơi khám phá (xem knowledge.js)
  this.eventTriggerCounts = {};
  this.mods = [];
};
(function () {
  const proto = Company.prototype;
  // Tạo game mới làm currentGame: đặt tên mặc định "Game #N", chuyển hype bonus
  // tích trữ (flags.nextGameHypeBonus) vào game, reset workload nhân viên,
  // chép phân công trách nhiệm feature (featureResponsibility) từ company sang game.
  proto.createNewGame = function () {
    const game = new runtimeGlobals.Game(this);
    game.title = "Game #".localize("followed by number") + (this.gameLog.length + 1);
    this.flags.nextGameHypeBonus &&
      ((game.hypePoints += this.flags.nextGameHypeBonus), (this.flags.nextGameHypeBonus = 0));
    this.currentGame = game;
    for (let i = 0; i < this.staff.length; i++) this.staff[i].flags.workload = 0;
    this.currentGame.flags.featureResponsibility = $.extend({}, this.flags.featureResponsibility);
    return game;
  };
  // Lịch trong game: 4 tuần = 1 tháng, 12 tháng = 1 năm, bắt đầu từ năm 1.
  proto.getCurrentDate = function () {
    const week = (Math.floor(this.currentWeek) % 4) + 1,
      monthsFloat = Math.floor(this.currentWeek) / 4,
      yearFloat = monthsFloat / 12 + 1;
    return {
      year: Math.floor(yearFloat),
      month: Math.floor((monthsFloat % 12) + 1),
      week: Math.floor(week),
    };
  };
  // Đổi số tuần tuyệt đối -> {year, month, week}. QUIRK gốc: tham số week bị tái
  // sử dụng làm "số tháng (thập phân)" sau dòng đầu.
  proto.getDate = function (week) {
    const weekInMonth = (Math.floor(week) % 4) + 1;
    week = Math.floor(week) / 4;
    const yearFloat = week / 12 + 1;
    return {
      year: Math.floor(yearFloat),
      month: Math.floor((week % 12) + 1),
      week: Math.floor(weekInMonth),
    };
  };
  Company.getDate = proto.getDate; // alias static — gọi được không cần instance
  // Gom notification mới từ Media + Decisions, rồi "bắn" những cái đã tới hạn
  // (weeksUntilFired <= 0): ưu tiên sidebar, không được thì split() vào hàng modal.
  // LƯU Ý: tên hàm public sai chính tả "Nofitications" — GIỮ NGUYÊN (API).
  proto.calculateCurrentNofitications = function () {
    let i, notification;

    const fired = [];
    this.notifications.addRange(runtimeGlobals.Media.getNewNotifications(this));
    this.notifications.addRange(runtimeGlobals.DecisionNotifications.getNewNotifications(this));
    for (i = 0; i < this.notifications.length; i++) {
      notification = this.notifications[i];
      0 >= notification.weeksUntilFired &&
        (runtimeGlobals.UI.showNotificationViaSidebar(notification) ||
          this.activeNotifications.addRange(notification.split()),
        fired.push(notification));
    }
    for (i = 0; i < fired.length; i++)
      ((notification = fired[i]),
        this.notifications.splice(this.notifications.indexOf(notification), 1));
  };
  proto.hasTopicWithId = function (topicId) {
    return this.topics.some((topic) => {
      return topic.id === topicId;
    });
  };
  proto.canDevelopEngine = function () {
    return -1 != this.researchCompleted.indexOf(runtimeGlobals.Research.CustomEngine);
  };
  // RNG có thể tua lại được: đếm số lần gọi để Company.load replay đúng vị trí.
  // Lưu ý: company mới không khởi tạo randomCalled (undefined) → thành NaN
  // sau lần gọi đầu; JSON lưu NaN thành null nên phiên chơi ĐẦU TIÊN không được
  // tua lại chính xác khi load.
  proto.getRandom = function () {
    this.randomCalled += 1;
    return this._mersenneTwister.random();
  };
  // Cộng dồn thay đổi fan vào fansChange (áp dụng dần ở tick tuần);
  // chặn không cho tổng fan âm: tối đa chỉ mất sạch số fan hiện có.
  proto.adjustFans = function (delta) {
    const pending = this.fansChange ? this.fansChange : 0;
    this.fansChange = 0 > this.fans + pending + delta ? -this.fans : pending + delta;
  };
  // Cộng/trừ tiền; có label thì ghi vào cashLog (hiện ở UI tài chính).
  // NaN: im lặng bỏ qua, trừ khi bật cờ debug ghg6 thì throw.
  proto.adjustCash = function (amount, label) {
    if (isNaN(amount)) {
      if (GameFlags.ghg6) throw "value cannot be NaN";
    } else ((this.cash += amount), label && this.cashLog.push({ amount: amount, label: label }));
  };
  proto.adjustHype = function (amount) {
    this.currentGame && (this.currentGame.hypePoints += amount);
  };
  proto.canDevelopMediumGames = function () {
    return -1 != this.researchCompleted.indexOf(runtimeGlobals.Research.MediumSizeGames);
  };
  proto.canDevelopLargeGames = function () {
    return -1 != this.researchCompleted.indexOf(runtimeGlobals.Research.LargeSizeGames);
  };
  proto.canDevelopAAAGames = function () {
    return -1 != this.researchCompleted.indexOf(runtimeGlobals.Research.AAA);
  };
  proto.canUseMultiGenre = function () {
    return -1 != this.researchCompleted.indexOf(runtimeGlobals.Research.MultiGenre);
  };
  proto.canDevelopMultiPlatform = function () {
    return -1 != this.researchCompleted.indexOf(runtimeGlobals.Research.MultiPlatform);
  };
  proto.canDevelopMMOGames = function () {
    return -1 != this.researchCompleted.indexOf(runtimeGlobals.Research.MMO);
  };
  // Có MMO nào đã phát hành mà vẫn đang bán không (chưa soldOut, còn doanh thu)?
  proto.isMMOInSale = function () {
    const currentWeek = this.currentWeek;
    return (
      0 <
      this.gameLog.filter((game) => {
        return (
          currentWeek > game.releaseWeek && 0 < game.currentSalesCash && !game.soldOut && game.flags.mmo
        );
      }).length
    );
  };
  proto.canSetTargetAudience = function () {
    return -1 != this.researchCompleted.indexOf(runtimeGlobals.Research.TargetAudience);
  };
  proto.getGameById = function (gameId) {
    return this.gameLog.first(function (game) {
      return game.id === gameId;
    });
  };
  // Các game chưa từng có sequel (id chưa xuất hiện trong sequelTo của game nào).
  proto.getPossibleGamesForSequel = function () {
    const sequelSourceIds = this.gameLog
      .filter((game) => {
        return null != game.sequelTo;
      })
      .map((game) => {
        return game.sequelTo;
      });
    return this.gameLog.filter((game) => {
      return -1 == sequelSourceIds.indexOf(game.id);
    });
  };
  // Các MMO còn đang bán — ứng viên làm expansion pack.
  proto.getPossibleGamesForPack = function () {
    return this.gameLog.filter((game) => {
      return true === game.flags.mmo && !game.soldOut;
    });
  };
  // Đang phát triển game = có currentGame, đã tiêu tiền (costs != 0) và chưa phát hành.
  proto.isCurrentlyDevelopingGame = function () {
    return null != this.currentGame && 0 != this.currentGame.costs && !this.currentGame.releaseWeek;
  };
  // Tiến độ game hiện tại nằm trong khoảng (minProgress, maxProgress)? Bỏ qua mốc nào không truyền.
  proto.isGameProgressBetween = function (minProgress, maxProgress) {
    return (
      null != this.currentGame &&
      (!maxProgress || GameManager.getCurrentGameProgress() < maxProgress) &&
      (!minProgress || GameManager.getCurrentGameProgress() > minProgress)
    );
  };
  proto.isLaterOrEqualThan = function (year, month, week) {
    const date = this.getCurrentDate();
    return (
      date.year > year ||
      (date.year === year && date.month > month) ||
      (date.year === year && date.month === month && date.week >= week)
    );
  };
  proto.isEarlierOrEqualThan = function (year, month, week) {
    const date = this.getCurrentDate();
    return (
      date.year < year ||
      (date.year === year && date.month < month) ||
      (date.year === year && date.month === month && date.week <= week)
    );
  };
  // Game bán chạy nhất theo số bản (unitsSold) — null nếu chưa có game nào.
  proto.getBestSeller = function () {
    const bestGame = this.gameLog
      .slice()
      .sort((gameA, gameB) => {
        return gameB.unitsSold - gameA.unitsSold;
      })
      .first();
    return bestGame ? bestGame : null;
  };
  // Console tự sản xuất gần nhất còn bán (chưa bị rút khỏi thị trường).
  proto.getLatestCustomConsole = function () {
    return this.licencedPlatforms.last(function (platform) {
      return platform.isCustom && !platform.saleCancelled;
    });
  };
  // Dựng lại Company từ object save. Mỗi field thiếu đều có giá trị mặc định
  // (save cũ từ các version trước có thể thiếu field — xem savegame-migrator).
  Company.load = function (data) {
    const company = new Company();
    company.uid = data.uid;
    company.uid || (company.uid = GameManager.getGUID());
    company.name = data.name;
    company.timePlayed = data.timePlayed;
    company.slot = data.slot;
    company.cash = data.cash;
    company.cashLog = data.cashLog;
    company.fans = data.fans;
    company.fansChange = data.fansChange;
    company.flags = data.flags;
    company.flags || (company.flags = {});
    company.conferenceStandFactor = data.conferenceStandFactor;
    company.notifications = data.notifications.map((item) => {
      return runtimeGlobals.Notification.load(item);
    });
    company.activeNotifications = data.activeNotifications.map((item) => {
      return runtimeGlobals.Notification.load(item);
    });
    data.sidebarNotifications &&
      (company.sidebarNotifications = data.sidebarNotifications.map((item) => {
        return runtimeGlobals.Notification.load(item);
      }));
    company.licencedPlatforms = data.licencedPlatforms.map((item) => {
      return runtimeGlobals.PlatformsSerializer.load(item);
    });
    company.availablePlatforms = data.availablePlatforms.map((item) => {
      return runtimeGlobals.PlatformsSerializer.load(item);
    });
    company.staff = data.staff.map((item) => {
      return runtimeGlobals.Character.load(item);
    });
    company.maxStaff = data.maxStaff;
    company.maxStaff || (company.maxStaff = 1);
    company.workstations = WorkstationService.normalizeCompanyWorkstations({
      staff: company.staff,
      workstations: data.workstations,
    });
    company.currentWeek = data.currentWeek;
    company.topics = data.topics.map((item) => {
      return runtimeGlobals.TopicsSerializer.load(item);
    });
    company.tutorialMessagesShown = data.tutorialMessagesShown;
    company.tutorialMessagesShown || (company.tutorialMessagesShown = []);
    company.triggerNotificationsShown = data.triggerNotificationsShown
      ? data.triggerNotificationsShown
      : [];
    company.researchPoints = data.researchPoints;
    company.researchEnabled = data.researchEnabled;
    company.trainingEnabled = data.trainingEnabled;
    // Research lưu theo id -> tra lại object; filter(Boolean) loại id không còn tồn tại (vd mod gỡ đi).
    const allResearch = runtimeGlobals.Research.getAllItems();
    company.availableResearch = data.availableResearch
      .map((id) => {
        return allResearch.first(function (item) {
          return item.id === id;
        });
      })
      .filter((item) => {
        return item;
      });
    company.researchCompleted = data.researchCompleted
      .map((id) => {
        return allResearch.concat(runtimeGlobals.Research.bigProjects).first(function (item) {
          return item.id === id;
        });
      })
      .filter((item) => {
        return item;
      });
    company.engines = data.engines.map((item) => {
      return runtimeGlobals.EngineSerializer.load(item);
    });
    company.engineParts = data.engineParts
      .map((item) => {
        return runtimeGlobals.EnginePartsSerializer.load(item);
      })
      .filter((item) => {
        return item;
      });
    company.specialItems = [];
    data.specialItems &&
      (company.specialItems = data.specialItems
        .map((item) => {
          return runtimeGlobals.FeatureSerializer.load(item);
        })
        .filter((item) => {
          return item;
        }));
    company.features = data.features
      .map((item) => {
        return runtimeGlobals.FeatureSerializer.load(item);
      })
      .filter((item) => {
        return item;
      });
    company.topScoreAchievements = data.topScoreAchievements;
    company.lastTopScore = data.lastTopScore;
    data.previousTopScore && (company.previousTopScore = data.previousTopScore);
    data.lastTopScoreWeek && (company.lastTopScoreWeek = data.lastTopScoreWeek);
    data.lastTopScoreGameSize && (company.lastTopScoreGameSize = data.lastTopScoreGameSize);
    company.lastTopScoreIncrease = data.lastTopScoreIncrease;
    company.scheduledStoriesShown = data.scheduledStoriesShown;
    company.currentLevel = data.currentLevel;
    company.currentLevel || (company.currentLevel = 1);
    // Load game TRƯỚC khi khôi phục conferenceHype: constructor Game "ăn" conferenceHype
    // của company (lúc này còn 0) nên load không làm mất hype tích trữ.
    company.currentGame = runtimeGlobals.Game.load(data.currentGame, company);
    data.gameLog &&
      (company.gameLog = data.gameLog.map((item) => {
        return runtimeGlobals.Game.load(item, company);
      }));
    data.trashedGames &&
      (company.trashedGames = data.trashedGames.map((item) => {
        return runtimeGlobals.Game.load(item, company);
      }));
    data.rndCrew &&
      (company.rndCrew = data.rndCrew.map((item) => {
        return new runtimeGlobals.ProjectWorkerVisual(item);
      }));
    data.hwCrew &&
      (company.hwCrew = data.hwCrew.map((item) => {
        return new runtimeGlobals.ProjectWorkerVisual(item);
      }));
    data.levelOverlay && (company.levelOverlay = data.levelOverlay);
    company.conferenceHype = data.conferenceHype ? data.conferenceHype : 0;
    company.seed = data.seed;
    company.seed || (company.seed = Math.floor(65535 * Math.random()));
    company.randomCalled = data.randomCalled;
    // Tua lại RNG về đúng vị trí đã lưu: tạo MersenneTwister từ seed rồi gọi random() đủ randomCalled lần.
    company._mersenneTwister = new MersenneTwister(company.seed);
    for (let i = 0; i < company.randomCalled; i++) company._mersenneTwister.random();
    company.knowledge = data.knowledge;
    company.knowledge || (company.knowledge = {});
    company.eventTriggerCounts = data.eventTriggerCounts;
    company.eventTriggerCounts || (company.eventTriggerCounts = {});
    company.mods = data.mods;
    return company;
  };
  // Serialize toàn bộ company thành object thuần (format save) — đối xứng với Company.load.
  proto.save = function () {
    const data = {};
    data.uid = this.uid;
    data.name = this.name;
    data.timePlayed = this.timePlayed;
    data.slot = this.slot;
    data.cash = this.cash;
    data.cashLog = this.cashLog;
    data.fans = this.fans;
    data.fansChange = this.fansChange;
    data.flags = this.flags;
    data.conferenceStandFactor = this.conferenceStandFactor;
    data.notifications = this.notifications.map((item) => {
      return item.save();
    });
    data.activeNotifications = this.activeNotifications.map((item) => {
      return item.save();
    });
    data.sidebarNotifications = this.sidebarNotifications.map((item) => {
      return item.save();
    });
    data.licencedPlatforms = this.licencedPlatforms.map((item) => {
      return runtimeGlobals.PlatformsSerializer.save(item);
    });
    data.availablePlatforms = this.availablePlatforms.map((item) => {
      return runtimeGlobals.PlatformsSerializer.save(item);
    });
    data.staff = this.staff.map((item) => {
      return item.save();
    });
    data.maxStaff = this.maxStaff;
    data.workstations = WorkstationService.serializeCompanyWorkstations(this);
    this.currentGame && (data.currentGame = this.currentGame.save());
    data.currentWeek = this.currentWeek;
    data.gameLog = this.gameLog.map((item) => {
      return item.save();
    });
    data.trashedGames = this.trashedGames.map((item) => {
      return item.save();
    });
    data.topics = this.topics.map((item) => {
      return runtimeGlobals.TopicsSerializer.save(item);
    });
    data.tutorialMessagesShown = this.tutorialMessagesShown;
    data.scheduledStoriesShown = this.scheduledStoriesShown;
    data.triggerNotificationsShown = this.triggerNotificationsShown;
    data.researchPoints = this.researchPoints;
    data.researchEnabled = this.researchEnabled;
    data.trainingEnabled = this.trainingEnabled;
    data.availableResearch = this.availableResearch.map((item) => {
      return item.id;
    });
    data.researchCompleted = this.researchCompleted.map((item) => {
      return item.id;
    });
    data.engines = this.engines.map((item) => {
      return runtimeGlobals.EngineSerializer.save(item);
    });
    data.engineParts = this.engineParts.map((item) => {
      return runtimeGlobals.EnginePartsSerializer.save(item);
    });
    data.specialItems = this.specialItems.map((item) => {
      return runtimeGlobals.FeatureSerializer.save(item);
    });
    data.features = this.features.map((item) => {
      return runtimeGlobals.FeatureSerializer.save(item);
    });
    data.topScoreAchievements = this.topScoreAchievements;
    data.lastTopScore = this.lastTopScore;
    data.previousTopScore = this.previousTopScore;
    data.lastTopScoreWeek = this.lastTopScoreWeek;
    data.lastTopScoreGameSize = this.lastTopScoreGameSize;
    data.lastTopScoreIncrease = this.lastTopScoreIncrease;
    this.rndCrew &&
      (data.rndCrew = this.rndCrew.map((item) => {
        return item.save();
      }));
    this.hwCrew &&
      (data.hwCrew = this.hwCrew.map((item) => {
        return item.save();
      }));
    data.currentLevel = this.currentLevel;
    data.conferenceHype = this.conferenceHype;
    data.seed = this.seed;
    data.randomCalled = this.randomCalled;
    // QUIRK gốc: levelOverlay đọc từ global VisualsManager chứ không từ this.
    runtimeGlobals.VisualsManager.levelOverlay &&
      (data.levelOverlay = runtimeGlobals.VisualsManager.levelOverlay.saveState());
    data.knowledge = this.knowledge;
    data.eventTriggerCounts = this.eventTriggerCounts;
    data.mods = this.mods;
    return data;
  };
})();

publishRuntime({
  get Company() {
    return Company;
  },
  set Company(value) {
    Company = value;
  },
});

export { Company };
