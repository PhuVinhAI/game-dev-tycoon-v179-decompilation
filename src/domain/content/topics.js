/**
 * domain/content/topics.js — Data thuần: 166 chủ đề game (Topics.topics).
 * Mỗi topic: id (format save + key mod), name (localize),
 *   genreWeightings theo thứ tự GameGenre.getAll(),
 *   audienceWeightings[3] — độ hợp với young/everyone/mature,
 *   missionOverrides[genreCount][9] (tuỳ chọn) — ghi đè trọng số 9 lĩnh vực dev.
 * Quirk gốc: id "Rythm" viết thiếu chữ h (name hiển thị vẫn là "Rhythm") — KHÔNG sửa vì là key save.
 */
var Topics = {};
Topics.topics = [
  {
    id: "Sports",
    name: "Sports".localize("game topic"),
    genreWeightings: [1, 0.6, 0.6, 1, 0.7, 0.8, 0.8, 1, 1, 0.8, 0.8, 0.7, 0.8, 1, 0.8, 1, 0.8, 0.9, 0.8, 0.8],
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
      [0, 0, 0, 0, 0, 0, 0, 0, 0]
    ]
  },
  {
    id: "Military",
    name: "Military".localize("game topic"),
    genreWeightings: [1, 0.6, 0.8, 1, 1, 1, 0.8, 0.8, 0.9, 0.6, 1, 0.8, 0.9, 0.8, 0.6, 0.6, 0.9, 0.9, 0.9, 1],
    audienceWeightings: [0.7, 0.9, 1]
  },
  {
    id: "Medieval",
    name: "Medieval".localize("game topic"),
    genreWeightings: [1, 1, 1, 0.8, 1, 0.6, 0.9, 0.8, 0.8, 0.9, 1, 1, 1, 0.8, 0.7, 0.7, 0.9, 0.8, 1, 1],
    audienceWeightings: [1, 1, 0.9]
  },
  {
    id: "Space",
    name: "Space".localize("game topic"),
    genreWeightings: [1, 0.8, 0.6, 1, 1, 1, 0.9, 0.9, 0.9, 0.8, 1, 0.8, 0.9, 0.9, 0.8, 0.7, 0.9, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 1]
  },
  {
    id: "Racing",
    name: "Racing".localize("game topic"),
    genreWeightings: [0.9, 0.6, 0.8, 1, 0.7, 0.9, 0.8, 0.9, 1, 0.8, 0.6, 0.8, 0.8, 1, 0.6, 1, 0.8, 0.9, 0.8, 0.8],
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
      [0, 0, 0, 0, 0, 0, 0, 0, 0]
    ]
  },
  {
    id: "Fantasy",
    name: "Fantasy".localize("game topic"),
    genreWeightings: [1, 1, 1, 0.8, 1, 1, 0.8, 0.7, 0.8, 0.8, 1, 1, 1, 0.7, 0.8, 0.6, 0.9, 0.8, 0.8, 1],
    audienceWeightings: [1, 1, 1]
  },
  {
    id: "Pirate",
    name: "Pirate".localize("game topic"),
    genreWeightings: [0.8, 1, 0.9, 0.9, 0.7, 0.7, 0.8, 0.9, 0.8, 0.9, 0.8, 0.9, 0.9, 0.9, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.8]
  },
  {
    id: "Sci-Fi",
    name: "Sci-Fi".localize("game topic"),
    genreWeightings: [1, 1, 1, 1, 1, 1, 0.9, 0.9, 0.9, 0.9, 1, 1, 1, 0.9, 0.9, 0.8, 0.9, 0.9, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 1]
  },
  {
    id: "Airplane",
    name: "Airplane".localize("game topic"),
    genreWeightings: [1, 0.6, 0.8, 1, 1, 0.9, 1, 0.8, 0.9, 0.8, 1, 0.8, 0.8, 1, 0.8, 1, 0.9, 0.9, 0.9, 1],
    audienceWeightings: [1, 1, 0.9]
  },
  {
    id: "Dungeon",
    name: "Dungeon".localize("game topic"),
    genreWeightings: [1, 0.8, 1, 1, 1, 1, 0.8, 0.8, 0.9, 0.7, 1, 0.8, 0.9, 0.8, 0.7, 0.6, 0.8, 1, 0.8, 1],
    audienceWeightings: [0.8, 1, 1]
  },
  {
    id: "Mystery",
    name: "Mystery".localize("game topic"),
    genreWeightings: [0.6, 1, 1, 0.8, 0.6, 0.6, 0.7, 0.8, 0.7, 0.9, 0.6, 0.9, 0.9, 0.8, 1, 0.8, 0.8, 0.8, 0.7, 0.6],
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
      [0, 0, 0, 0, 0, 0, 0, 0, 0]
    ]
  },
  {
    id: "Martial Arts",
    name: "Martial Arts".localize("game topic"),
    genreWeightings: [1, 0.8, 1, 1, 0.7, 1, 0.8, 0.8, 1, 0.9, 1, 0.9, 0.9, 1, 0.9, 1, 0.9, 1, 0.8, 0.9],
    audienceWeightings: [0.7, 0.9, 1]
  },
  {
    id: "History",
    name: "History".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 1, 1, 0.7, 0.9, 1, 0.9, 0.9, 0.8, 0.8, 0.8, 1, 0.8, 0.9, 0.9, 0.9, 0.9, 0.9],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Horror",
    name: "Horror".localize("game topic"),
    genreWeightings: [1, 1, 0.8, 0.6, 0.7, 0.8, 0.9, 0.7, 0.8, 0.9, 1, 1, 0.8, 0.7, 0.8, 0.8, 0.7, 1, 0.8, 0.9],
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
      [0, 0, 0, 0, 0, 0, 0, 0, 0]
    ]
  },
  {
    id: "Business",
    name: "Business".localize("game topic"),
    genreWeightings: [0.6, 0.8, 0.8, 1, 1, 0.6, 0.6, 0.8, 0.7, 0.7, 0.6, 0.7, 0.7, 0.8, 0.7, 0.6, 0.9, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.7]
  },
  {
    id: "Transport",
    name: "Transport".localize("game topic"),
    genreWeightings: [0.6, 0.6, 0.6, 1, 1, 0.6, 0.6, 0.8, 0.8, 0.7, 0.6, 0.6, 0.6, 0.8, 0.6, 0.6, 0.9, 0.7, 0.7, 0.8],
    audienceWeightings: [0.9, 1, 0.7]
  },
  {
    id: "Comedy",
    name: "Comedy".localize("game topic"),
    genreWeightings: [0.6, 1, 0.8, 0.6, 0.6, 0.6, 0.8, 0.8, 0.7, 0.8, 0.6, 0.8, 0.8, 0.8, 1, 1, 0.7, 0.7, 0.7, 0.6],
    audienceWeightings: [0.8, 0.9, 1]
  },
  {
    id: "Ninja",
    name: "Ninja".localize("game topic"),
    genreWeightings: [1, 0.8, 0.8, 0.6, 0.8, 1, 0.9, 0.8, 0.8, 0.9, 1, 0.9, 1, 0.8, 0.9, 0.9, 0.7, 0.8, 0.9, 0.9],
    audienceWeightings: [1, 0.9, 0.9]
  },
  {
    id: "Romance",
    name: "Romance".localize("game topic"),
    genreWeightings: [0.6, 1, 0.8, 0.9, 0.6, 0.6, 0.8, 0.9, 0.8, 0.7, 0.6, 0.8, 0.8, 0.9, 1, 0.9, 0.8, 0.8, 0.7, 0.6],
    audienceWeightings: [0.8, 1, 1]
  },
  {
    id: "Movies",
    name: "Movies".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.6, 1, 0.6, 0.8, 0.9, 1, 0.9, 0.9, 0.8, 0.7, 0.8, 1, 0.8, 1, 0.7, 0.8, 0.7, 0.7],
    audienceWeightings: [0.9, 1, 0.9]
  },
  {
    id: "Spy",
    name: "Spy".localize("game topic"),
    genreWeightings: [1, 1, 1, 0.8, 0.7, 0.9, 0.9, 0.8, 0.9, 0.9, 1, 1, 1, 0.8, 0.8, 0.8, 0.8, 0.9, 0.9, 0.9],
    audienceWeightings: [0.8, 0.9, 1]
  },
  {
    id: "Detective",
    name: "Detective".localize("game topic"),
    genreWeightings: [0.6, 1, 1, 0.8, 0.6, 0.6, 0.8, 0.9, 0.8, 1, 0.6, 0.9, 0.8, 0.9, 1, 0.9, 0.8, 0.8, 0.7, 0.6],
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
      [0, 0, 0, 0, 0, 0, 0, 0, 0]
    ]
  },
  {
    id: "Cyberpunk",
    name: "Cyberpunk".localize("game topic"),
    genreWeightings: [1, 0.8, 1, 0.8, 0.7, 1, 0.8, 0.7, 0.8, 0.7, 1, 0.9, 1, 0.7, 0.7, 0.6, 0.9, 0.9, 0.9, 0.8],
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
      [0, 0, 0, 0, 0, 0, 0, 0, 0]
    ]
  },
  {
    id: "UFO",
    name: "UFO".localize("game topic"),
    genreWeightings: [1, 0.8, 0.6, 0.8, 1, 0.9, 0.9, 0.8, 0.9, 0.8, 1, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 1],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Hospital",
    name: "Hospital".localize("game topic"),
    genreWeightings: [0.6, 0.6, 0.8, 1, 0.8, 0.6, 0.6, 0.9, 0.8, 0.8, 0.6, 0.7, 0.6, 0.9, 0.7, 0.7, 0.9, 0.8, 0.7, 0.7],
    audienceWeightings: [0.7, 1, 0.8]
  },
  {
    id: "Evolution",
    name: "Evolution".localize("game topic"),
    genreWeightings: [0.7, 0.6, 0.6, 1, 1, 0.7, 0.6, 0.8, 0.8, 0.6, 0.7, 0.6, 0.6, 0.8, 0.6, 0.6, 0.8, 0.8, 0.8, 0.9],
    audienceWeightings: [0.8, 1, 0.7]
  },
  {
    id: "Time Travel",
    name: "Time Travel".localize("game topic"),
    genreWeightings: [0.9, 1, 1, 0.7, 0.6, 0.9, 0.8, 0.7, 0.8, 0.8, 0.9, 1, 1, 0.7, 1, 0.7, 0.8, 0.9, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Life",
    name: "Life".localize("game topic"),
    genreWeightings: [0.6, 1, 0.9, 1, 0.6, 0.6, 0.7, 0.9, 0.8, 0.9, 0.6, 0.8, 0.8, 0.9, 0.9, 0.8, 0.8, 0.8, 0.7, 0.6],
    audienceWeightings: [1, 1, 0.8]
  },
  {
    id: "Virtual Pet",
    name: "Virtual Pet".localize("game topic"),
    genreWeightings: [0.6, 0.8, 0.9, 1, 0.9, 0.6, 0.8, 1, 0.9, 0.8, 0.6, 0.8, 0.7, 1, 0.9, 1, 0.9, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 0.8, 0.7]
  },
  {
    id: "Vocabulary",
    name: "Vocabulary".localize("game topic"),
    genreWeightings: [0.6, 0.6, 0.6, 1, 1, 0.6, 0.8, 1, 0.9, 1, 0.6, 0.6, 0.6, 1, 0.8, 1, 0.9, 0.7, 0.7, 0.8],
    audienceWeightings: [0.9, 1, 0.6]
  },
  {
    id: "Hunting",
    name: "Hunting".localize("game topic"),
    genreWeightings: [1, 0.9, 0.9, 1, 0.7, 1, 1, 0.8, 1, 0.9, 1, 0.9, 1, 1, 0.9, 0.9, 0.9, 1, 0.9, 0.9],
    audienceWeightings: [0.9, 1, 0.9]
  },
  {
    id: "Law",
    name: "Law".localize("game topic"),
    genreWeightings: [0.6, 1, 0.9, 0.9, 0.9, 0.6, 0.6, 0.8, 0.7, 0.9, 0.6, 0.8, 0.8, 0.8, 1, 0.6, 0.9, 0.8, 0.8, 0.8],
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
      [0, 0, 0, 0, 0, 0, 0, 0, 0]
    ]
  },
  {
    id: "Tech Industry",
    name: "Tech Industry".localize("game topic"),
    genreWeightings: [0.6, 0.7, 0.6, 1, 0.6, 0.6, 0.7, 0.9, 0.8, 0.8, 0.6, 0.6, 0.6, 0.9, 0.7, 0.8, 0.7, 0.7, 0.6, 0.6],
    audienceWeightings: [0.9, 1, 0.7]
  },
  {
    id: "City",
    name: "City".localize("game topic"),
    genreWeightings: [0.7, 0.6, 0.7, 1, 1, 0.7, 0.7, 0.9, 0.8, 0.6, 0.7, 0.7, 0.6, 0.9, 0.6, 0.7, 1, 0.8, 0.8, 0.9],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "School",
    name: "School".localize("game topic"),
    genreWeightings: [0.8, 1, 1, 1, 1, 0.8, 0.8, 0.9, 0.9, 0.9, 0.8, 0.9, 0.9, 0.9, 1, 0.8, 1, 0.9, 0.9, 0.9],
    audienceWeightings: [1, 0.9, 0.7]
  },
  {
    id: "Fashion",
    name: "Fashion".localize("game topic"),
    genreWeightings: [0.6, 0.8, 1, 1, 0.6, 0.6, 0.8, 1, 0.9, 0.9, 0.6, 0.8, 0.7, 1, 0.9, 1, 0.9, 0.9, 0.7, 0.6],
    audienceWeightings: [1, 0.8, 0.6]
  },
  {
    id: "Zombies",
    name: "Zombies".localize("game topic"),
    genreWeightings: [1, 0.7, 0.9, 0.7, 0.9, 1, 1, 0.9, 0.9, 0.9, 1, 1, 0.9, 0.9, 0.9, 1, 0.8, 1, 0.9, 0.9],
    audienceWeightings: [0.9, 0.8, 1]
  },
  {
    id: "Hacking",
    name: "Hacking".localize("game topic"),
    genreWeightings: [0.7, 0.8, 0.7, 1, 1, 0.7, 0.6, 0.8, 0.8, 1, 0.7, 0.7, 0.9, 0.8, 0.7, 0.6, 0.9, 0.8, 0.8, 0.9],
    audienceWeightings: [0.7, 0.9, 1]
  },
  {
    id: "Government",
    name: "Government".localize("game topic"),
    genreWeightings: [0.6, 0.6, 0.6, 1, 1, 0.6, 0.6, 0.9, 0.8, 0.6, 0.6, 0.6, 0.6, 0.9, 0.7, 0.7, 0.9, 0.7, 0.7, 0.8],
    audienceWeightings: [0.6, 1, 0.8]
  },
  {
    id: "Prison",
    name: "Prison".localize("game topic"),
    genreWeightings: [1, 1, 0.8, 1, 0.8, 1, 0.8, 0.8, 0.9, 0.8, 1, 0.8, 0.9, 0.8, 0.8, 0.6, 0.9, 1, 0.9, 0.9],
    audienceWeightings: [0.7, 0.9, 1]
  },
  {
    id: "Surgery",
    name: "Surgery".localize("game topic"),
    genreWeightings: [0.8, 0.7, 0.6, 1, 0.7, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.6, 0.6, 0.8, 0.8, 0.7, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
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
      [0, 0, 0, 0, 0, 0, 0, 0, 0]
    ]
  },
  {
    id: "Rythm",
    name: "Rhythm".localize("game topic"),
    genreWeightings: [1, 0.7, 0.7, 1, 0.6, 1, 0.8, 1, 1, 0.9, 1, 0.8, 0.9, 1, 0.9, 1, 0.8, 0.9, 0.8, 0.8],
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
      [0, 0, 0, 0, 0, 0, 0, 0, 0]
    ],
    iconUrl: "./images/topic icons/icon_topic_rhythm.png"
  },
  {
    id: "Superheroes",
    name: "Superheroes".localize("game topic"),
    genreWeightings: [1, 0.6, 0.9, 0.6, 0.6, 0.9, 0.9, 0.6, 0.8, 0.6, 1, 0.8, 0.8, 0.6, 0.6, 0.7, 0.7, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 1]
  },
  {
    id: "Post Apocalyptic",
    name: "Post Apocalyptic".localize("game topic"),
    genreWeightings: [1, 0.8, 1, 0.6, 0.9, 1, 0.8, 0.6, 0.7, 0.7, 1, 0.9, 0.9, 0.6, 0.7, 0.6, 0.9, 1, 1, 0.9],
    audienceWeightings: [0.6, 0.9, 1]
  },
  {
    id: "Alternate History",
    name: "Alternate History".localize("game topic"),
    genreWeightings: [1, 0.8, 1, 0.8, 0.9, 0.9, 0.8, 0.7, 0.8, 0.7, 1, 0.9, 0.9, 0.7, 0.7, 0.6, 0.9, 0.9, 1, 1],
    audienceWeightings: [0.6, 1, 1]
  },
  {
    id: "Vampire",
    name: "Vampire".localize("game topic"),
    genreWeightings: [1, 0.8, 1, 0.6, 0.6, 1, 0.9, 0.6, 0.8, 0.8, 1, 1, 0.8, 0.6, 0.9, 0.7, 0.7, 0.9, 0.9, 0.8],
    audienceWeightings: [0.7, 1, 1]
  },
  {
    id: "Werewolf",
    name: "Werewolf".localize("game topic"),
    genreWeightings: [1, 0.8, 1, 0.6, 0.6, 1, 0.9, 0.6, 0.8, 0.8, 1, 1, 0.9, 0.6, 0.8, 0.7, 0.7, 0.9, 0.9, 0.8],
    audienceWeightings: [0.7, 0.9, 1]
  },
  {
    id: "Aliens",
    name: "Aliens".localize("game topic"),
    genreWeightings: [1, 0.8, 1, 0.6, 0.9, 1, 0.9, 0.6, 0.8, 0.8, 1, 0.9, 0.9, 0.6, 0.8, 0.7, 0.8, 0.9, 1, 1],
    audienceWeightings: [0.9, 1, 1]
  },
  {
    id: "Wild West",
    name: "Wild West".localize("game topic"),
    genreWeightings: [0.9, 0.7, 1, 0.6, 0.6, 1, 0.8, 0.6, 0.7, 0.7, 0.9, 0.9, 0.8, 0.6, 0.7, 0.7, 0.7, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 0.9, 1]
  },
  {
    id: "Dance",
    name: "Dance".localize("game topic"),
    genreWeightings: [0.9, 0.6, 0.6, 1, 0.6, 0.9, 1, 0.8, 1, 0.8, 0.9, 0.7, 0.8, 1, 0.8, 1, 0.7, 0.8, 0.7, 0.8],
    audienceWeightings: [1, 0.9, 0.8]
  },
  {
    id: "Cooking",
    name: "Cooking".localize("game topic"),
    genreWeightings: [0.9, 0.7, 0.8, 1, 0.7, 0.9, 1, 1, 1, 0.8, 0.9, 0.8, 0.8, 1, 0.9, 1, 0.8, 0.9, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.6]
  },
  {
    id: "Farming",
    name: "Farming".localize("game topic"),
    genreWeightings: [0.6, 0.7, 1, 1, 0.8, 0.6, 0.8, 1, 0.8, 0.8, 0.6, 0.8, 0.6, 1, 0.8, 0.9, 1, 0.9, 0.8, 0.7],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Crime",
    name: "Crime".localize("game topic"),
    genreWeightings: [1, 0.7, 0.8, 0.9, 0.7, 0.9, 0.8, 0.8, 0.8, 0.6, 1, 0.8, 0.9, 0.8, 0.6, 0.6, 0.8, 0.9, 0.8, 0.9],
    audienceWeightings: [0.6, 0.8, 1]
  },
  {
    id: "Disasters",
    name: "Disasters".localize("game topic"),
    genreWeightings: [0.9, 0.8, 0.7, 1, 1, 0.9, 0.8, 0.9, 0.9, 0.8, 0.9, 0.8, 0.9, 0.9, 0.8, 0.7, 0.9, 1, 0.9, 1],
    audienceWeightings: [0.7, 0.9, 1]
  },
  {
    id: "Assassin",
    name: "Assassin".localize("game topic"),
    genreWeightings: [1, 0.7, 1, 0.8, 0.6, 1, 0.8, 0.7, 0.8, 0.6, 0.8, 0.9, 1, 0.7, 0.6, 0.6, 0.8, 0.9, 0.9, 0.8],
    audienceWeightings: [0.6, 0.8, 1]
  },
  {
    id: "Thief",
    name: "Thief".localize("game topic"),
    genreWeightings: [0.9, 0.8, 1, 0.8, 0.9, 0.9, 0.8, 0.8, 0.8, 0.9, 0.9, 0.9, 1, 0.8, 0.8, 0.7, 0.9, 0.9, 0.9, 0.9],
    audienceWeightings: [0.7, 1, 1]
  },
  {
    id: "Colonization",
    name: "Colonization".localize("game topic"),
    genreWeightings: [0.7, 0.6, 0.6, 1, 1, 0.7, 0.7, 0.9, 0.8, 0.6, 0.7, 0.6, 0.6, 0.9, 0.6, 0.7, 0.9, 0.8, 0.8, 0.9],
    audienceWeightings: [0.7, 1, 0.8]
  },
  {
    id: "Construction",
    name: "Construction".localize("game topic"),
    genreWeightings: [0.7, 0.6, 0.6, 1, 0.9, 0.7, 0.8, 0.9, 0.8, 0.8, 0.7, 0.6, 0.6, 0.9, 0.7, 0.8, 1, 0.8, 0.7, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Mythology",
    name: "Mythology".localize("game topic"),
    genreWeightings: [1, 0.8, 0.9, 0.9, 0.8, 1, 0.9, 0.8, 0.9, 0.8, 0.9, 0.9, 0.9, 0.8, 0.8, 0.7, 0.9, 0.9, 0.8, 0.9],
    audienceWeightings: [0.7, 1, 1]
  },
  {
    id: "Abstract",
    name: "Abstract".localize("game topic"),
    genreWeightings: [0.9, 1, 0.6, 0.6, 0.8, 0.9, 0.8, 0.6, 0.7, 1, 0.9, 0.8, 1, 0.6, 0.8, 0.6, 0.7, 0.7, 0.8, 0.9],
    audienceWeightings: [0.8, 0.9, 1]
  },
  {
    id: "Mad Science",
    name: "Mad Science".localize("game topic"),
    genreWeightings: [0.9, 1, 0.7, 0.9, 0.6, 0.9, 0.8, 0.8, 0.8, 0.9, 0.9, 0.8, 1, 0.8, 0.8, 0.6, 0.7, 0.8, 0.7, 0.8],
    audienceWeightings: [0.8, 0.9, 1]
  },
  {
    id: "Extreme Sports",
    name: "Extreme Sports".localize("game topic"),
    genreWeightings: [1, 0.6, 0.6, 1, 0.7, 1, 1, 1, 1, 0.8, 1, 0.7, 0.8, 1, 0.8, 0.9, 0.8, 0.9, 0.8, 0.9],
    audienceWeightings: [1, 0.7, 1]
  },
  {
    id: "Dystopian",
    name: "Dystopian".localize("game topic"),
    genreWeightings: [0.8, 0.9, 0.8, 1, 0.9, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.6, 0.9, 1, 0.8, 0.9],
    audienceWeightings: [0.6, 0.8, 1]
  },
  {
    id: "Expedition",
    name: "Expedition".localize("game topic"),
    genreWeightings: [0.7, 0.9, 0.6, 0.9, 1, 0.7, 0.6, 0.8, 0.7, 0.8, 0.7, 0.7, 0.8, 0.8, 0.8, 0.6, 0.8, 0.9, 0.8, 0.9],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Technology",
    name: "Technology".localize("game topic"),
    genreWeightings: [0.6, 0.7, 0.6, 1, 0.9, 0.6, 0.6, 0.8, 0.7, 0.8, 0.6, 0.6, 0.6, 0.8, 0.6, 0.6, 0.8, 0.7, 0.7, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Esports",
    name: "Esports".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 1, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 1],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Board Games",
    name: "Board Games".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.8]
  },
  {
    id: "Card Games",
    name: "Card Games".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.8]
  },
  {
    id: "Open World",
    name: "Open World".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.9, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 1]
  },
  {
    id: "Roguelike",
    name: "Roguelike".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8],
    audienceWeightings: [0.7, 1, 1]
  },
  {
    id: "Metroidvania",
    name: "Metroidvania".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Soulslike",
    name: "Soulslike".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8],
    audienceWeightings: [0.6, 0.9, 1]
  },
  {
    id: "Streaming",
    name: "Streaming".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Social Media",
    name: "Social Media".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Influencer",
    name: "Influencer".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.7]
  },
  {
    id: "Robotics",
    name: "Robotics".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Mecha",
    name: "Mecha".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Underwater",
    name: "Underwater".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Dinosaurs",
    name: "Dinosaurs".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.9]
  },
  {
    id: "Theme Park",
    name: "Theme Park".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.8]
  },
  {
    id: "Theme Restaurant",
    name: "Theme Restaurant".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Police",
    name: "Police".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 1, 1]
  },
  {
    id: "Firefighters",
    name: "Firefighters".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Rescue",
    name: "Rescue".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Surveillance",
    name: "Surveillance".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.6, 0.9, 1]
  },
  {
    id: "Espionage",
    name: "Espionage".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 0.9, 1]
  },
  {
    id: "Archaeology",
    name: "Archaeology".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Treasure Hunting",
    name: "Treasure Hunting".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.9]
  },
  {
    id: "Magic School",
    name: "Magic School".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.8]
  },
  {
    id: "Supernatural",
    name: "Supernatural".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 0.9, 1]
  },
  {
    id: "Occult",
    name: "Occult".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 1, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.6, 0.9, 1]
  },
  {
    id: "Kaiju",
    name: "Kaiju".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.9]
  },
  {
    id: "Cybersecurity",
    name: "Cybersecurity".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 1, 1]
  },
  {
    id: "Artificial Intelligence",
    name: "Artificial Intelligence".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Space Colony",
    name: "Space Colony".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.9, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Mars",
    name: "Mars".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Asteroid Mining",
    name: "Asteroid Mining".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 1, 0.9]
  },
  {
    id: "Naval Combat",
    name: "Naval Combat".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 0.9, 1]
  },
  {
    id: "Trains",
    name: "Trains".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Trucking",
    name: "Trucking".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Skateboarding",
    name: "Skateboarding".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 0.9, 0.8]
  },
  {
    id: "Snowboarding",
    name: "Snowboarding".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 0.9, 0.8]
  },
  {
    id: "Parkour",
    name: "Parkour".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.9]
  },
  {
    id: "Fitness",
    name: "Fitness".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.7]
  },
  {
    id: "Meditation",
    name: "Meditation".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.8]
  },
  {
    id: "Education",
    name: "Education".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.7]
  },
  {
    id: "Party Game",
    name: "Party Game".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.7]
  },
  {
    id: "Dating",
    name: "Dating".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Parenting",
    name: "Parenting".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Pets",
    name: "Pets".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.7]
  },
  {
    id: "Crafting",
    name: "Crafting".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.9, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Mining",
    name: "Mining".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Base Building",
    name: "Base Building".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.9, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Tower Defense",
    name: "Tower Defense".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8],
    audienceWeightings: [1, 1, 0.8]
  },
  {
    id: "Auto Battler",
    name: "Auto Battler".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Hero Shooter",
    name: "Hero Shooter".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.9],
    audienceWeightings: [0.7, 1, 1]
  },
  {
    id: "Extraction",
    name: "Extraction".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.9],
    audienceWeightings: [0.6, 0.9, 1]
  },
  {
    id: "Arena Combat",
    name: "Arena Combat".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Tactical Ops",
    name: "Tactical Ops".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.6, 0.9, 1]
  },
  {
    id: "Supernatural Detective",
    name: "Supernatural Detective".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 1, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 0.9, 1]
  },
  {
    id: "Medical Drama",
    name: "Medical Drama".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 1, 0.9]
  },
  {
    id: "Courtroom",
    name: "Courtroom".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.8]
  },
  {
    id: "Political Campaign",
    name: "Political Campaign".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.6, 1, 0.9]
  },
  {
    id: "Stock Market",
    name: "Stock Market".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.6, 1, 0.9]
  },
  {
    id: "Cryptocurrency",
    name: "Cryptocurrency".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 1, 0.9]
  },
  {
    id: "Startups",
    name: "Startups".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.8]
  },
  {
    id: "Virtual Reality",
    name: "Virtual Reality".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 1, 1]
  },
  {
    id: "Augmented Reality",
    name: "Augmented Reality".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Metaverse",
    name: "Metaverse".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Live Service",
    name: "Live Service".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 1],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Gacha",
    name: "Gacha".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Idle Game",
    name: "Idle Game".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.7]
  },
  {
    id: "Deckbuilder",
    name: "Deckbuilder".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Escape Room",
    name: "Escape Room".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "True Crime",
    name: "True Crime".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.6, 0.9, 1]
  },
  {
    id: "Documentary",
    name: "Documentary".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 1, 0.9]
  },
  {
    id: "Journalism",
    name: "Journalism".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 1, 0.9]
  },
  {
    id: "Museum",
    name: "Museum".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.8]
  },
  {
    id: "Zoo",
    name: "Zoo".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.7]
  },
  {
    id: "Aquarium",
    name: "Aquarium".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.7]
  },
  {
    id: "Theme Hotel",
    name: "Theme Hotel".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.8]
  },
  {
    id: "Airport",
    name: "Airport".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.8]
  },
  {
    id: "Logistics",
    name: "Logistics".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 1, 0.8]
  },
  {
    id: "Factory",
    name: "Factory".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.8]
  },
  {
    id: "Restaurant",
    name: "Restaurant".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Bakery",
    name: "Bakery".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.7]
  },
  {
    id: "Coffee Shop",
    name: "Coffee Shop".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.8]
  },
  {
    id: "Animal Shelter",
    name: "Animal Shelter".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.7, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.7]
  },
  {
    id: "Cozy",
    name: "Cozy".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.7]
  },
  {
    id: "Mythic Quest",
    name: "Mythic Quest".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Monster Taming",
    name: "Monster Taming".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.7]
  },
  {
    id: "Space Opera",
    name: "Space Opera".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 1, 1]
  },
  {
    id: "Noir",
    name: "Noir".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.6, 0.9, 1]
  },
  {
    id: "Heist",
    name: "Heist".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.6, 0.9, 1]
  },
  {
    id: "Samurai",
    name: "Samurai".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 1]
  },
  {
    id: "Gladiator",
    name: "Gladiator".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 0.9, 1]
  },
  {
    id: "Wrestling",
    name: "Wrestling".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 0.9]
  },
  {
    id: "Boxing",
    name: "Boxing".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.7, 1, 1]
  },
  {
    id: "Basketball",
    name: "Basketball".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.8]
  },
  {
    id: "Soccer",
    name: "Soccer".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.8]
  },
  {
    id: "Baseball",
    name: "Baseball".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.8]
  },
  {
    id: "American Football",
    name: "American Football".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.9]
  },
  {
    id: "Motorsport",
    name: "Motorsport".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.9, 1, 0.9]
  },
  {
    id: "Street Racing",
    name: "Street Racing".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.6, 0.8, 0.8, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [0.8, 1, 1]
  },
  {
    id: "Monster Truck",
    name: "Monster Truck".localize("game topic"),
    genreWeightings: [0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 1, 1, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8],
    audienceWeightings: [1, 1, 0.8]
  }
];
if (GameFlags.ghg6 && Topics.topics.some(function(topic) { return GameGenre.getAll().length != topic.genreWeightings.length || topic.genreWeightings.some(function(weighting) { return 0.6 > weighting || 1 < weighting }) || topic.missionOverrides && topic.missionOverrides.length != GameGenre.getAll().length })) throw "invalid topic data";
"use strict"; // quirk gốc: directive lạc giữa bundle (vô tác dụng ở vị trí này) — giữ nguyên
