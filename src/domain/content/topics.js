/**
 * domain/content/topics.js — Data thuần: 166 chủ đề game (Topics.topics).
 * Mỗi topic: id (format save + key mod), name (localize), published ("năm/tháng/tuần"),
 *   genreWeightings theo thứ tự GameGenre.getAll(),
 *   audienceWeightings[3] — độ hợp với young/everyone/mature,
 *   missionOverrides[genreCount][9] (tuỳ chọn) — ghi đè trọng số 9 lĩnh vực dev.
 * Quirk gốc: id "Rythm" viết thiếu chữ h (name hiển thị vẫn là "Rhythm") — KHÔNG sửa vì là key save.
 */

import { General } from "../simulation/general.js";
import { GameFlags } from "../../boot/game-flags.js";
import { GameGenre } from "../models/game-genre.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let Topics = {};
Topics.topics = [
  {
    id: "Sports",
    name: "Sports".localize("game topic"),
    genreWeightings: [
      1, 0.6, 0.6, 1, 0.7, 0.8, 0.8, 1, 1, 0.8, 0.8, 0.7, 0.8, 1, 0.8, 1, 0.8, 0.9, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 0.8],
    missionOverrides: [
      [0.9, 1, 0, 0.7, 0.8, 1, 0.6, 0, 0],
      [0, 0.9, 0, 0, 0.9, 0, 0, 0, 0],
      [0, 1, 0.9, 0, 0, 0, 0.7, 1, 0.9],
      [0, 0, 0, 0.8, 0, 0, 0.7, 0, 0],
      [0.8, 1, 0.9, 0, 0, 0, 0.8, 1, 0.9],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    id: "Military",
    name: "Military".localize("game topic"),
    genreWeightings: [
      1, 0.6, 0.8, 1, 1, 1, 0.8, 0.8, 0.9, 0.6, 1, 0.8, 0.9, 0.8, 0.6, 0.6, 0.9, 0.9, 0.9, 1,
    ],
    audienceWeightings: [0.7, 0.9, 1],
  },
  {
    id: "Medieval",
    name: "Medieval".localize("game topic"),
    genreWeightings: [1, 1, 1, 0.8, 1, 0.6, 0.9, 0.8, 0.8, 0.9, 1, 1, 1, 0.8, 0.7, 0.7, 0.9, 0.8, 1, 1],
    audienceWeightings: [1, 1, 0.9],
  },
  {
    id: "Space",
    name: "Space".localize("game topic"),
    genreWeightings: [
      1, 0.8, 0.6, 1, 1, 1, 0.9, 0.9, 0.9, 0.8, 1, 0.8, 0.9, 0.9, 0.8, 0.7, 0.9, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 1],
  },
  {
    id: "Racing",
    name: "Racing".localize("game topic"),
    genreWeightings: [
      0.9, 0.6, 0.8, 1, 0.7, 0.9, 0.8, 0.9, 1, 0.8, 0.6, 0.8, 0.8, 1, 0.6, 1, 0.8, 0.9, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 0.9],
    missionOverrides: [
      [0, 0, 0, 0, 0, 0, 0.7, 0.9, 1],
      [0, 0.9, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0.7, 0.9, 1],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    id: "Fantasy",
    name: "Fantasy".localize("game topic"),
    genreWeightings: [1, 1, 1, 0.8, 1, 1, 0.8, 0.7, 0.8, 0.8, 1, 1, 1, 0.7, 0.8, 0.6, 0.9, 0.8, 0.8, 1],
    audienceWeightings: [1, 1, 1],
  },
  {
    id: "Pirate",
    name: "Pirate".localize("game topic"),
    genreWeightings: [
      0.8, 1, 0.9, 0.9, 0.7, 0.7, 0.8, 0.9, 0.8, 0.9, 0.8, 0.9, 0.9, 0.9, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 0.8],
  },
  {
    id: "Sci-Fi",
    name: "Sci-Fi".localize("game topic"),
    genreWeightings: [1, 1, 1, 1, 1, 1, 0.9, 0.9, 0.9, 0.9, 1, 1, 1, 0.9, 0.9, 0.8, 0.9, 0.9, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 1],
  },
  {
    id: "Airplane",
    name: "Airplane".localize("game topic"),
    genreWeightings: [
      1, 0.6, 0.8, 1, 1, 0.9, 1, 0.8, 0.9, 0.8, 1, 0.8, 0.8, 1, 0.8, 1, 0.9, 0.9, 0.9, 1,
    ],
    audienceWeightings: [1, 1, 0.9],
  },
  {
    id: "Dungeon",
    name: "Dungeon".localize("game topic"),
    genreWeightings: [
      1, 0.8, 1, 1, 1, 1, 0.8, 0.8, 0.9, 0.7, 1, 0.8, 0.9, 0.8, 0.7, 0.6, 0.8, 1, 0.8, 1,
    ],
    audienceWeightings: [0.8, 1, 1],
  },
  {
    id: "Mystery",
    name: "Mystery".localize("game topic"),
    genreWeightings: [
      0.6, 1, 1, 0.8, 0.6, 0.6, 0.7, 0.8, 0.7, 0.9, 0.6, 0.9, 0.9, 0.8, 1, 0.8, 0.8, 0.8, 0.7, 0.6,
    ],
    audienceWeightings: [0.8, 0.9, 1],
    missionOverrides: [
      [0.9, 0.8, 1, 0.9, 1, 0.8, 1, 0.8, 0.9],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0.8, 1, 0.9, 0.8, 1, 0.9, 1, 0.8, 0.9],
      [0.8, 1, 0.9, 0.8, 1, 0.9, 1, 0.8, 0.9],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    id: "Martial Arts",
    name: "Martial Arts".localize("game topic"),
    genreWeightings: [1, 0.8, 1, 1, 0.7, 1, 0.8, 0.8, 1, 0.9, 1, 0.9, 0.9, 1, 0.9, 1, 0.9, 1, 0.8, 0.9],
    audienceWeightings: [0.7, 0.9, 1],
  },
  {
    id: "History",
    name: "History".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 1, 1, 0.7, 0.9, 1, 0.9, 0.9, 0.8, 0.8, 0.8, 1, 0.8, 0.9, 0.9, 0.9, 0.9, 0.9,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Horror",
    name: "Horror".localize("game topic"),
    genreWeightings: [
      1, 1, 0.8, 0.6, 0.7, 0.8, 0.9, 0.7, 0.8, 0.9, 1, 1, 0.8, 0.7, 0.8, 0.8, 0.7, 1, 0.8, 0.9,
    ],
    audienceWeightings: [0.6, 0.9, 1],
    missionOverrides: [
      [0, 0, 0, 0.7, 1, 0.9, 0.9, 0.8, 1],
      [0, 0, 0, 0, 0, 0, 0.7, 0.9, 1],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    id: "Business",
    name: "Business".localize("game topic"),
    genreWeightings: [
      0.6, 0.8, 0.8, 1, 1, 0.6, 0.6, 0.8, 0.7, 0.7, 0.6, 0.7, 0.7, 0.8, 0.7, 0.6, 0.9, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.9, 1, 0.7],
  },
  {
    id: "Transport",
    name: "Transport".localize("game topic"),
    genreWeightings: [
      0.6, 0.6, 0.6, 1, 1, 0.6, 0.6, 0.8, 0.8, 0.7, 0.6, 0.6, 0.6, 0.8, 0.6, 0.6, 0.9, 0.7, 0.7, 0.8,
    ],
    audienceWeightings: [0.9, 1, 0.7],
  },
  {
    id: "Comedy",
    name: "Comedy".localize("game topic"),
    genreWeightings: [
      0.6, 1, 0.8, 0.6, 0.6, 0.6, 0.8, 0.8, 0.7, 0.8, 0.6, 0.8, 0.8, 0.8, 1, 1, 0.7, 0.7, 0.7, 0.6,
    ],
    audienceWeightings: [0.8, 0.9, 1],
  },
  {
    id: "Ninja",
    name: "Ninja".localize("game topic"),
    genreWeightings: [
      1, 0.8, 0.8, 0.6, 0.8, 1, 0.9, 0.8, 0.8, 0.9, 1, 0.9, 1, 0.8, 0.9, 0.9, 0.7, 0.8, 0.9, 0.9,
    ],
    audienceWeightings: [1, 0.9, 0.9],
  },
  {
    id: "Romance",
    name: "Romance".localize("game topic"),
    genreWeightings: [
      0.6, 1, 0.8, 0.9, 0.6, 0.6, 0.8, 0.9, 0.8, 0.7, 0.6, 0.8, 0.8, 0.9, 1, 0.9, 0.8, 0.8, 0.7, 0.6,
    ],
    audienceWeightings: [0.8, 1, 1],
  },
  {
    id: "Movies",
    name: "Movies".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.6, 1, 0.6, 0.8, 0.9, 1, 0.9, 0.9, 0.8, 0.7, 0.8, 1, 0.8, 1, 0.7, 0.8, 0.7, 0.7,
    ],
    audienceWeightings: [0.9, 1, 0.9],
  },
  {
    id: "Spy",
    name: "Spy".localize("game topic"),
    genreWeightings: [
      1, 1, 1, 0.8, 0.7, 0.9, 0.9, 0.8, 0.9, 0.9, 1, 1, 1, 0.8, 0.8, 0.8, 0.8, 0.9, 0.9, 0.9,
    ],
    audienceWeightings: [0.8, 0.9, 1],
  },
  {
    id: "Detective",
    name: "Detective".localize("game topic"),
    genreWeightings: [
      0.6, 1, 1, 0.8, 0.6, 0.6, 0.8, 0.9, 0.8, 1, 0.6, 0.9, 0.8, 0.9, 1, 0.9, 0.8, 0.8, 0.7, 0.6,
    ],
    audienceWeightings: [0.9, 1, 0.8],
    missionOverrides: [
      [0.9, 0.8, 1, 0.9, 1, 0.8, 1, 0.8, 0.9],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0.8, 1, 0.9, 0.8, 1, 0.9, 1, 0.8, 0.9],
      [0.8, 1, 0.9, 0.8, 1, 0.9, 1, 0.8, 0.9],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    id: "Cyberpunk",
    name: "Cyberpunk".localize("game topic"),
    genreWeightings: [
      1, 0.8, 1, 0.8, 0.7, 1, 0.8, 0.7, 0.8, 0.7, 1, 0.9, 1, 0.7, 0.7, 0.6, 0.9, 0.9, 0.9, 0.8,
    ],
    audienceWeightings: [0.7, 0.9, 1],
    missionOverrides: [
      [1, 0.8, 0.9, 0.8, 1, 0.9, 1, 0.9, 0.8],
      [0, 0, 0, 0, 0, 0, 1, 0.9, 0.8],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 1, 0, 0],
      [0, 0, 0, 0, 0, 0, 1, 0, 0],
      [0, 0, 0, 0, 0, 0, 1, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    id: "UFO",
    name: "UFO".localize("game topic"),
    genreWeightings: [
      1, 0.8, 0.6, 0.8, 1, 0.9, 0.9, 0.8, 0.9, 0.8, 1, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 1,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Hospital",
    name: "Hospital".localize("game topic"),
    genreWeightings: [
      0.6, 0.6, 0.8, 1, 0.8, 0.6, 0.6, 0.9, 0.8, 0.8, 0.6, 0.7, 0.6, 0.9, 0.7, 0.7, 0.9, 0.8, 0.7, 0.7,
    ],
    audienceWeightings: [0.7, 1, 0.8],
  },
  {
    id: "Evolution",
    name: "Evolution".localize("game topic"),
    genreWeightings: [
      0.7, 0.6, 0.6, 1, 1, 0.7, 0.6, 0.8, 0.8, 0.6, 0.7, 0.6, 0.6, 0.8, 0.6, 0.6, 0.8, 0.8, 0.8, 0.9,
    ],
    audienceWeightings: [0.8, 1, 0.7],
  },
  {
    id: "Time Travel",
    name: "Time Travel".localize("game topic"),
    genreWeightings: [
      0.9, 1, 1, 0.7, 0.6, 0.9, 0.8, 0.7, 0.8, 0.8, 0.9, 1, 1, 0.7, 1, 0.7, 0.8, 0.9, 0.8, 0.8,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Life",
    name: "Life".localize("game topic"),
    genreWeightings: [
      0.6, 1, 0.9, 1, 0.6, 0.6, 0.7, 0.9, 0.8, 0.9, 0.6, 0.8, 0.8, 0.9, 0.9, 0.8, 0.8, 0.8, 0.7, 0.6,
    ],
    audienceWeightings: [1, 1, 0.8],
  },
  {
    id: "Virtual Pet",
    name: "Virtual Pet".localize("game topic"),
    genreWeightings: [
      0.6, 0.8, 0.9, 1, 0.9, 0.6, 0.8, 1, 0.9, 0.8, 0.6, 0.8, 0.7, 1, 0.9, 1, 0.9, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 0.8, 0.7],
  },
  {
    id: "Vocabulary",
    name: "Vocabulary".localize("game topic"),
    genreWeightings: [
      0.6, 0.6, 0.6, 1, 1, 0.6, 0.8, 1, 0.9, 1, 0.6, 0.6, 0.6, 1, 0.8, 1, 0.9, 0.7, 0.7, 0.8,
    ],
    audienceWeightings: [0.9, 1, 0.6],
  },
  {
    id: "Hunting",
    name: "Hunting".localize("game topic"),
    genreWeightings: [1, 0.9, 0.9, 1, 0.7, 1, 1, 0.8, 1, 0.9, 1, 0.9, 1, 1, 0.9, 0.9, 0.9, 1, 0.9, 0.9],
    audienceWeightings: [0.9, 1, 0.9],
  },
  {
    id: "Law",
    name: "Law".localize("game topic"),
    genreWeightings: [
      0.6, 1, 0.9, 0.9, 0.9, 0.6, 0.6, 0.8, 0.7, 0.9, 0.6, 0.8, 0.8, 0.8, 1, 0.6, 0.9, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.7],
    missionOverrides: [
      [0, 0, 0, 1, 0.8, 0.9, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0.8, 0.9, 1, 1, 0.8, 0.9, 1, 0.9, 0.8],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 1, 0.9, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    id: "Tech Industry",
    name: "Tech Industry".localize("game topic"),
    genreWeightings: [
      0.6, 0.7, 0.6, 1, 0.6, 0.6, 0.7, 0.9, 0.8, 0.8, 0.6, 0.6, 0.6, 0.9, 0.7, 0.8, 0.7, 0.7, 0.6, 0.6,
    ],
    audienceWeightings: [0.9, 1, 0.7],
  },
  {
    id: "City",
    name: "City".localize("game topic"),
    genreWeightings: [
      0.7, 0.6, 0.7, 1, 1, 0.7, 0.7, 0.9, 0.8, 0.6, 0.7, 0.7, 0.6, 0.9, 0.6, 0.7, 1, 0.8, 0.8, 0.9,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "School",
    name: "School".localize("game topic"),
    genreWeightings: [
      0.8, 1, 1, 1, 1, 0.8, 0.8, 0.9, 0.9, 0.9, 0.8, 0.9, 0.9, 0.9, 1, 0.8, 1, 0.9, 0.9, 0.9,
    ],
    audienceWeightings: [1, 0.9, 0.7],
  },
  {
    id: "Fashion",
    name: "Fashion".localize("game topic"),
    genreWeightings: [
      0.6, 0.8, 1, 1, 0.6, 0.6, 0.8, 1, 0.9, 0.9, 0.6, 0.8, 0.7, 1, 0.9, 1, 0.9, 0.9, 0.7, 0.6,
    ],
    audienceWeightings: [1, 0.8, 0.6],
  },
  {
    id: "Zombies",
    name: "Zombies".localize("game topic"),
    genreWeightings: [
      1, 0.7, 0.9, 0.7, 0.9, 1, 1, 0.9, 0.9, 0.9, 1, 1, 0.9, 0.9, 0.9, 1, 0.8, 1, 0.9, 0.9,
    ],
    audienceWeightings: [0.9, 0.8, 1],
  },
  {
    id: "Hacking",
    name: "Hacking".localize("game topic"),
    genreWeightings: [
      0.7, 0.8, 0.7, 1, 1, 0.7, 0.6, 0.8, 0.8, 1, 0.7, 0.7, 0.9, 0.8, 0.7, 0.6, 0.9, 0.8, 0.8, 0.9,
    ],
    audienceWeightings: [0.7, 0.9, 1],
  },
  {
    id: "Government",
    name: "Government".localize("game topic"),
    genreWeightings: [
      0.6, 0.6, 0.6, 1, 1, 0.6, 0.6, 0.9, 0.8, 0.6, 0.6, 0.6, 0.6, 0.9, 0.7, 0.7, 0.9, 0.7, 0.7, 0.8,
    ],
    audienceWeightings: [0.6, 1, 0.8],
  },
  {
    id: "Prison",
    name: "Prison".localize("game topic"),
    genreWeightings: [
      1, 1, 0.8, 1, 0.8, 1, 0.8, 0.8, 0.9, 0.8, 1, 0.8, 0.9, 0.8, 0.8, 0.6, 0.9, 1, 0.9, 0.9,
    ],
    audienceWeightings: [0.7, 0.9, 1],
  },
  {
    id: "Surgery",
    name: "Surgery".localize("game topic"),
    genreWeightings: [
      0.8, 0.7, 0.6, 1, 0.7, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.6, 0.6, 0.8, 0.8, 0.7, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Music",
    name: "Music".localize("game topic"),
    genreWeightings: [1, 0.9, 0.6, 1, 0.6, 1, 1, 1, 1, 1, 1, 0.8, 1, 1, 1, 1, 0.7, 0.9, 0.7, 0.8],
    audienceWeightings: [1, 0.9, 0.8],
    missionOverrides: [
      [0, 0, 0, 0, 0, 0, 0.8, 0.9, 1],
      [0, 0, 0, 0, 0, 0, 0.9, 0.8, 1],
      [0, 0, 0, 0, 0, 0, 0.9, 0.8, 1],
      [0, 0, 0, 0, 0, 0, 0.8, 0.9, 1],
      [0, 0, 0, 0, 0, 0, 0.9, 0.8, 1],
      [0, 0, 0, 0, 0, 0, 0.7, 0.9, 1],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    id: "Rythm",
    name: "Rhythm".localize("game topic"),
    genreWeightings: [
      1, 0.7, 0.7, 1, 0.6, 1, 0.8, 1, 1, 0.9, 1, 0.8, 0.9, 1, 0.9, 1, 0.8, 0.9, 0.8, 0.8,
    ],
    audienceWeightings: [1, 0.9, 0.8],
    missionOverrides: [
      [0, 0, 0, 0, 0, 0, 0.8, 0.9, 1],
      [0, 0, 0, 0, 0, 0, 0.9, 0.8, 1],
      [0, 0, 0, 0, 0, 0, 0.9, 0.8, 1],
      [0, 0, 0, 0, 0, 0, 0.8, 0.9, 1],
      [0, 0, 0, 0, 0, 0, 0.9, 0.8, 1],
      [0, 0, 0, 0, 0, 0, 0.7, 0.9, 1],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    ],
    iconUrl: "./images/topic icons/icon_topic_rhythm.png",
  },
  {
    id: "Superheroes",
    name: "Superheroes".localize("game topic"),
    genreWeightings: [
      1, 0.6, 0.9, 0.6, 0.6, 0.9, 0.9, 0.6, 0.8, 0.6, 1, 0.8, 0.8, 0.6, 0.6, 0.7, 0.7, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 1],
  },
  {
    id: "Post Apocalyptic",
    name: "Post Apocalyptic".localize("game topic"),
    genreWeightings: [
      1, 0.8, 1, 0.6, 0.9, 1, 0.8, 0.6, 0.7, 0.7, 1, 0.9, 0.9, 0.6, 0.7, 0.6, 0.9, 1, 1, 0.9,
    ],
    audienceWeightings: [0.6, 0.9, 1],
  },
  {
    id: "Alternate History",
    name: "Alternate History".localize("game topic"),
    genreWeightings: [
      1, 0.8, 1, 0.8, 0.9, 0.9, 0.8, 0.7, 0.8, 0.7, 1, 0.9, 0.9, 0.7, 0.7, 0.6, 0.9, 0.9, 1, 1,
    ],
    audienceWeightings: [0.6, 1, 1],
  },
  {
    id: "Vampire",
    name: "Vampire".localize("game topic"),
    genreWeightings: [
      1, 0.8, 1, 0.6, 0.6, 1, 0.9, 0.6, 0.8, 0.8, 1, 1, 0.8, 0.6, 0.9, 0.7, 0.7, 0.9, 0.9, 0.8,
    ],
    audienceWeightings: [0.7, 1, 1],
  },
  {
    id: "Werewolf",
    name: "Werewolf".localize("game topic"),
    genreWeightings: [
      1, 0.8, 1, 0.6, 0.6, 1, 0.9, 0.6, 0.8, 0.8, 1, 1, 0.9, 0.6, 0.8, 0.7, 0.7, 0.9, 0.9, 0.8,
    ],
    audienceWeightings: [0.7, 0.9, 1],
  },
  {
    id: "Aliens",
    name: "Aliens".localize("game topic"),
    genreWeightings: [
      1, 0.8, 1, 0.6, 0.9, 1, 0.9, 0.6, 0.8, 0.8, 1, 0.9, 0.9, 0.6, 0.8, 0.7, 0.8, 0.9, 1, 1,
    ],
    audienceWeightings: [0.9, 1, 1],
  },
  {
    id: "Wild West",
    name: "Wild West".localize("game topic"),
    genreWeightings: [
      0.9, 0.7, 1, 0.6, 0.6, 1, 0.8, 0.6, 0.7, 0.7, 0.9, 0.9, 0.8, 0.6, 0.7, 0.7, 0.7, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 0.9, 1],
  },
  {
    id: "Dance",
    name: "Dance".localize("game topic"),
    genreWeightings: [
      0.9, 0.6, 0.6, 1, 0.6, 0.9, 1, 0.8, 1, 0.8, 0.9, 0.7, 0.8, 1, 0.8, 1, 0.7, 0.8, 0.7, 0.8,
    ],
    audienceWeightings: [1, 0.9, 0.8],
  },
  {
    id: "Cooking",
    name: "Cooking".localize("game topic"),
    genreWeightings: [
      0.9, 0.7, 0.8, 1, 0.7, 0.9, 1, 1, 1, 0.8, 0.9, 0.8, 0.8, 1, 0.9, 1, 0.8, 0.9, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.6],
  },
  {
    id: "Farming",
    name: "Farming".localize("game topic"),
    genreWeightings: [
      0.6, 0.7, 1, 1, 0.8, 0.6, 0.8, 1, 0.8, 0.8, 0.6, 0.8, 0.6, 1, 0.8, 0.9, 1, 0.9, 0.8, 0.7,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Crime",
    name: "Crime".localize("game topic"),
    genreWeightings: [
      1, 0.7, 0.8, 0.9, 0.7, 0.9, 0.8, 0.8, 0.8, 0.6, 1, 0.8, 0.9, 0.8, 0.6, 0.6, 0.8, 0.9, 0.8, 0.9,
    ],
    audienceWeightings: [0.6, 0.8, 1],
  },
  {
    id: "Disasters",
    name: "Disasters".localize("game topic"),
    genreWeightings: [
      0.9, 0.8, 0.7, 1, 1, 0.9, 0.8, 0.9, 0.9, 0.8, 0.9, 0.8, 0.9, 0.9, 0.8, 0.7, 0.9, 1, 0.9, 1,
    ],
    audienceWeightings: [0.7, 0.9, 1],
  },
  {
    id: "Assassin",
    name: "Assassin".localize("game topic"),
    genreWeightings: [
      1, 0.7, 1, 0.8, 0.6, 1, 0.8, 0.7, 0.8, 0.6, 0.8, 0.9, 1, 0.7, 0.6, 0.6, 0.8, 0.9, 0.9, 0.8,
    ],
    audienceWeightings: [0.6, 0.8, 1],
  },
  {
    id: "Thief",
    name: "Thief".localize("game topic"),
    genreWeightings: [
      0.9, 0.8, 1, 0.8, 0.9, 0.9, 0.8, 0.8, 0.8, 0.9, 0.9, 0.9, 1, 0.8, 0.8, 0.7, 0.9, 0.9, 0.9, 0.9,
    ],
    audienceWeightings: [0.7, 1, 1],
  },
  {
    id: "Colonization",
    name: "Colonization".localize("game topic"),
    genreWeightings: [
      0.7, 0.6, 0.6, 1, 1, 0.7, 0.7, 0.9, 0.8, 0.6, 0.7, 0.6, 0.6, 0.9, 0.6, 0.7, 0.9, 0.8, 0.8, 0.9,
    ],
    audienceWeightings: [0.7, 1, 0.8],
  },
  {
    id: "Construction",
    name: "Construction".localize("game topic"),
    genreWeightings: [
      0.7, 0.6, 0.6, 1, 0.9, 0.7, 0.8, 0.9, 0.8, 0.8, 0.7, 0.6, 0.6, 0.9, 0.7, 0.8, 1, 0.8, 0.7, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Mythology",
    name: "Mythology".localize("game topic"),
    genreWeightings: [
      1, 0.8, 0.9, 0.9, 0.8, 1, 0.9, 0.8, 0.9, 0.8, 0.9, 0.9, 0.9, 0.8, 0.8, 0.7, 0.9, 0.9, 0.8, 0.9,
    ],
    audienceWeightings: [0.7, 1, 1],
  },
  {
    id: "Abstract",
    name: "Abstract".localize("game topic"),
    genreWeightings: [
      0.9, 1, 0.6, 0.6, 0.8, 0.9, 0.8, 0.6, 0.7, 1, 0.9, 0.8, 1, 0.6, 0.8, 0.6, 0.7, 0.7, 0.8, 0.9,
    ],
    audienceWeightings: [0.8, 0.9, 1],
  },
  {
    id: "Mad Science",
    name: "Mad Science".localize("game topic"),
    genreWeightings: [
      0.9, 1, 0.7, 0.9, 0.6, 0.9, 0.8, 0.8, 0.8, 0.9, 0.9, 0.8, 1, 0.8, 0.8, 0.6, 0.7, 0.8, 0.7, 0.8,
    ],
    audienceWeightings: [0.8, 0.9, 1],
  },
  {
    id: "Extreme Sports",
    name: "Extreme Sports".localize("game topic"),
    genreWeightings: [
      1, 0.6, 0.6, 1, 0.7, 1, 1, 1, 1, 0.8, 1, 0.7, 0.8, 1, 0.8, 0.9, 0.8, 0.9, 0.8, 0.9,
    ],
    audienceWeightings: [1, 0.7, 1],
  },
  {
    id: "Dystopian",
    name: "Dystopian".localize("game topic"),
    genreWeightings: [
      0.8, 0.9, 0.8, 1, 0.9, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.6, 0.9, 1, 0.8, 0.9,
    ],
    audienceWeightings: [0.6, 0.8, 1],
  },
  {
    id: "Expedition",
    name: "Expedition".localize("game topic"),
    genreWeightings: [
      0.7, 0.9, 0.6, 0.9, 1, 0.7, 0.6, 0.8, 0.7, 0.8, 0.7, 0.7, 0.8, 0.8, 0.8, 0.6, 0.8, 0.9, 0.8, 0.9,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Technology",
    name: "Technology".localize("game topic"),
    genreWeightings: [
      0.6, 0.7, 0.6, 1, 0.9, 0.6, 0.6, 0.8, 0.7, 0.8, 0.6, 0.6, 0.6, 0.8, 0.6, 0.6, 0.8, 0.7, 0.7, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Esports",
    name: "Esports".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 1, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 1,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Board Games",
    name: "Board Games".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 0.8],
  },
  {
    id: "Card Games",
    name: "Card Games".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 0.8],
  },
  {
    id: "Open World",
    name: "Open World".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.9, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 1],
  },
  {
    id: "Roguelike",
    name: "Roguelike".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8,
    ],
    audienceWeightings: [0.7, 1, 1],
  },
  {
    id: "Metroidvania",
    name: "Metroidvania".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Soulslike",
    name: "Soulslike".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8,
      0.8,
    ],
    audienceWeightings: [0.6, 0.9, 1],
  },
  {
    id: "Streaming",
    name: "Streaming".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Social Media",
    name: "Social Media".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Influencer",
    name: "Influencer".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.7],
  },
  {
    id: "Robotics",
    name: "Robotics".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Mecha",
    name: "Mecha".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Underwater",
    name: "Underwater".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Dinosaurs",
    name: "Dinosaurs".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 0.9],
  },
  {
    id: "Theme Park",
    name: "Theme Park".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [1, 1, 0.8],
  },
  {
    id: "Theme Restaurant",
    name: "Theme Restaurant".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Police",
    name: "Police".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.7, 1, 1],
  },
  {
    id: "Firefighters",
    name: "Firefighters".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Rescue",
    name: "Rescue".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Surveillance",
    name: "Surveillance".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.6, 0.9, 1],
  },
  {
    id: "Espionage",
    name: "Espionage".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.7, 0.9, 1],
  },
  {
    id: "Archaeology",
    name: "Archaeology".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Treasure Hunting",
    name: "Treasure Hunting".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.9],
  },
  {
    id: "Magic School",
    name: "Magic School".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 0.8],
  },
  {
    id: "Supernatural",
    name: "Supernatural".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.7, 0.9, 1],
  },
  {
    id: "Occult",
    name: "Occult".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 1, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.6, 0.9, 1],
  },
  {
    id: "Kaiju",
    name: "Kaiju".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.9],
  },
  {
    id: "Cybersecurity",
    name: "Cybersecurity".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.7, 1, 1],
  },
  {
    id: "Artificial Intelligence",
    name: "Artificial Intelligence".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Space Colony",
    name: "Space Colony".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.9, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Mars",
    name: "Mars".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Asteroid Mining",
    name: "Asteroid Mining".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.7, 1, 0.9],
  },
  {
    id: "Naval Combat",
    name: "Naval Combat".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.7, 0.9, 1],
  },
  {
    id: "Trains",
    name: "Trains".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Trucking",
    name: "Trucking".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Skateboarding",
    name: "Skateboarding".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 0.9, 0.8],
  },
  {
    id: "Snowboarding",
    name: "Snowboarding".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 0.9, 0.8],
  },
  {
    id: "Parkour",
    name: "Parkour".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.9, 1, 0.9],
  },
  {
    id: "Fitness",
    name: "Fitness".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 0.7],
  },
  {
    id: "Meditation",
    name: "Meditation".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.8],
  },
  {
    id: "Education",
    name: "Education".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 0.7],
  },
  {
    id: "Party Game",
    name: "Party Game".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [1, 1, 0.7],
  },
  {
    id: "Dating",
    name: "Dating".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Parenting",
    name: "Parenting".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Pets",
    name: "Pets".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [1, 1, 0.7],
  },
  {
    id: "Crafting",
    name: "Crafting".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.9, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Mining",
    name: "Mining".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Base Building",
    name: "Base Building".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.9, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Tower Defense",
    name: "Tower Defense".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7,
      0.8,
    ],
    audienceWeightings: [1, 1, 0.8],
  },
  {
    id: "Auto Battler",
    name: "Auto Battler".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Hero Shooter",
    name: "Hero Shooter".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.9,
    ],
    audienceWeightings: [0.7, 1, 1],
  },
  {
    id: "Extraction",
    name: "Extraction".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.9,
    ],
    audienceWeightings: [0.6, 0.9, 1],
  },
  {
    id: "Arena Combat",
    name: "Arena Combat".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Tactical Ops",
    name: "Tactical Ops".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.6, 0.9, 1],
  },
  {
    id: "Supernatural Detective",
    name: "Supernatural Detective".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 1, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.7, 0.9, 1],
  },
  {
    id: "Medical Drama",
    name: "Medical Drama".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.7, 1, 0.9],
  },
  {
    id: "Courtroom",
    name: "Courtroom".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.8],
  },
  {
    id: "Political Campaign",
    name: "Political Campaign".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.6, 1, 0.9],
  },
  {
    id: "Stock Market",
    name: "Stock Market".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.6, 1, 0.9],
  },
  {
    id: "Cryptocurrency",
    name: "Cryptocurrency".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.7, 1, 0.9],
  },
  {
    id: "Startups",
    name: "Startups".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.8],
  },
  {
    id: "Virtual Reality",
    name: "Virtual Reality".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.7, 1, 1],
  },
  {
    id: "Augmented Reality",
    name: "Augmented Reality".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Metaverse",
    name: "Metaverse".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Live Service",
    name: "Live Service".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 1,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Gacha",
    name: "Gacha".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Idle Game",
    name: "Idle Game".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [1, 1, 0.7],
  },
  {
    id: "Deckbuilder",
    name: "Deckbuilder".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Escape Room",
    name: "Escape Room".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "True Crime",
    name: "True Crime".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.6, 0.9, 1],
  },
  {
    id: "Documentary",
    name: "Documentary".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.7, 1, 0.9],
  },
  {
    id: "Journalism",
    name: "Journalism".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.7, 1, 0.9],
  },
  {
    id: "Museum",
    name: "Museum".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.8],
  },
  {
    id: "Zoo",
    name: "Zoo".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [1, 1, 0.7],
  },
  {
    id: "Aquarium",
    name: "Aquarium".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [1, 1, 0.7],
  },
  {
    id: "Theme Hotel",
    name: "Theme Hotel".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.8],
  },
  {
    id: "Airport",
    name: "Airport".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.8],
  },
  {
    id: "Logistics",
    name: "Logistics".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.7, 1, 0.8],
  },
  {
    id: "Factory",
    name: "Factory".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.8],
  },
  {
    id: "Restaurant",
    name: "Restaurant".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Bakery",
    name: "Bakery".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [1, 1, 0.7],
  },
  {
    id: "Coffee Shop",
    name: "Coffee Shop".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.9, 1, 0.8],
  },
  {
    id: "Animal Shelter",
    name: "Animal Shelter".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [1, 1, 0.7],
  },
  {
    id: "Cozy",
    name: "Cozy".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [1, 1, 0.7],
  },
  {
    id: "Mythic Quest",
    name: "Mythic Quest".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Monster Taming",
    name: "Monster Taming".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [1, 1, 0.7],
  },
  {
    id: "Space Opera",
    name: "Space Opera".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8,
      0.8,
    ],
    audienceWeightings: [0.7, 1, 1],
  },
  {
    id: "Noir",
    name: "Noir".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.6, 0.9, 1],
  },
  {
    id: "Heist",
    name: "Heist".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.6, 0.9, 1],
  },
  {
    id: "Samurai",
    name: "Samurai".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 1],
  },
  {
    id: "Gladiator",
    name: "Gladiator".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.7, 0.9, 1],
  },
  {
    id: "Wrestling",
    name: "Wrestling".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 0.9],
  },
  {
    id: "Boxing",
    name: "Boxing".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.7, 1, 1],
  },
  {
    id: "Basketball",
    name: "Basketball".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 0.8],
  },
  {
    id: "Soccer",
    name: "Soccer".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 0.8],
  },
  {
    id: "Baseball",
    name: "Baseball".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 0.8],
  },
  {
    id: "American Football",
    name: "American Football".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.9, 1, 0.9],
  },
  {
    id: "Motorsport",
    name: "Motorsport".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.9, 1, 0.9],
  },
  {
    id: "Street Racing",
    name: "Street Racing".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.6, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [0.8, 1, 1],
  },
  {
    id: "Monster Truck",
    name: "Monster Truck".localize("game topic"),
    genreWeightings: [
      0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8,
    ],
    audienceWeightings: [1, 1, 0.8],
  },
];
Topics.topicReleaseDates = {
  Sports: "1/1/1",
  Military: "1/1/1",
  Medieval: "1/1/1",
  Space: "1/1/1",
  Racing: "1/1/1",
  Fantasy: "1/1/1",
  Pirate: "1/1/1",
  "Sci-Fi": "1/1/1",
  Airplane: "1/1/1",
  Dungeon: "1/1/1",
  Mystery: "1/1/1",
  "Martial Arts": "1/1/1",
  History: "1/1/1",
  Horror: "1/1/1",
  Business: "1/1/1",
  Transport: "1/1/1",
  Comedy: "1/1/1",
  Ninja: "1/1/1",
  Romance: "1/1/1",
  Movies: "1/1/1",
  Spy: "1/1/1",
  Detective: "1/1/1",
  Cyberpunk: "7/7/1",
  UFO: "1/1/1",
  Hospital: "1/1/1",
  Evolution: "1/1/1",
  "Time Travel": "1/1/1",
  Life: "1/1/1",
  "Virtual Pet": "9/2/1",
  Vocabulary: "1/1/1",
  Hunting: "1/1/1",
  Law: "1/1/1",
  "Tech Industry": "5/2/4",
  City: "1/1/1",
  School: "1/1/1",
  Fashion: "1/1/1",
  Zombies: "7/7/1",
  Hacking: "7/7/1",
  Government: "1/1/1",
  Prison: "1/1/1",
  Surgery: "1/1/1",
  Music: "1/1/1",
  Rythm: "10/8/3",
  Superheroes: "1/1/1",
  "Post Apocalyptic": "1/1/1",
  "Alternate History": "1/1/1",
  Vampire: "1/1/1",
  Werewolf: "1/1/1",
  Aliens: "1/1/1",
  "Wild West": "1/1/1",
  Dance: "10/8/3",
  Cooking: "13/8/4",
  Farming: "13/8/4",
  Crime: "1/1/1",
  Disasters: "1/1/1",
  Assassin: "5/2/4",
  Thief: "5/2/4",
  Colonization: "1/1/1",
  Construction: "1/1/1",
  Mythology: "1/1/1",
  Abstract: "1/1/1",
  "Mad Science": "1/1/1",
  "Extreme Sports": "9/2/1",
  Dystopian: "1/1/1",
  Expedition: "1/1/1",
  Technology: "1/1/1",
  Esports: "13/8/4",
  "Board Games": "1/1/1",
  "Card Games": "1/1/1",
  "Open World": "11/5/2",
  Roguelike: "1/1/1",
  Metroidvania: "7/7/1",
  Soulslike: "20/12/4",
  Streaming: "18/9/1",
  "Social Media": "18/9/1",
  Influencer: "19/1/1",
  Robotics: "1/1/1",
  Mecha: "1/1/1",
  Underwater: "1/1/1",
  Dinosaurs: "1/1/1",
  "Theme Park": "5/2/4",
  "Theme Restaurant": "13/8/4",
  Police: "1/1/1",
  Firefighters: "1/1/1",
  Rescue: "1/1/1",
  Surveillance: "7/7/1",
  Espionage: "1/1/1",
  Archaeology: "1/1/1",
  "Treasure Hunting": "1/1/1",
  "Magic School": "9/2/1",
  Supernatural: "1/1/1",
  Occult: "1/1/1",
  Kaiju: "1/1/1",
  Cybersecurity: "18/9/1",
  "Artificial Intelligence": "18/9/1",
  "Space Colony": "11/5/2",
  Mars: "11/5/2",
  "Asteroid Mining": "18/9/1",
  "Naval Combat": "1/1/1",
  Trains: "1/1/1",
  Trucking: "11/5/2",
  Skateboarding: "9/2/1",
  Snowboarding: "9/2/1",
  Parkour: "16/8/4",
  Fitness: "13/8/4",
  Meditation: "18/9/1",
  Education: "1/1/1",
  "Party Game": "13/8/4",
  Dating: "10/8/3",
  Parenting: "13/8/4",
  Pets: "13/8/4",
  Crafting: "16/8/4",
  Mining: "16/8/4",
  "Base Building": "16/8/4",
  "Tower Defense": "17/4/4",
  "Auto Battler": "27/8/4",
  "Hero Shooter": "25/3/1",
  Extraction: "27/8/4",
  "Arena Combat": "7/7/1",
  "Tactical Ops": "10/8/3",
  "Supernatural Detective": "13/8/4",
  "Medical Drama": "13/8/4",
  Courtroom: "10/8/3",
  "Political Campaign": "11/5/2",
  "Stock Market": "1/1/1",
  Cryptocurrency: "20/12/4",
  Startups: "18/9/1",
  "Virtual Reality": "25/9/2",
  "Augmented Reality": "25/9/2",
  Metaverse: "29/2/4",
  "Live Service": "20/12/4",
  Gacha: "19/1/1",
  "Idle Game": "23/8/4",
  Deckbuilder: "20/12/4",
  "Escape Room": "20/12/4",
  "True Crime": "13/8/4",
  Documentary: "13/8/4",
  Journalism: "13/8/4",
  Museum: "1/1/1",
  Zoo: "1/1/1",
  Aquarium: "13/8/4",
  "Theme Hotel": "13/8/4",
  Airport: "11/5/2",
  Logistics: "11/5/2",
  Factory: "11/5/2",
  Restaurant: "13/8/4",
  Bakery: "13/8/4",
  "Coffee Shop": "18/9/1",
  "Animal Shelter": "13/8/4",
  Cozy: "27/8/4",
  "Mythic Quest": "1/1/1",
  "Monster Taming": "9/2/1",
  "Space Opera": "1/1/1",
  Noir: "1/1/1",
  Heist: "1/1/1",
  Samurai: "1/1/1",
  Gladiator: "1/1/1",
  Wrestling: "1/1/1",
  Boxing: "1/1/1",
  Basketball: "1/1/1",
  Soccer: "1/1/1",
  Baseball: "1/1/1",
  "American Football": "1/1/1",
  Motorsport: "1/1/1",
  "Street Racing": "11/5/2",
  "Monster Truck": "9/2/1",
};
(function () {
  for (let i = 0; i < Topics.topics.length; i++) {
    let topic = Topics.topics[i];
    topic.published = Topics.topicReleaseDates[topic.id] || "1/1/1";
  }
  Topics.getPublishedWeek = function (topic) {
    if (!topic || !topic.published) return 0;
    if ("undefined" != typeof General && General.getWeekFromDateString)
      return General.getWeekFromDateString(topic.published);
    const date = topic.published.split("/");
    return 48 * (date[0] - 1) + 4 * (date[1] - 1) + (date[2] - 1);
  };
  Topics.isAvailable = function (topic, company) {
    if (!company) return true;
    return Math.floor(company.currentWeek || 0) >= Topics.getPublishedWeek(topic);
  };
  if (
    GameFlags.ghg6 &&
    Topics.topics.some((topic) => {
      return (
        !Topics.topicReleaseDates.hasOwnProperty(topic.id) ||
        GameGenre.getAll().length != topic.genreWeightings.length ||
        topic.genreWeightings.some((weighting) => {
          return 0.6 > weighting || 1 < weighting;
        }) ||
        (topic.missionOverrides && topic.missionOverrides.length != GameGenre.getAll().length) ||
        !/^\d+\/\d+\/\d+$/.test(topic.published)
      );
    })
  )
    throw "invalid topic data";
})();
("use strict"); // quirk gốc: directive lạc giữa bundle (vô tác dụng ở vị trí này) — giữ nguyên

publishRuntime({
  get Topics() {
    return Topics;
  },
  set Topics(value) {
    Topics = value;
  },
});

export { Topics };
