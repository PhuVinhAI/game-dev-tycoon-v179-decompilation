/**
 * Missions — catalog mission phát triển game (3 stage x 3 mission: Engine,
 * Gameplay, Story… với technologyFactor/designFactor/genreWeightings) +
 * 4 chiến dịch marketing + preparation/BugFixing.
 * Logic chính:
 * - getGenreWeighting: trọng số mission theo genre (có override theo topic).
 * - getRepeatMissionModifier: phạt lặp lại mission trong cùng game (0.7/0.3).
 * - executePublishingMission: tính hype cộng thêm từ chiến dịch marketing
 *   (tối ưu nhất khi tiến độ game ~70%).
 */
"use strict";
import { General } from "./general.js";
import { GameManager } from "../../core/game-manager.js";
import { GameGenre } from "../models/game-genre.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let Missions = {
  BASE_POINTS: 5,
  BASE_RESEARCH_POINTS: 1.5,
  BASE_DURATION: 1800,
  BASE_ENGINE_DURATION: 1500,
  PREP_DURATION: 1e3,
  FINISH_DURATION: 1e3,
};
(function () {
  // Hệ số tổng quát của mission: trọng số genre x bonus theo level mission
  Missions.getGeneralFactor = function (company, mission) {
    const missionDef = General.getMission(mission.id);
    if ("preparation" === missionDef.type || "BugFixing" === missionDef.type) return 1;
    const bonusFactor = runtimeGlobals.LevelCalculator.getLevelBonusFactor(missionDef.experience);
    // Quirk gốc: truyền currentGame 2 lần (tham số thứ 3 bị getGenreWeighting bỏ qua)
    return (
      Missions.getGenreWeighting(missionDef, company.currentGame, company.currentGame) * bonusFactor
    );
  };
  // Phạt khi lặp mission trong cùng game: lần 2 = 70%, lần 3+ = 30%
  Missions.getRepeatMissionModifier = function (company, mission) {
    let modifier = 1,
      repeats = 0,
      game = company.currentGame;
    game.featureLog &&
      ((repeats = game.featureLog.count(function (entry) {
        return entry.id === mission.id;
      })),
      1 === repeats ? (modifier = 0.7) : 2 <= repeats && (modifier = 0.3));
    return modifier;
  };
  // Chạy chiến dịch marketing: tính hype theo hệ số lặp, độ lệch khỏi tiến độ
  // 70%, level mission, trọng số genre; sequel có thưởng/phạt riêng
  Missions.executePublishingMission = function (company, mission) {
    let game, missionDef, factor, repeatModifier, progressOffset;

    ((game = company.currentGame),
      (missionDef = General.getMission(mission.id)),
      (factor = 1),
      (repeatModifier = Missions.getRepeatMissionModifier(company, mission)),
      (factor = factor * repeatModifier),
      (progressOffset = GameManager.getCurrentGameProgress()),
      (progressOffset = Math.abs(progressOffset - 0.7)),
      (factor = factor - progressOffset / 2));
    // Quirk gốc: dòng count() dưới đây không dùng kết quả — giữ nguyên
    game.featureLog.count(function (entry) {
      return "marketing" === entry.type;
    });
    const missionLevel = runtimeGlobals.LevelCalculator.getMissionLevel(missionDef);
    factor *= (missionDef.marketingFactor / 5) * missionLevel;
    let hype =
      100 *
      factor *
      GameGenre.getGenreWeighting(game.topic.genreWeightings, game.genre, game.secondGenre);
    hype = Math.floor(0.9 * hype + 0.1 * hype * company.getRandom());
    if (game.sequelTo) {
      let sequelBonus = 0.2 * hype;
      game.flags.sequelsTooClose && (sequelBonus *= -1);
      game.flags.usesSameEngineAsSequel
        ? (sequelBonus = 0 > sequelBonus ? 2 * sequelBonus : sequelBonus / 2)
        : game.flags.hasBetterEngineThanSequel &&
          (sequelBonus = 0 > sequelBonus ? -1 * sequelBonus : 1.2 * sequelBonus);
      hype += sequelBonus;
    }
    game.hypePoints += hype;
    game.costs += missionDef.cost;
    company.adjustCash(-missionDef.cost, missionDef.name);
    "game hype: {0}. delta: {1}. factor contribution of mission: {2}"
      .format(game.hypePoints, hype, factor)
      .log();
    game.featureLog.push(missionDef);
  };
  // Quirk gốc: hàm này tham chiếu global `game` không tồn tại — có thể chưa
  // từng được gọi; giữ nguyên để không đổi hành vi
  Missions.getTopicMissionOverrides = function (mission, topic) {
    if (topic.missionOverrides) {
      let missionDef = mission;
      missionDef.genreWeightings ||
        (missionDef = Missions.getAllMissions().first(function (candidate) {
          return candidate.id === missionDef.id;
        }));
      const overrides = [],
        missionIndex = Missions.DevMissions.indexOf(missionDef);
      if (-1 != missionIndex)
        for (let topicOverrides = game.topic.missionOverrides, i = 0; i < topicOverrides.length; i++)
          overrides.push(topicOverrides[i][missionIndex]);
      return overrides;
    }
  };
  // Trọng số genre của mission, có áp override theo topic của game (nếu có)
  Missions.getGenreWeighting = function (mission, game) {
    let genre = game.genre,
      secondGenre = game.secondGenre,
      missionDef = mission;
    missionDef.genreWeightings ||
      (missionDef = Missions.getAllMissions().first(function (candidate) {
        return candidate.id === missionDef.id;
      }));
    const weightings = missionDef.genreWeightings.slice();
    if (game.topic.missionOverrides) {
      const missionIndex = Missions.DevMissions.indexOf(missionDef);
      if (-1 != missionIndex)
        for (let overrides = game.topic.missionOverrides, i = 0; i < overrides.length; i++) {
          let override = overrides[i][missionIndex];
          override && (weightings[i] = override);
        }
    }
    return GameGenre.getGenreWeighting(weightings, genre, secondGenre);
  };
  Missions.getMissionWithId = function (id) {
    return Missions.getAllMissions().first(function (mission) {
      return mission.id === id;
    });
  };
  Missions.Stage1Missions = [
    {
      id: "Engine",
      name: "Engine".localize(),
      description: "Improves the game engine.".localize(),
      technologyFactor: 0.8,
      designFactor: 0.2,
      genreWeightings: [
        1, 0.7, 0.7, 0.9, 0.9, 1, 0.8, 0.8, 1, 0.6, 1, 0.8, 0.9, 0.7, 0.6, 0.6, 0.9, 0.9, 0.9, 1,
      ],
      percentage: 33.333333333333336,
      missionType: "dev",
      level: 1,
      experience: 0,
    },
    {
      id: "Gameplay",
      name: "Gameplay".localize(),
      description: "Improves the gameplay.".localize(),
      technologyFactor: 0.2,
      designFactor: 0.8,
      genreWeightings: [0.9, 0.8, 0.9, 1, 1, 0.9, 1, 1, 1, 1, 1, 0.9, 0.9, 1, 0.9, 1, 1, 0.9, 1, 1],
      percentage: 33.333333333333336,
      missionType: "dev",
      level: 1,
      experience: 0,
    },
    {
      id: "Story/Quests",
      name: "Story/Quests".localize(),
      description: "Work on the story and quests.".localize(),
      technologyFactor: 0.2,
      designFactor: 0.8,
      genreWeightings: [
        0.7, 1, 1, 0.8, 0.8, 0.7, 0.7, 0.8, 0.7, 0.9, 0.7, 0.9, 0.8, 0.8, 1, 0.7, 0.8, 0.8, 0.7, 0.6,
      ],
      percentage: 33.333333333333336,
      missionType: "dev",
      level: 1,
      experience: 0,
    },
  ];
  Missions.Stage2Missions = [
    {
      id: "Dialogs",
      name: "Dialogues".localize(),
      description: "Work on the dialogues.".localize(),
      technologyFactor: 0.1,
      designFactor: 0.9,
      genreWeightings: [
        0.6, 1, 1, 0.7, 0.7, 0.6, 0.6, 0.6, 0.6, 0.9, 0.6, 0.8, 0.8, 0.7, 1, 0.7, 0.8, 0.8, 0.8, 0.6,
      ],
      percentage: 33.333333333333336,
      missionType: "dev",
      level: 1,
      experience: 0,
    },
    {
      id: "Level Design",
      name: "Level Design".localize(),
      description: "Improves the level design.".localize(),
      technologyFactor: 0.6,
      designFactor: 0.4,
      genreWeightings: [
        0.9, 0.8, 0.9, 0.9, 1, 0.9, 1, 1, 0.9, 1, 0.9, 0.9, 1, 1, 0.9, 1, 1, 0.9, 0.9, 0.9,
      ],
      percentage: 33.333333333333336,
      missionType: "dev",
      level: 1,
      experience: 0,
    },
    {
      id: "AI",
      name: "Artificial Intelligence".localize(),
      description: "Improves the AI.".localize(),
      technologyFactor: 0.8,
      designFactor: 0.2,
      genreWeightings: [
        1, 0.7, 0.8, 1, 0.9, 1, 0.8, 0.8, 0.9, 0.6, 0.9, 0.8, 0.9, 0.8, 0.6, 0.6, 0.9, 0.9, 1, 1,
      ],
      percentage: 33.333333333333336,
      missionType: "dev",
      level: 1,
      experience: 0,
    },
  ];
  Missions.Stage3Missions = [
    {
      id: "World Design",
      name: "World Design".localize(),
      description: "Work on the world design.".localize(),
      technologyFactor: 0.4,
      designFactor: 0.6,
      genreWeightings: [
        0.8, 1, 1, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.9, 0.9, 0.8, 0.8, 0.7, 1, 1, 0.9, 0.9,
      ],
      percentage: 33.333333333333336,
      missionType: "dev",
      level: 1,
      experience: 0,
    },
    {
      id: "Graphic",
      name: "Graphic".localize(),
      description: "Improves the graphics.".localize(),
      technologyFactor: 0.5,
      designFactor: 0.5,
      genreWeightings: [1, 0.9, 0.9, 1, 0.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.8, 1, 0.9, 1, 0.9, 1],
      percentage: 33.333333333333336,
      missionType: "dev",
      level: 1,
      experience: 0,
    },
    {
      id: "Sound",
      name: "Sound".localize(),
      description: "Improves the sound.".localize(),
      technologyFactor: 0.4,
      designFactor: 0.6,
      genreWeightings: [
        0.9, 0.8, 0.8, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 1, 0.9, 1, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9,
      ],
      percentage: 33.333333333333336,
      missionType: "dev",
      level: 1,
      experience: 0,
    },
  ];
  Missions.Stage4Missions = [
    {
      id: "Performance Optimization",
      name: "Performance Optimization".localize(),
      description: "Optimize the game for release.".localize(),
      technologyFactor: 0.8,
      designFactor: 0.2,
      genreWeightings: [1, 0.8, 0.9, 1, 1, 1, 0.9, 1, 1, 0.7, 1, 0.9, 1, 0.9, 0.7, 0.8, 1, 1, 1, 1],
      percentage: 33.333333333333336,
      missionType: "dev",
      level: 1,
      experience: 0,
    },
    {
      id: "QA & Playtesting",
      name: "QA & Playtesting".localize(),
      description: "Test the game and reduce bugs.".localize(),
      technologyFactor: 0.4,
      designFactor: 0.6,
      genreWeightings: [1, 1, 1, 1, 1, 1, 1, 1, 1, 0.9, 1, 1, 1, 1, 1, 0.9, 1, 1, 1, 1],
      percentage: 33.333333333333336,
      missionType: "dev",
      level: 1,
      experience: 0,
    },
    {
      id: "Accessibility & Localization",
      name: "Accessibility & Localization".localize(),
      description: "Improve accessibility and localization.".localize(),
      technologyFactor: 0.3,
      designFactor: 0.7,
      genreWeightings: [
        0.9, 1, 1, 0.9, 0.9, 0.8, 0.9, 0.9, 0.8, 1, 0.8, 1, 1, 1, 1, 1, 0.9, 1, 0.9, 0.8,
      ],
      percentage: 33.333333333333336,
      missionType: "dev",
      level: 1,
      experience: 0,
    },
  ];
  Missions.DevMissions = Missions.Stage1Missions.concat(
    Missions.Stage2Missions.concat(Missions.Stage3Missions.concat(Missions.Stage4Missions))
  );
  Missions.MarketingMissions = [
    {
      id: "MagazineMarketing",
      name: "Advertise in magazines".localize(),
      shortName: "Magazines".localize("short name"),
      description:
        "Advertise in gaming magazines to get the game well known before it hits the shelves.".localize(),
      marketingFactor: 0.5,
      cost: 5e4,
    },
    {
      id: "DemosMarketing",
      name: "Magazines & Demos".localize(),
      shortName: "Magazines & Demos".localize("short name"),
      description:
        "Advertise in gaming magazines and distribute demos of the game to give players an opportunity to try the game.".localize(),
      marketingFactor: 1,
      cost: 15e4,
    },
    {
      id: "Marketing Campaign",
      name: "Small Marketing Campaign".localize(),
      shortName: "Small Campaign".localize("short name"),
      description:
        "Start a global marketing campaign including magazine ads, demos and interviews.".localize(),
      marketingFactor: 1.5,
      cost: 5e5,
    },
    {
      id: "Marketing CampaignXL",
      name: "Large Marketing Campaign".localize(),
      shortName: "Large Campaign".localize("short name"),
      description:
        "Start a global marketing campaign to promote the game far and wide. Organize exclusive reviews, behind the scenes reports, TV trailers and more.".localize(),
      marketingFactor: 2,
      cost: 2e6,
    },
  ];
  Missions.PreparationMission = { id: "preparation", missionType: "preparation" };
  Missions.BugFixingMission = { id: "BugFixing", missionType: "BugFixing" };
  Missions.Stage1Missions.forEach((mission) => {
    mission.missionType = "dev";
    mission.level = 1;
    mission.experience = 0;
  });
  Missions.Stage2Missions.forEach((mission) => {
    mission.missionType = "dev";
    mission.level = 1;
    mission.experience = 0;
  });
  Missions.Stage3Missions.forEach((mission) => {
    mission.missionType = "dev";
    mission.level = 1;
    mission.experience = 0;
  });
  Missions.Stage4Missions.forEach((mission) => {
    mission.missionType = "dev";
    mission.level = 1;
    mission.experience = 0;
  });
  Missions.MarketingMissions.forEach((mission) => {
    mission.missionType = "marketing";
    mission.level = 1;
    mission.experience = 0;
  });
  Missions.getAllMissions = function () {
    return Missions.Stage1Missions.concat(
      Missions.Stage2Missions.concat(
        Missions.Stage3Missions.concat(
          Missions.Stage4Missions.concat(Missions.MarketingMissions).concat([
            Missions.PreparationMission,
            Missions.BugFixingMission,
          ])
        )
      )
    );
  };
})();
("use strict");

publishRuntime({
  get Missions() {
    return Missions;
  },
  set Missions(value) {
    Missions = value;
  },
});

export { Missions };
