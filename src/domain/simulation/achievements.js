/**
 * domain/simulation/achievements.js — Định nghĩa & kiểm tra achievement.
 * Định nghĩa global: Achievements.
 *
 * Mỗi achievement là 1 object có .id trong namespace (getAllItems gom tất cả):
 *   { id, title, description, tint (màu), value (điểm), hidden, canEarnMultiple,
 *     isAchieved(company)?, completed()? }
 * - isAchieved: kiểm tra điều kiện mỗi lần checkForNew chạy (mỗi tuần/sự kiện).
 * - Không có isAchieved: trao thủ công qua Achievements.activate(...) ở nơi khác
 *   (vd: hireSomeoneFamous, cake, fanBoy, finishedGame...).
 * - Trạng thái đạt được lưu trong DataStore settings (xuyên save).
 *
 * QUIRK gốc (giữ nguyên, KHÔNG sửa):
 * - Tên hàm public sai chính tả: getWidthId (đúng ra getWithId).
 * - Nhiều isAchieved tái sử dụng tham số company làm "game mới nhất":
 *   (company = company.gameLog.last()) — pattern minifier, gặp ở nhiều nơi.
 * - lvl3Poster2 / lvl4Poster3: bản gốc bị ưu tiên toán tử làm nhánh "|| ...
 *   === company.title" nằm ngoài phép &&. Bản này giữ ý nghĩa so khớp tên nhưng
 *   guard gameLog rỗng vì dev-mod có thể nhảy thẳng lên level 3/4 để kiểm thử.
 * - perfectGame/perfectGame11: isAchieved CÓ SIDE-EFFECT (tự gán flags.pGAEarned)
 *   và 2 achievement dùng CHUNG cờ pGAEarned -> mỗi game chỉ nhận 1 trong 2.
 * - Key "fanBoy" nhưng id là "fanboy" (chữ thường) — giữ nguyên.
 */

