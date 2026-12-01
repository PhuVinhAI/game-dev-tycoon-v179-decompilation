/**
 * LevelCalculator — toán XP/cấp độ thuần túy.
 *
 * Tính cấp độ (level) từ điểm kinh nghiệm (XP) cho: feature nghiên cứu,
 * engine part và mission. Dùng chung một bảng ngưỡng XP_THRESHOLDS.
 * Phụ thuộc: Research (tra cứu item), Missions (tra cứu mission),
 * polyfills Array.last / Number.clamp, GameFlags.ghg6 (chế độ debug).
 */

import { Research } from "../content/research/items.js";
import { Missions } from "./missions.js";
import { GameFlags } from "../../boot/game-flags.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let LevelCalculator = {};
(function () {
  // Ngưỡng XP tích lũy để đạt level 2, 3, 4… (level 1 = 0 XP)
  const XP_THRESHOLDS = [350, 900, 1600, 2400, 3400, 4400, 5500, 7e3, 9500, 14e3, 2e4, 36e3, 6e4, 1e5];

  // Cấp độ hiện tại của một engine part (tra theo id)
  LevelCalculator.getEnginePartLevel = function (company, itemId) {
    return this.getLevel(this.getFeatureExperience(company, itemId));
  };

  // XP hiện có của một feature/item nghiên cứu (tham số company không dùng — giữ nguyên chữ ký gốc)
  LevelCalculator.getFeatureExperience = function (company, itemId) {
    return Research.getAllItems().first(function (item) {
      return item.id === itemId;
    }).experience;
  };

  // Cấp độ của một feature; trả 0 nếu không tìm thấy item (try/catch nuốt lỗi như bản gốc)
  LevelCalculator.getFeatureLevel = function (company, itemId) {
    let level;
    try {
      level = this.getLevel(this.getFeatureExperience(company, itemId));
    } catch (e) {
      level = 0;
    }
    return level;
  };

  // Cấp độ của một mission — nhận trực tiếp object mission hoặc id
  LevelCalculator.getMissionLevel = function (missionOrId) {
    const mission = missionOrId.id ? missionOrId : Missions.getMissionWithId(missionOrId);
    return this.getLevel(mission.experience);
  };

  // Hệ số thưởng theo cấp: level 1 = 1.0, mỗi level thêm +5% (level 11 = 1.5)
  LevelCalculator.getLevelBonusFactor = function (experience) {
    const level = LevelCalculator.getLevel(experience);
    return 1 === level ? 1 : 1 + ((level - 1) / 10) * 0.5;
  };

  // XP cần để đạt một level (hỗ trợ level lẻ — nội suy phần thập phân dưới level 5)
  LevelCalculator.getXpForLevel = function (level) {
    let wholeLevel = Math.floor(level),
      fraction = level - wholeLevel,
      xp =
        1 == wholeLevel
          ? 0
          : XP_THRESHOLDS.length < level
            ? XP_THRESHOLDS.last()
            : XP_THRESHOLDS[level - 2];
    5 > level &&
      0 != fraction &&
      (xp +=
        (1 == wholeLevel + 1
          ? 0
          : XP_THRESHOLDS.length < level
            ? XP_THRESHOLDS.last()
            : XP_THRESHOLDS[level - 2]) * fraction);
    return xp;
  };

  // Đổi XP → level (1-based). Ném lỗi ở chế độ debug nếu thiếu tham số.
  LevelCalculator.getLevel = function (experience) {
    if (GameFlags.ghg6 && undefined === experience) throw "no experience provided";
    const reachedThreshold = XP_THRESHOLDS.last(function (threshold) {
        return experience >= threshold;
      }),
      thresholdIndex = XP_THRESHOLDS.indexOf(reachedThreshold);
    return -1 == thresholdIndex ? 1 : thresholdIndex + 2;
  };

  // Level dạng số thực, vd 3.42 = level 3 + 42% đường tới level 4
  LevelCalculator.getLevelFractional = function (experience) {
    const level = LevelCalculator.getLevel(experience);
    const progressPercent = LevelCalculator.getProgressToNextLevel(experience);
    return level + progressPercent / 100;
  };

  // % tiến độ từ level hiện tại tới level kế tiếp (0–100)
  LevelCalculator.getProgressToNextLevel = function (experience) {
    const nextLevelXp = LevelCalculator.getXpToNextLevel(experience),
      currentLevelXp = LevelCalculator.getXpForLevel(LevelCalculator.getLevel(experience));
    return 0 == nextLevelXp - currentLevelXp
      ? 0
      : ((experience - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100;
  };

  // % tiến độ tới một level cụ thể, kẹp trong [0, 100]
  LevelCalculator.getProgressToLevel = function (level, experience) {
    let targetXp = LevelCalculator.getXpForLevel(level),
      previousLevelXp = 0;
    1 < level && (previousLevelXp = LevelCalculator.getXpForLevel(level - 1));
    return (((experience - previousLevelXp) / (targetXp - previousLevelXp)) * 100).clamp(0, 100);
  };

  // Tổng XP cần có để lên level kế tiếp
  LevelCalculator.getXpToNextLevel = function (experience) {
    const level = LevelCalculator.getLevel(experience);
    return XP_THRESHOLDS.length <= level ? XP_THRESHOLDS.last() : XP_THRESHOLDS[level - 1];
  };
})();

publishRuntime({
  get LevelCalculator() {
    return LevelCalculator;
  },
  set LevelCalculator(value) {
    LevelCalculator = value;
  },
});

export { LevelCalculator };
