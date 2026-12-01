/**
 * GameGenre — catalog thể loại game lõi. Mỗi genre có:
 * - id: key runtime/save.
 * - name: nhãn hiển thị.
 * - published: mốc thị trường bắt đầu dùng genre trong timeline game.
 * - goldenRatio: tỷ lệ design/tech lý tưởng; >1 nghiêng design, <1 nghiêng tech.
 *
 * Thứ tự getAll() là thứ tự của mọi mảng genreWeightings trong topic/platform/mission.
 */
"use strict";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let GameGenre = {};
(function () {
  const genericIconUrl = "./images/genre icons/generic.png";
  const genres = [
    { id: "Action", name: "Action".localize("genre"), published: "1/1/1", goldenRatio: 1.8 },
    { id: "Adventure", name: "Adventure".localize("genre"), published: "1/1/1", goldenRatio: 0.4 },
    { id: "RPG", name: "RPG".localize("genre"), published: "1/1/1", goldenRatio: 0.6 },
    { id: "Simulation", name: "Simulation".localize("genre"), published: "1/1/1", goldenRatio: 1.6 },
    { id: "Strategy", name: "Strategy".localize("genre"), published: "1/1/1", goldenRatio: 1.4 },
    {
      id: "Shooter",
      name: "Shooter".localize("genre"),
      published: "1/1/1",
      goldenRatio: 1.9,
      iconUrl: genericIconUrl,
    },
    {
      id: "Platformer",
      name: "Platformer".localize("genre"),
      published: "2/1/2",
      goldenRatio: 1.2,
      iconUrl: genericIconUrl,
    },
    {
      id: "Sports",
      name: "Sports".localize("genre"),
      published: "2/1/2",
      goldenRatio: 1.1,
      iconUrl: genericIconUrl,
    },
    {
      id: "Racing",
      name: "Racing".localize("genre"),
      published: "3/2/3",
      goldenRatio: 1.5,
      iconUrl: genericIconUrl,
    },
    {
      id: "Puzzle",
      name: "Puzzle".localize("genre"),
      published: "3/9/2",
      goldenRatio: 0.4,
      iconUrl: genericIconUrl,
    },
    {
      id: "Fighting",
      name: "Fighting".localize("genre"),
      published: "5/2/4",
      goldenRatio: 1.7,
      iconUrl: genericIconUrl,
    },
    {
      id: "Horror",
      name: "Horror".localize("genre"),
      published: "7/7/1",
      goldenRatio: 0.8,
      iconUrl: genericIconUrl,
    },
    {
      id: "Stealth",
      name: "Stealth".localize("genre"),
      published: "7/7/1",
      goldenRatio: 1.4,
      iconUrl: genericIconUrl,
    },
    {
      id: "Rhythm",
      name: "Rhythm".localize("genre"),
      published: "10/8/3",
      goldenRatio: 0.7,
      iconUrl: genericIconUrl,
    },
    {
      id: "VisualNovel",
      name: "Visual Novel".localize("genre"),
      published: "10/8/3",
      goldenRatio: 0.25,
      iconUrl: genericIconUrl,
    },
    { id: "Casual", name: "Casual".localize("genre"), published: "13/8/4", goldenRatio: 0.5 },
    {
      id: "Sandbox",
      name: "Sandbox".localize("genre"),
      published: "16/8/4",
      goldenRatio: 1,
      iconUrl: genericIconUrl,
    },
    {
      id: "Survival",
      name: "Survival".localize("genre"),
      published: "18/9/1",
      goldenRatio: 1.2,
      iconUrl: genericIconUrl,
    },
    {
      id: "MOBA",
      name: "MOBA".localize("genre"),
      published: "20/12/4",
      goldenRatio: 1.3,
      iconUrl: genericIconUrl,
    },
    {
      id: "BattleRoyale",
      name: "Battle Royale".localize("genre"),
      published: "25/3/1",
      goldenRatio: 1.8,
      iconUrl: genericIconUrl,
    },
  ];

  for (let i = 0; i < genres.length; i++) {
    GameGenre[genres[i].id] = genres[i];
  }

  GameGenre.getAll = function () {
    return genres.slice();
  };
  GameGenre.getById = function (id) {
    return GameGenre.getAll().first(function (genre) {
      return genre.id === id;
    });
  };
  GameGenre.getIndexOf = function (genre) {
    const id = "string" === typeof genre ? genre : genre && genre.id;
    for (let i = 0; i < genres.length; i++) if (genres[i].id === id) return i;
    return -1;
  };
  GameGenre.getPublishedWeek = function (genre) {
    if (!genre) return 0;
    if ("undefined" != typeof runtimeGlobals.General && runtimeGlobals.General.getWeekFromDateString)
      return runtimeGlobals.General.getWeekFromDateString(genre.published);
    const date = genre.published.split("/");
    return 48 * (date[0] - 1) + 4 * (date[1] - 1) + (date[2] - 1);
  };
  GameGenre.isAvailable = function (genre, company) {
    if (!company) return true;
    return Math.floor(company.currentWeek || 0) >= GameGenre.getPublishedWeek(genre);
  };
  GameGenre.getGoldenRatio = function (genre, secondGenre) {
    if (secondGenre)
      return (2 * GameGenre.getGoldenRatio(genre) + GameGenre.getGoldenRatio(secondGenre)) / 3;
    if (!genre) throw "unknown genre: " + genre;
    return genre.goldenRatio;
  };
  GameGenre.getGenreWeighting = function (weightings, genre, secondGenre) {
    if (undefined === weightings) return 1;
    if (secondGenre)
      return (
        (GameGenre.getGenreWeighting(weightings, secondGenre) +
          2 * GameGenre.getGenreWeighting(weightings, genre)) /
        3
      );
    const index = GameGenre.getIndexOf(genre);
    if (-1 == index) throw "unknown genre: " + genre;
    return undefined === weightings[index] ? 1 : weightings[index];
  };
  GameGenre.expandLegacyWeightings = function (weightings, overrides) {
    if (!weightings || weightings.length >= genres.length) return weightings;
    overrides || (overrides = {});
    const action = weightings[0],
      adventure = weightings[1],
      rpg = weightings[2],
      simulation = weightings[3],
      strategy = weightings[4],
      casual = weightings[5],
      get = function (id, value) {
        return undefined != overrides[id] ? overrides[id] : value;
      },
      avg = function () {
        let total, i;
        for (total = 0, i = 0; i < arguments.length; i++) total += arguments[i];
        return total / arguments.length;
      },
      result = [
        action,
        adventure,
        rpg,
        simulation,
        strategy,
        get("Shooter", action),
        get("Platformer", avg(action, casual)),
        get("Sports", avg(simulation, casual)),
        get("Racing", avg(action, simulation, casual)),
        get("Puzzle", avg(adventure, casual)),
        get("Fighting", action),
        get("Horror", avg(action, adventure, rpg)),
        get("Stealth", avg(action, adventure)),
        get("Rhythm", avg(simulation, casual)),
        get("VisualNovel", avg(adventure, casual)),
        casual,
        get("Sandbox", avg(rpg, simulation, strategy)),
        get("Survival", avg(action, rpg, simulation)),
        get("MOBA", avg(action, rpg, strategy)),
        get("BattleRoyale", avg(action, strategy)),
      ];
    for (let i = 0; i < result.length; i++) result[i] = Math.round(10 * result[i]) / 10;
    return result;
  };
})();

publishRuntime({
  get GameGenre() {
    return GameGenre;
  },
  set GameGenre(value) {
    GameGenre = value;
  },
});

export { GameGenre };