import { DataStore } from "../../persistence/data-store.js";
import { GameManager } from "../../core/game-manager.js";
import { GameGenre } from "../models/game-genre.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let Achievements = {};
(function () {
  let achievements = Achievements,
    // (gốc: var b) Danh sách id đã được activate() trong phiên này nhưng chưa
    // hiển thị — checkForNew sẽ nhặt ra để show popup.
    activatedIds = [];
  // Xoá toàn bộ achievement đã đạt.
  achievements.resetAchievements = function () {
    DataStore.getAchievements().achieved = [];
    activatedIds = [];
  };
  // Ghi nhận đã đạt: lưu vào DataStore (kèm timestamp), chạy callback completed rồi lưu settings.
  achievements.complete = function (achievement) {
    achievements.areAchievementsDisabled() ||
      (DataStore.getAchievements().achieved.push({ id: achievement.id, time: Date.now() }),
      achievement.completed && achievement.completed(),
      DataStore.saveSettings());
  };
  // Kích hoạt achievement (trao thủ công): đưa id vào hàng đợi để checkForNew hiển thị.
  achievements.activate = function (achievement) {
    if (!achievements.areAchievementsDisabled() && -1 == activatedIds.indexOf(achievement.id)) {
      activatedIds.push(achievement.id);
    }
  };
  // Đã đạt achievement này chưa? (đọc từ DataStore settings)
  achievements.hasAchieved = function (achievement) {
    return (
      undefined !=
      DataStore.getAchievements().achieved.first(function (entry) {
        return entry.id === achievement.id;
      })
    );
  };
  achievements.areAchievementsDisabled = function () {
    return GameManager.flags.achievementsDisabled;
  };
  // Quét tìm achievement mới đạt được: chưa có trong DataStore và (điều kiện
  // isAchieved thoả mãn hoặc đã được activate thủ công trong phiên này).
  achievements.checkForNew = function (company) {
    let newlyAchieved, items, achievedIds, i;

    if (achievements.areAchievementsDisabled() || !company) return [];
    for (
      newlyAchieved = [],
        items = achievements.getAllItems(),
        achievedIds = DataStore.getAchievements().achieved.map((entry) => {
          return entry.id;
        }),
        i = 0;
      i < items.length;
      i++
    ) {
      let item = items[i];
      -1 == achievedIds.indexOf(item.id) &&
        (item.isAchieved && item.isAchieved(company)
          ? newlyAchieved.push(item)
          : -1 != activatedIds.indexOf(item.id) && newlyAchieved.push(item));
    }
    return newlyAchieved;
  };
  // Gom mọi object có .id trong namespace (cho phép mod thêm achievement).
  achievements.getAllItems = function () {
    let items = [],
      key;
    for (key in achievements)
      if (achievements.hasOwnProperty(key)) {
        let member = achievements[key];
        undefined != member.id && items.push(member);
      }
    return items;
  };
  // Tìm achievement theo id. QUIRK gốc: tên hàm sai chính tả (Width thay vì With).
  achievements.getWidthId = function (id) {
    return achievements.getAllItems().first(function (item) {
      return item.id === id;
    });
  };
  // tint/value (gốc: c, f) là "biến chạy" được gán lại trước mỗi nhóm achievement
  // — nhóm xanh lá 10 điểm, vàng 50, đỏ sậm 100, cam easter-egg 150...
  let tint = "#78BA00",
    value = 10;
  achievements.goodCombo = {
    id: "goodCombo",
    title: "Good Judgement".localize("achievement title"),
    description: "Create a game with a good topic/genre combination.".localize("achievement"),
    isAchieved: function (company) {
      return (company = company.gameLog.last())
        ? 1 ===
            GameGenre.getGenreWeighting(
              company.topic.genreWeightings,
              company.genre,
              company.secondGenre
            )
        : false;
    },
    tint: tint,
    value: value,
  };
  achievements.cult = {
    id: "cult",
    title: "Cult Status".localize("achievement title"),
    description: "Set a new standard for the early gaming industry.".localize("achievement"),
    // Đạt top score lần thứ 3 và game đó vẫn đang bán.
    isAchieved: function (company) {
      const lastGame = company.gameLog.last();
      return lastGame &&
        3 === company.topScoreAchievements &&
        lastGame.flags.topScore &&
        lastGame.isOnSale()
        ? true
        : false;
    },
    tint: tint,
    value: value,
  };
  achievements.engine100K = {
    id: "engine100K",
    title: "100K Engine".localize("achievement title"),
    description: "Invest over 100K in a new game engine.".localize("achievement"),
    isAchieved: function (company) {
      return company.engines.some((engine) => {
        return 1e5 < engine.costs;
      });
    },
    tint: tint,
    value: value,
  };
  achievements.engine500K = {
    id: "engine500K",
    title: "500K Engine".localize("achievement title"),
    description: "Invest over 500K in a new game engine.".localize("achievement"),
    isAchieved: function (company) {
      return company.engines.some((engine) => {
        return 5e5 < engine.costs;
      });
    },
    tint: tint,
    value: value,
  };
  achievements.engine1M = {
    id: "engine1M",
    title: "1M Engine".localize("achievement title"),
    description: "Invest over one million in a new game engine.".localize("achievement"),
    isAchieved: function (company) {
      return company.engines.some((engine) => {
        return 1e6 < engine.costs;
      });
    },
    tint: tint,
    value: value,
  };
  tint = "#FDD017";
  value = 50;
  achievements.gold = {
    id: "gold",
    title: "Gold".localize("achievement title"),
    description: "Sell half a million copies of a game without the help of a publisher.".localize(
      "achievement"
    ),
    isAchieved: function (company) {
      return company.gameLog.some((game) => {
        return !game.flags.royaltyRate && 5e5 <= game.unitsSold;
      })
        ? true
        : false;
    },
    tint: tint,
    value: value,
  };
  achievements.platinum = {
    id: "platinum",
    title: "Platinum".localize("achievement title"),
    description: "Sell one million copies of a game without the help of a publisher.".localize(
      "achievement"
    ),
    isAchieved: function (company) {
      return company.gameLog.some((game) => {
        return !game.flags.royaltyRate && 1e6 <= game.unitsSold;
      })
        ? true
        : false;
    },
    tint: "#E5E4E2",
    value: 80,
  };
  achievements.diamond = {
    id: "diamond",
    title: "Diamond".localize("achievement title"),
    description: "Sell ten million copies of a game without the help of a publisher.".localize(
      "achievement"
    ),
    isAchieved: function (company) {
      return company.gameLog.some((game) => {
        return !game.flags.royaltyRate && 1e7 <= game.unitsSold;
      })
        ? true
        : false;
    },
    tint: "white",
    value: 100,
  };
  achievements.unobtainium = {
    id: "unobtainium",
    title: "Unobtainium (seriously?)".localize(
      "achievement title, refers to unobtanium, mocks the name of the rare mineral in the movie Avatar"
    ),
    description: "Sell one hundred million copies of a game without the help of a publisher.".localize(
      "achievement"
    ),
    isAchieved: function (company) {
      return company.gameLog.some((game) => {
        return !game.flags.royaltyRate && 1e8 <= game.unitsSold;
      })
        ? true
        : false;
    },
    tint: "#F4F4F4",
    value: 250,
    hidden: true,
  };
  // qualityFactor 1 = nhân vật level 5; 2 = level 10.
  achievements.professional = {
    id: "professional",
    title: "Professional".localize("achievement title"),
    description: "Reach level 5 with a character.".localize("achievement"),
    isAchieved: function (company) {
      return company.staff.some((staffMember) => {
        return 1 == staffMember.qualityFactor;
      });
    },
    tint: tint,
    value: value,
  };
  achievements.legend = {
    id: "legend",
    title: "Legend".localize("achievement title"),
    description: "Reach level 10 with a character.".localize("achievement"),
    isAchieved: function (company) {
      return company.staff.some((staffMember) => {
        return 2 == staffMember.qualityFactor;
      });
    },
    tint: tint,
    value: 100,
  };
  // Có cả nhân viên nam và nữ (bỏ qua nhân vật chính ở index 0).
  achievements.diversity = {
    id: "diversity",
    title: "Diversity".localize("achievement title"),
    description: "Have male and female staff.".localize("achievement"),
    isAchieved: function (company) {
      for (let firstSex, i = 1; i < company.staff.length; i++) {
        let sex = company.staff[i].sex;
        undefined === firstSex && (firstSex = sex);
        if (sex != firstSex) return true;
      }
      return false;
    },
    tint: tint,
    value: value,
  };
  achievements.hireSomeoneFamous = {
    id: "hireSomeoneFamous",
    title: "Famous".localize("achievement title"),
    description: "Hire someone famous.".localize("achievement"),
    tint: tint,
    value: value,
  };
  achievements.fullHouse = {
    id: "fullHouse",
    title: "Full House".localize("achievement title"),
    description: "Have the maximum number of employees.".localize("achievement"),
    isAchieved: function (company) {
      return 7 === company.staff.length;
    },
    tint: tint,
    value: value,
  };
  achievements.finishedGame = {
    id: "finishedGame",
    title: "Tech Industry Tycoon".localize(),
    description: "Finish Tech Industry Tycoon.".localize("achievement"),
    tint: tint,
    value: 200,
  };
  // Đạt level 2 trong "pirate mode" (chế độ kích hoạt khi chơi bản crack).
  achievements.piracyLevel2 = {
    id: "piracyLevel2",
    title: "Statistical Anomaly".localize(),
    description: "Reach level 2 in pirate mode.".localize("achievement"),
    tint: tint,
    value: 100,
    isAchieved: function (company) {
      return company.flags.pirateMode && 2 == company.currentLevel;
    },
  };
  tint = "#4E0000";
  // isAchieved có SIDE-EFFECT: gán pGAEarned (chung cờ với perfectGame11 — xem đầu file).
  achievements.perfectGame = {
    id: "perfectGame",
    title: "Perfect Game".localize("achievement title"),
    description: "Release a game with a clean score of 10.".localize("achievement"),
    isAchieved: function (company) {
      return (company = company.gameLog.last()) &&
        10 ===
          company.reviews.average(function (review) {
            return review.score;
          }) &&
        company.isOnSale() &&
        !company.flags.pGAEarned
        ? (company.flags.pGAEarned = true)
        : false;
    },
    tint: tint,
    value: 100,
    canEarnMultiple: true,
  };
  achievements.perfectGame11 = {
    id: "perfectGame11",
    title: "Turn it up to 11".localize("achievement title"),
    description: "Get a reviewer to give you a 11/10 rating.".localize("achievement"),
    isAchieved: function (company) {
      return (company = company.gameLog.last()) &&
        10 <
          company.reviews.average(function (review) {
            return review.score;
          }) &&
        (company.isOnSale() || company.soldOut) &&
        !company.flags.pGAEarned
        ? (company.flags.pGAEarned = true)
        : false;
    },
    tint: tint,
    value: 100,
    canEarnMultiple: true,
  };
  achievements.againstAllOdds = {
    id: "againstAllOdds",
    title: "Against all odds".localize("achievement title"),
    description: "Beat all odds and finish the game in pirate mode.".localize("achievement"),
    tint: tint,
    value: 100,
    canEarnMultiple: true,
  };
  tint = "#F4B300";
  value = 150;
  // Nhóm easter egg: isAchieved trả false cố định ở 2 cái đầu (trao qua activate),
  // các poster kiểm tra tên game nhại các tựa kinh điển; completed() kích hoạt
  // thêm achievement "Detective" (easterEggs).
  achievements.easterEggs = {
    id: "easterEggs",
    title: "Detective".localize("achievement title"),
    description: "Find at least one of the easter eggs in the game.".localize("achievement"),
    isAchieved: function (company) {
      return false;
    },
    tint: tint,
    value: value,
  };
  achievements.lvl1EasterEgg = {
    id: "lvl1EasterEgg",
    title: "Treasure Hunter".localize("achievement title"),
    description: "Activate the hidden treasure in the garage.".localize("achievement"),
    isAchieved: function (company) {
      return false;
    },
    tint: tint,
    value: value,
    hidden: true,
    completed: function () {
      achievements.activate(achievements.easterEggs);
    },
  };
  // Wing Commander
  achievements.lvl2Poster1 = {
    id: "lvl2Poster1",
    title: "Bluehair reporting for space duty".localize(
      "achievement refers to Wing Commander, leave 'Bluehair'"
    ),
    description: "Little known fact: Cats go all aggro in space.".localize(
      "achievement refers to Wing Commander"
    ),
    isAchieved: function (company) {
      return 2 != company.currentLevel
        ? false
        : (company = company.gameLog.last()) &&
            ("Wing Commander" === company.title || "wing commander" === company.title);
    },
    tint: tint,
    value: value,
    hidden: true,
    completed: function () {
      achievements.activate(achievements.easterEggs);
    },
  };
  // Doom
  achievements.lvl2Poster2 = {
    id: "lvl2Poster2",
    title: "Welcome to Mars".localize("achievement title, refers to Doom"),
    description: "How did I get here? Why is there a chainsaw? Who cares!".localize(
      "achievement refers to Doom"
    ),
    isAchieved: function (company) {
      return 2 != company.currentLevel
        ? false
        : (company = company.gameLog.last()) &&
            ("doom" === company.title || "DOOM" === company.title || "Doom" === company.title);
    },
    tint: tint,
    value: value,
    hidden: true,
    completed: function () {
      achievements.activate(achievements.easterEggs);
    },
  };
  // Half-Life
  achievements.lvl3Poster1 = {
    id: "lvl3Poster1",
    title: "Best ride to work ever".localize("achievement title, referes to half life"),
    description: "Workplace safety anyone?".localize("achievement referes to half life"),
    isAchieved: function (company) {
      return 3 != company.currentLevel
        ? false
        : (company = company.gameLog.last())
          ? ((company = company.title.toLowerCase()),
            "half life" === company || "half-life" === company)
          : false;
    },
    tint: tint,
    value: value,
    hidden: true,
    completed: function () {
      achievements.activate(achievements.easterEggs);
    },
  };
  // Theme Hospital. QUIRK gốc: vế "|| 'theme hospital' === ..." nằm ngoài && (xem đầu file).
  achievements.lvl3Poster2 = {
    id: "lvl3Poster2",
    title: "Welcome to your hospital".localize("achievement title, refers to Theme Hospital"),
    description: "Patients are reminded not to die in the corridors.".localize(
      "achievement refers to Theme Hospital, use official translation for this."
    ),
    isAchieved: function (company) {
      return 3 != company.currentLevel
        ? false
        : (company = company.gameLog.last())
          ? "Theme Hospital" === company.title || "theme hospital" === company.title
          : false;
    },
    tint: tint,
    value: value,
    hidden: true,
    completed: function () {
      achievements.activate(achievements.easterEggs);
    },
  };
  // Halo (chỉ cần tên bắt đầu bằng "halo")
  achievements.lvl4Poster1 = {
    id: "lvl4Poster1",
    title: "Welcome Chief".localize("achievement title, refers to Halo"),
    description: "This world is round but different.".localize("achievement refers to Halo"),
    isAchieved: function (company) {
      return 4 == company.currentLevel && company.flags.rndLabUnlocked
        ? (company = company.gameLog.last()) && 0 === company.title.toLowerCase().indexOf("halo")
        : false;
    },
    tint: tint,
    value: value,
    hidden: true,
    completed: function () {
      achievements.activate(achievements.easterEggs);
    },
  };
  // Star Citizen (Chris Roberts)
  achievements.lvl4Poster2 = {
    id: "lvl4Poster2",
    title: "The sky is not the limit.".localize("achievement title, refers to Star Citizen"),
    description: "Welcome back Chris. We've missed you.".localize(
      "achievement refers to Chris Roberts"
    ),
    isAchieved: function (company) {
      return 4 == company.currentLevel && company.flags.rndLabUnlocked
        ? (company = company.gameLog.last()) && "star citizen" === company.title.toLowerCase()
        : false;
    },
    tint: tint,
    value: value,
    hidden: true,
    completed: function () {
      achievements.activate(achievements.easterEggs);
    },
  };
  // Okami. QUIRK gốc: 2 vế "|| ... === company.title" nằm ngoài && (xem đầu file).
  achievements.lvl4Poster3 = {
    id: "lvl4Poster3",
    title: "Painting with nature.".localize("achievement title, refers to Okami"),
    description: "Pay homage to a specific Japanese video game.".localize(
      "achievement refers to Okami"
    ),
    isAchieved: function (company) {
      return 4 == company.currentLevel && company.flags.rndLabUnlocked
        ? (company = company.gameLog.last())
          ? "okami" === company.title.toLowerCase() ||
            "\u014ckami" === company.title ||
            "\u5927\u795e" === company.title
          : false
        : false;
    },
    tint: tint,
    value: value,
    hidden: true,
    completed: function () {
      achievements.activate(achievements.easterEggs);
    },
  };
  // Làm chính game "Tech Industry Tycoon" (topic Tech Industry + genre Simulation).
  achievements.inception = {
    id: "inception",
    title: "Inception".localize("achievement title"),
    description: "Develop the game within the game.".localize("achievement, inception"),
    isAchieved: function (company) {
      return (company = company.gameLog.last()) &&
        company.isOnSale() &&
        company.genre.id === GameGenre.Simulation.id &&
        "Tech Industry" === company.topic.id &&
        "Tech Industry Tycoon" === company.title
        ? true
        : false;
    },
    tint: tint,
    value: value,
  };
  // QUIRK gốc: key là fanBoy nhưng id là "fanboy" (chữ thường).
  achievements.fanBoy = {
    id: "fanboy",
    title: "Fan".localize(),
    description: "Pick an inspired company name.".localize("achievement"),
    tint: tint,
    value: 50,
  };
  value = 70;
  tint = "#00AAAA";
  // Game điểm >=7 ở đủ các genre lõi có mặt ngay đầu timeline.
  achievements.versatile = {
    id: "versatile",
    title: "Versatile".localize("achievement title"),
    description: "Release a successful game in each of the core launch genres.".localize("achievement"),
    isAchieved: function (company) {
      for (
        let remainingGenres = [
            GameGenre.Action,
            GameGenre.Adventure,
            GameGenre.RPG,
            GameGenre.Simulation,
            GameGenre.Strategy,
            GameGenre.Shooter,
          ],
          i = 0;
        i < company.gameLog.length;
        i++
      ) {
        if (0 == remainingGenres.length) return true;
        let game = company.gameLog[i];
        7 <= game.score &&
          -1 != remainingGenres.indexOf(game.genre) &&
          remainingGenres.remove(game.genre);
      }
      return false;
    },
    tint: tint,
    value: value,
  };
  achievements.cake = {
    id: "cake",
    title: "Eat Cake".localize("achievement title"),
    description: "Show them red barrels some action.".localize("achievement"),
    tint: tint,
    value: 100,
  };
  tint = "#FF981D";
  value = 100;
  achievements.admirer = {
    id: "admirer",
    title: "Admirer".localize("achievement title"),
    description: "Fun fact: We almost named our company Megaflop Productions!".localize(
      "achievement, leave 'Megaflop Productions'"
    ),
    tint: "green",
    hidden: true,
    value: value,
  };
  achievements.writersBlock = {
    id: "writersBlock",
    title: "Writer's Block".localize("achievement title"),
    description: "Naming games is sometimes difficult.".localize("achievement"),
    isAchieved: function (company) {
      return false;
    },
    tint: tint,
    value: 20,
    hidden: true,
  };
})();

publishRuntime({
  get Achievements() {
    return Achievements;
  },
  set Achievements(value) {
    Achievements = value;
  },
});

export { Achievements };
