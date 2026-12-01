/**
 * domain/content/platforms.js — Data các hệ máy (console/PC/mobile) + công thức thị trường.
 * Định nghĩa global: Platforms (allPlatforms + các hàm market size, weighting, ngày phát hành/khai tử).
 * Mỗi platform: id gọn không dấu cách (format save mới), name, company (hãng thật: Nintendo/Sony/Microsoft/Sega…),
 *   startAmount/unitsSold (triệu máy x5E6 = thị trường), marketKeyPoints (mốc tăng trưởng theo ngày),
 *   licencePrize (phí licence), published/platformRetireDate ("năm/tháng/tuần"), developmentCosts,
 *   genreWeightings theo thứ tự GameGenre.getAll(), audienceWeightings[3], techLevel.
 * Ngày khai tử "260/12/4" = không bao giờ khai tử (PC, Switch, XboxSeriesX, PS5…).
 *
 * Quy đổi amount: số triệu thiết bị/người chơi thực tế / 5 (vì runtime tính marketSize = 5E6 * amount).
 * Ví dụ PS2 160M máy → unitsSold: 32, không phải 160.
 * Nguồn: Nintendo IR, Sony SIE, VGChartz, Newzoo, StatCounter, Omdia, IDC.
 */

import { GameGenre } from "../models/game-genre.js";
import { General } from "../simulation/general.js";
import { Company } from "../models/company.js";
import { Game } from "../models/game.js";
import { GameManager } from "../../core/game-manager.js";
import { GameFlags } from "../../boot/game-flags.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let Platforms = {};
(function () {
  const PLATFORM_ID_ALIASES = { iPhone: "iOS", iPad: "iOS", Surface: "PC", Ouya: "Android" };
  // Chuẩn hoá trọng số audience: cộng bonus theo bậc (>=0.8 +0.2, >=0.7 +0.1, còn lại +0.05)
  Platforms.getNormalizedAudienceWeighting = function (weighting) {
    return 0.8 <= weighting ? weighting + 0.2 : 0.7 <= weighting ? weighting + 0.1 : weighting + 0.05;
  };
  // Chuẩn hoá trọng số genre: ánh xạ bậc 0.6-1 thành 0.9-1.1 (so sánh bằng == từng mốc)
  Platforms.getNormalizedGenreWeighting = function (weighting) {
    return 1 == weighting
      ? 1.1
      : 0.9 == weighting
        ? 1.05
        : 0.8 == weighting
          ? 1
          : 0.7 == weighting
            ? 0.95
            : 0.6 == weighting
              ? 0.9
              : 1;
  };
  // Trọng số genre đã chuẩn hoá của 1 platform; genre phụ (nếu có) tính 1/3, genre chính 2/3
  Platforms.getNormGenreWeighting = function (genreWeightings, genre, secondGenre) {
    if (undefined === genreWeightings) return 1;
    if (secondGenre)
      return (
        (Platforms.getNormGenreWeighting(genreWeightings, secondGenre) +
          2 * Platforms.getNormGenreWeighting(genreWeightings, genre)) /
        3
      );
    return Platforms.getNormalizedGenreWeighting(GameGenre.getGenreWeighting(genreWeightings, genre));
  };
  // 5 platform có sẵn từ đầu game (ảnh nằm ở thư mục gốc thay vì superb/)
  const initialPlatforms = [
    {
      id: "PC",
      name: "PC",
      imageDates: ["1/1/1", "4/9/1", "16/3/1", "23/4/5"],
      startAmount: 0.4,
      marketKeyPoints: [
        {
          date: "2/1/1",
          amount: 1,
        },
        {
          date: "4/1/1",
          amount: 3,
        },
        {
          date: "11/5/2",
          amount: 20,
        },
        {
          date: "16/12/1",
          amount: 60,
        },
        {
          date: "20/7/1",
          amount: 100,
        },
        {
          date: "26/12/4",
          amount: 150,
        },
        {
          date: "33/12/4",
          amount: 187.2,
        },
      ],
      unitsSold: 187.2,
      licencePrize: 0,
      published: "1/1/1",
      platformRetireDate: "260/12/4",
      developmentCosts: 5000,
      genreWeightings: [
        0.9, 1, 0.9, 1, 1, 1, 0.8, 0.8, 0.8, 0.8, 0.9, 0.9, 1, 0.8, 0.9, 0.6, 1, 0.9, 0.9, 0.9,
      ],
      audienceWeightings: [0.8, 0.9, 1],
    },
    {
      id: "C64",
      name: "Commodore 64",
      company: "Commodore",
      startAmount: 0.07,
      marketKeyPoints: [
        {
          date: "2/5/1",
          amount: 0.35,
        },
        {
          date: "3/1/1",
          amount: 0.85,
        },
        {
          date: "4/1/1",
          amount: 1.8,
        },
      ],
      unitsSold: 2.5,
      licencePrize: 0,
      published: "1/1/1",
      platformRetireDate: "4/6/2",
      developmentCosts: 20000,
      genreWeightings: [
        0.9, 1, 0.9, 0.9, 1, 0.9, 0.8, 0.8, 0.8, 1, 0.9, 0.9, 1, 0.8, 0.9, 0.7, 0.9, 0.9, 0.9, 1,
      ],
      audienceWeightings: [0.8, 0.9, 1],
      techLevel: 1,
    },
    {
      id: "NES",
      name: "NES",
      company: "Nintendo",
      startAmount: 0.2,
      marketKeyPoints: [
        {
          date: "2/5/1",
          amount: 0.8,
        },
        {
          date: "3/1/1",
          amount: 2.5,
        },
        {
          date: "4/1/1",
          amount: 7.5,
        },
        {
          date: "5/12/4",
          amount: 11,
        },
      ],
      unitsSold: 12.382,
      licencePrize: 80000,
      published: "2/1/2",
      platformRetireDate: "6/6/2",
      developmentCosts: 30000,
      genreWeightings: [
        0.8, 0.7, 0.8, 0.8, 0.7, 0.8, 1, 0.9, 0.9, 0.9, 0.8, 0.8, 0.8, 0.9, 0.9, 1, 0.8, 0.8, 0.8, 0.8,
      ],
      audienceWeightings: [1, 0.9, 0.6],
      techLevel: 2,
    },
    {
      id: "MasterSystem",
      name: "Master System",
      company: "Sega",
      startAmount: 0.15,
      marketKeyPoints: [
        {
          date: "4/1/1",
          amount: 1,
        },
        {
          date: "6/6/2",
          amount: 2.4,
        },
        {
          date: "9/1/1",
          amount: 3.5,
        },
      ],
      unitsSold: 4.168,
      licencePrize: 80000,
      published: "3/2/3",
      platformRetireDate: "11/3/4",
      developmentCosts: 30000,
      genreWeightings: [
        0.9, 0.7, 0.8, 0.8, 0.7, 0.9, 1, 0.9, 0.8, 0.9, 0.9, 0.8, 0.8, 0.9, 0.9, 1, 0.8, 0.8, 0.8, 0.8,
      ],
      audienceWeightings: [0.9, 1, 0.7],
      techLevel: 2,
    },
    {
      id: "GameBoy",
      name: "Game Boy",
      company: "Nintendo",
      startAmount: 0.6,
      marketKeyPoints: [
        {
          date: "5/1/1",
          amount: 3,
        },
        {
          date: "8/1/1",
          amount: 9,
        },
        {
          date: "11/1/1",
          amount: 17,
        },
        {
          date: "14/1/1",
          amount: 23,
        },
      ],
      unitsSold: 23.738,
      licencePrize: 50000,
      published: "3/9/2",
      platformRetireDate: "14/4/2",
      developmentCosts: 30000,
      genreWeightings: [
        0.8, 0.7, 0.9, 0.9, 0.6, 0.8, 0.9, 1, 0.9, 1, 0.8, 0.8, 0.8, 0.8, 0.9, 1, 0.8, 0.9, 0.8, 0.7,
      ],
      audienceWeightings: [1, 0.9, 0.6],
      techLevel: 2,
    },
  ];
  Platforms.allPlatforms = [];
  Platforms.allPlatforms.addRange(initialPlatforms);
  Platforms.allPlatforms.addRange([
    {
      id: "GameGear",
      name: "Game Gear",
      company: "Sega",
      startAmount: 0.12,
      marketKeyPoints: [
        {
          date: "5/1/1",
          amount: 0.8,
        },
        {
          date: "6/6/1",
          amount: 1.5,
        },
        {
          date: "7/6/1",
          amount: 2,
        },
      ],
      unitsSold: 2.124,
      licencePrize: 50000,
      published: "4/2/4",
      platformRetireDate: "8/4/1",
      developmentCosts: 30000,
      genreWeightings: [
        0.9, 0.8, 0.8, 0.9, 0.6, 0.9, 1, 1, 0.9, 0.9, 0.9, 0.8, 0.9, 1, 0.9, 1, 0.8, 0.9, 0.8, 0.8,
      ],
      audienceWeightings: [0.9, 1, 0.8],
      techLevel: 3,
    },
    {
      id: "Genesis",
      name: "Sega Genesis",
      company: "Sega",
      startAmount: 0.25,
      marketKeyPoints: [
        {
          date: "6/1/1",
          amount: 1.2,
        },
        {
          date: "8/1/1",
          amount: 4.6,
        },
        {
          date: "10/1/1",
          amount: 6.5,
        },
      ],
      unitsSold: 6.812,
      licencePrize: 100000,
      published: "5/2/4",
      platformRetireDate: "10/11/1",
      developmentCosts: 50000,
      genreWeightings: [
        1, 0.8, 0.8, 0.9, 0.6, 1, 0.9, 0.9, 0.9, 0.8, 0.9, 0.9, 0.9, 0.8, 0.8, 0.7, 0.8, 0.9, 0.8, 0.8,
      ],
      audienceWeightings: [0.8, 1, 0.9],
      techLevel: 3,
    },
    {
      id: "SNES",
      name: "SNES",
      company: "Nintendo",
      startAmount: 0.3,
      marketKeyPoints: [
        {
          date: "6/6/1",
          amount: 2.2,
        },
        {
          date: "8/1/1",
          amount: 7.2,
        },
        {
          date: "9/1/1",
          amount: 9.3,
        },
      ],
      unitsSold: 9.82,
      licencePrize: 50000,
      published: "5/12/4",
      platformRetireDate: "9/8/1",
      developmentCosts: 60000,
      genreWeightings: [
        0.9, 0.9, 0.9, 1, 0.7, 0.9, 1, 1, 0.9, 0.9, 0.9, 0.9, 0.9, 1, 0.9, 0.9, 0.9, 0.9, 0.8, 0.8,
      ],
      audienceWeightings: [1, 0.9, 0.7],
      techLevel: 3,
    },
    {
      id: "PS1",
      name: "PlayStation",
      company: "Sony",
      startAmount: 0.6,
      marketKeyPoints: [
        {
          date: "8/1/1",
          amount: 3,
        },
        {
          date: "10/1/1",
          amount: 12,
        },
        {
          date: "12/1/1",
          amount: 19.5,
        },
      ],
      unitsSold: 20.48,
      licencePrize: 200000,
      published: "7/7/1",
      platformRetireDate: "12/11/3",
      developmentCosts: 60000,
      genreWeightings: [
        1, 0.8, 1, 0.9, 0.7, 1, 0.8, 0.8, 1, 0.7, 1, 1, 0.9, 0.9, 0.7, 0.6, 0.9, 1, 0.9, 0.9,
      ],
      audienceWeightings: [0.8, 1, 0.9],
      techLevel: 3,
    },
    {
      id: "N64",
      name: "Nintendo 64",
      company: "Nintendo",
      startAmount: 0.5,
      marketKeyPoints: [
        {
          date: "9/7/1",
          amount: 1.7,
        },
        {
          date: "11/1/1",
          amount: 4.8,
        },
        {
          date: "13/1/1",
          amount: 6.4,
        },
      ],
      unitsSold: 6.586,
      licencePrize: 200000,
      published: "9/2/1",
      platformRetireDate: "13/5/4",
      developmentCosts: 60000,
      genreWeightings: [
        0.9, 0.8, 0.7, 0.8, 0.7, 0.9, 1, 0.9, 1, 0.9, 0.9, 0.8, 0.9, 0.9, 0.9, 0.9, 0.7, 0.8, 0.8, 0.8,
      ],
      audienceWeightings: [1, 0.9, 0.9],
      techLevel: 3,
    },
    {
      id: "Dreamcast",
      name: "Dreamcast",
      company: "Sega",
      startAmount: 0.2,
      marketKeyPoints: [
        {
          date: "11/4/2",
          amount: 0.9,
        },
        {
          date: "12/8/1",
          amount: 1.6,
        },
        {
          date: "13/8/1",
          amount: 1.82,
        },
      ],
      unitsSold: 1.826,
      licencePrize: 250000,
      published: "10/8/3",
      platformRetireDate: "14/1/4",
      developmentCosts: 60000,
      genreWeightings: [
        1, 0.7, 0.8, 1, 0.7, 1, 0.9, 0.9, 1, 0.7, 1, 0.8, 0.9, 0.9, 0.7, 0.7, 0.8, 0.9, 0.8, 0.9,
      ],
      audienceWeightings: [0.7, 1, 1],
      techLevel: 4,
    },
    {
      id: "PS2",
      name: "PlayStation 2",
      company: "Sony",
      startAmount: 1.2,
      marketKeyPoints: [
        {
          date: "12/6/1",
          amount: 6,
        },
        {
          date: "14/1/1",
          amount: 18,
        },
        {
          date: "16/1/1",
          amount: 28,
        },
        {
          date: "18/1/1",
          amount: 31.5,
        },
      ],
      unitsSold: 32,
      licencePrize: 350000,
      published: "11/5/2",
      platformRetireDate: "18/6/3",
      developmentCosts: 70000,
      genreWeightings: [
        1, 0.8, 1, 0.9, 0.7, 1, 1, 0.9, 1, 0.9, 1, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 1, 0.9, 0.9,
      ],
      audienceWeightings: [0.9, 1, 0.8],
      techLevel: 4,
    },
    {
      id: "Xbox",
      name: "Xbox",
      company: "Microsoft",
      startAmount: 0.4,
      marketKeyPoints: [
        {
          date: "12/10/1",
          amount: 1.4,
        },
        {
          date: "14/4/1",
          amount: 3.4,
        },
        {
          date: "16/6/1",
          amount: 4.8,
        },
      ],
      unitsSold: 4.93,
      licencePrize: 350000,
      published: "11/12/4",
      platformRetireDate: "17/2/3",
      developmentCosts: 70000,
      genreWeightings: [
        1, 0.8, 0.9, 0.9, 0.7, 1, 0.9, 0.9, 0.9, 0.8, 1, 0.9, 0.8, 0.8, 0.8, 0.7, 0.8, 0.9, 0.9, 0.9,
      ],
      audienceWeightings: [0.8, 1, 0.9],
      techLevel: 4,
    },
    {
      id: "GameCube",
      name: "GameCube",
      company: "Nintendo",
      startAmount: 0.3,
      marketKeyPoints: [
        {
          date: "13/8/1",
          amount: 1.6,
        },
        {
          date: "15/1/1",
          amount: 3.5,
        },
        {
          date: "16/6/1",
          amount: 4.2,
        },
      ],
      unitsSold: 4.348,
      licencePrize: 450000,
      published: "12/12/1",
      platformRetireDate: "17/2/3",
      developmentCosts: 90000,
      genreWeightings: [
        0.8, 0.8, 0.7, 0.8, 0.7, 0.8, 1, 0.9, 0.9, 0.9, 0.8, 0.8, 0.8, 0.9, 0.9, 1, 0.7, 0.8, 0.7, 0.8,
      ],
      audienceWeightings: [0.9, 0.9, 0.8],
      techLevel: 3,
    },
    {
      id: "NDS",
      name: "Nintendo DS",
      company: "Nintendo",
      startAmount: 0.8,
      marketKeyPoints: [
        {
          date: "15/1/1",
          amount: 4,
        },
        {
          date: "17/1/1",
          amount: 14,
        },
        {
          date: "19/1/1",
          amount: 25,
        },
        {
          date: "20/1/1",
          amount: 30,
        },
      ],
      unitsSold: 30.804,
      licencePrize: 350000,
      published: "13/8/4",
      platformRetireDate: "20/2/4",
      developmentCosts: 50000,
      genreWeightings: [
        0.9, 0.9, 1, 0.9, 0.9, 0.9, 1, 1, 0.9, 1, 0.9, 0.9, 0.9, 0.9, 1, 1, 0.9, 0.9, 0.9, 0.9,
      ],
      audienceWeightings: [1, 0.9, 0.8],
      techLevel: 3,
    },
    {
      id: "PSP",
      name: "PSP",
      company: "Sony",
      startAmount: 0.6,
      marketKeyPoints: [
        {
          date: "15/6/1",
          amount: 3,
        },
        {
          date: "17/1/1",
          amount: 8,
        },
        {
          date: "19/1/1",
          amount: 13.5,
        },
        {
          date: "20/8/1",
          amount: 15,
        },
      ],
      unitsSold: 15.28,
      licencePrize: 350000,
      published: "14/3/4",
      platformRetireDate: "21/1/1",
      developmentCosts: 50000,
      genreWeightings: [
        1, 0.7, 1, 0.8, 0.8, 1, 0.9, 0.8, 0.9, 0.8, 1, 0.9, 0.9, 0.8, 0.9, 0.8, 0.9, 0.9, 0.9, 0.9,
      ],
      audienceWeightings: [0.8, 0.9, 1],
      techLevel: 4,
    },
    {
      id: "Xbox360",
      name: "Xbox 360",
      company: "Microsoft",
      startAmount: 0.9,
      marketKeyPoints: [
        {
          date: "18/1/1",
          amount: 4,
        },
        {
          date: "20/1/1",
          amount: 10,
        },
        {
          date: "22/1/1",
          amount: 15.5,
        },
        {
          date: "24/1/1",
          amount: 17,
        },
      ],
      unitsSold: 17.146,
      licencePrize: 500000,
      published: "16/8/4",
      platformRetireDate: "24/2/3",
      developmentCosts: 80000,
      genreWeightings: [
        1, 0.9, 1, 0.9, 0.7, 1, 1, 1, 1, 0.9, 1, 1, 1, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9,
      ],
      audienceWeightings: [0.8, 0.9, 1],
      techLevel: 5,
    },
    {
      id: "Wii",
      name: "Wii",
      company: "Nintendo",
      startAmount: 1,
      marketKeyPoints: [
        {
          date: "18/1/1",
          amount: 6,
        },
        {
          date: "19/6/1",
          amount: 14,
        },
        {
          date: "20/12/1",
          amount: 19,
        },
        {
          date: "21/6/1",
          amount: 20.326,
        },
      ],
      unitsSold: 20.326,
      licencePrize: 500000,
      published: "17/4/4",
      platformRetireDate: "21/6/3",
      developmentCosts: 80000,
      genreWeightings: [
        0.8, 0.6, 0.7, 1, 0.7, 0.8, 0.9, 1, 0.9, 0.9, 0.8, 0.7, 0.7, 1, 0.8, 1, 0.8, 0.8, 0.7, 0.8,
      ],
      audienceWeightings: [1, 1, 0.7],
      techLevel: 4,
    },
    {
      id: "PS3",
      name: "PlayStation 3",
      company: "Sony",
      startAmount: 0.8,
      marketKeyPoints: [
        {
          date: "19/1/1",
          amount: 3.5,
        },
        {
          date: "21/1/1",
          amount: 10,
        },
        {
          date: "23/1/1",
          amount: 16,
        },
        {
          date: "24/6/1",
          amount: 17.3,
        },
      ],
      unitsSold: 17.48,
      licencePrize: 500000,
      published: "17/12/4",
      platformRetireDate: "24/9/3",
      developmentCosts: 80000,
      genreWeightings: [
        1, 0.9, 0.9, 1, 0.7, 1, 0.9, 0.9, 0.9, 0.9, 1, 0.9, 1, 0.9, 0.9, 0.8, 0.9, 0.9, 0.9, 0.9,
      ],
      audienceWeightings: [0.8, 1, 0.9],
      techLevel: 5,
    },
    {
      id: "iOS",
      name: "iOS",
      company: "Apple",
      iconUri: "",
      startAmount: 0.3,
      marketKeyPoints: [
        {
          date: "19/7/4",
          amount: 10,
        },
        {
          date: "22/10/4",
          amount: 50,
        },
        {
          date: "26/12/4",
          amount: 100,
        },
        {
          date: "33/12/4",
          amount: 175.5,
        },
      ],
      unitsSold: 175.5,
      licencePrize: 500000,
      published: "18/9/1",
      platformRetireDate: "260/12/4",
      developmentCosts: 80000,
      genreWeightings: [
        0.8, 0.9, 0.7, 0.9, 0.9, 0.8, 0.9, 1, 0.9, 1, 0.8, 0.8, 0.9, 0.9, 0.9, 1, 0.8, 0.8, 0.8, 0.9,
      ],
      audienceWeightings: [0.9, 1, 0.6],
      techLevel: 4,
    },
    {
      id: "Android",
      name: "Android",
      company: "Google",
      iconUri: "",
      startAmount: 0.1,
      marketKeyPoints: [
        {
          date: "20/12/4",
          amount: 10,
        },
        {
          date: "22/10/4",
          amount: 100,
        },
        {
          date: "26/12/4",
          amount: 260,
        },
        {
          date: "33/12/4",
          amount: 422.16,
        },
      ],
      unitsSold: 422.16,
      licencePrize: 350000,
      published: "19/1/1",
      platformRetireDate: "260/12/4",
      developmentCosts: 75000,
      genreWeightings: [
        0.9, 0.8, 0.7, 0.9, 0.8, 0.9, 0.9, 1, 0.9, 1, 0.9, 0.8, 0.8, 0.9, 0.8, 1, 0.8, 0.8, 0.8, 0.8,
      ],
      audienceWeightings: [0.9, 1, 0.7],
      techLevel: 4,
    },
    {
      id: "WiiU",
      name: "Wii U",
      company: "Nintendo",
      startAmount: 0.4,
      marketKeyPoints: [
        {
          date: "22/1/1",
          amount: 1.2,
        },
        {
          date: "24/1/1",
          amount: 2.2,
        },
        {
          date: "26/1/1",
          amount: 2.7,
        },
      ],
      unitsSold: 2.712,
      licencePrize: 1000000,
      published: "20/12/4",
      platformRetireDate: "26/5/2",
      developmentCosts: 80000,
      genreWeightings: [
        0.9, 0.7, 0.8, 1, 0.7, 0.9, 1, 0.9, 1, 0.9, 0.9, 0.8, 0.8, 1, 0.9, 1, 0.8, 0.9, 0.8, 0.8,
      ],
      audienceWeightings: [0.9, 1, 0.7],
      techLevel: 5,
    },
    {
      id: "XboxOne",
      name: "Xbox One",
      company: "Microsoft",
      startAmount: 1,
      marketKeyPoints: [
        {
          date: "24/9/1",
          amount: 3,
        },
        {
          date: "26/1/1",
          amount: 7,
        },
        {
          date: "28/1/1",
          amount: 10.5,
        },
        {
          date: "29/12/4",
          amount: 11.592,
        },
      ],
      unitsSold: 11.592,
      licencePrize: 1000000,
      published: "23/8/4",
      platformRetireDate: "29/12/4",
      developmentCosts: 100000,
      genreWeightings: [
        1, 0.8, 0.9, 0.9, 0.7, 1, 1, 0.9, 0.9, 0.9, 1, 0.9, 0.9, 0.9, 0.9, 0.9, 0.8, 0.9, 0.9, 0.9,
      ],
      audienceWeightings: [0.7, 1, 0.8],
      techLevel: 6,
    },
    {
      id: "PS4",
      name: "PlayStation 4",
      company: "Sony",
      startAmount: 1.4,
      marketKeyPoints: [
        {
          date: "24/9/1",
          amount: 5,
        },
        {
          date: "26/1/1",
          amount: 13,
        },
        {
          date: "28/1/1",
          amount: 20,
        },
        {
          date: "29/4/4",
          amount: 23.44,
        },
      ],
      unitsSold: 23.44,
      licencePrize: 1000000,
      published: "23/10/4",
      platformRetireDate: "29/4/4",
      developmentCosts: 100000,
      genreWeightings: [
        1, 0.8, 1, 0.9, 0.7, 1, 1, 0.9, 0.9, 0.9, 1, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 1, 0.9, 0.9,
      ],
      audienceWeightings: [0.8, 1, 0.9],
      techLevel: 6,
    },
    {
      id: "VR",
      name: "VR",
      company: "Oculus VR",
      iconUri: "",
      startAmount: 0.1,
      marketKeyPoints: [
        {
          date: "27/10/4",
          amount: 1,
        },
        {
          date: "30/10/2",
          amount: 4,
        },
        {
          date: "33/12/4",
          amount: 7,
        },
      ],
      unitsSold: 7,
      licencePrize: 750000,
      published: "25/9/2",
      platformRetireDate: "260/12/4",
      developmentCosts: 120000,
      genreWeightings: [
        1, 0.8, 0.8, 1, 0.7, 1, 1, 0.8, 1, 0.9, 1, 1, 0.9, 0.9, 0.9, 0.9, 0.8, 0.9, 0.8, 0.9,
      ],
      audienceWeightings: [0.7, 0.9, 1],
      techLevel: 6,
    },
    {
      id: "Switch",
      name: "Nintendo Switch",
      company: "Nintendo",
      startAmount: 1,
      marketKeyPoints: [
        {
          date: "26/6/1",
          amount: 3,
        },
        {
          date: "28/1/1",
          amount: 10,
        },
        {
          date: "30/1/1",
          amount: 18,
        },
        {
          date: "32/6/1",
          amount: 28,
        },
        {
          date: "33/12/4",
          amount: 31.184,
        },
      ],
      unitsSold: 31.184,
      licencePrize: 1250000,
      published: "25/3/1",
      platformRetireDate: "34/1/1",
      developmentCosts: 80000,
      genreWeightings: [
        0.9, 0.8, 1, 0.8, 0.7, 0.9, 1, 0.9, 0.9, 1, 0.9, 0.9, 0.9, 0.9, 0.9, 1, 0.8, 0.9, 0.9, 0.8,
      ],
      audienceWeightings: [0.9, 1, 0.8],
      techLevel: 6,
    },
    {
      id: "XboxSeriesX",
      name: "Xbox Series X",
      company: "Microsoft",
      startAmount: 0.7,
      marketKeyPoints: [
        {
          date: "28/9/1",
          amount: 2.4,
        },
        {
          date: "29/12/4",
          amount: 4,
        },
        {
          date: "33/12/4",
          amount: 6.934,
        },
      ],
      unitsSold: 6.934,
      licencePrize: 1500000,
      published: "27/8/4",
      platformRetireDate: "260/12/4",
      developmentCosts: 200000,
      genreWeightings: [
        0.9, 0.9, 0.9, 0.8, 0.7, 1, 1, 1, 0.9, 1, 0.9, 0.9, 0.9, 0.9, 1, 1, 0.8, 0.9, 0.8, 1,
      ],
      audienceWeightings: [0.9, 1, 0.8],
      techLevel: 7,
    },
    {
      id: "PS5",
      name: "PlayStation 5",
      company: "Sony",
      startAmount: 0.9,
      marketKeyPoints: [
        {
          date: "28/9/1",
          amount: 4,
        },
        {
          date: "29/12/4",
          amount: 10,
        },
        {
          date: "31/12/4",
          amount: 16.8,
        },
        {
          date: "33/12/4",
          amount: 18.6,
        },
      ],
      unitsSold: 18.6,
      licencePrize: 1500000,
      published: "27/10/4",
      platformRetireDate: "260/12/4",
      developmentCosts: 200000,
      genreWeightings: [
        1, 0.7, 0.9, 1, 0.7, 1, 1, 1, 1, 0.8, 1, 0.9, 0.9, 1, 0.8, 0.9, 0.9, 1, 0.9, 0.9,
      ],
      audienceWeightings: [0.8, 1, 0.9],
      techLevel: 7,
    },
    {
      id: "SteamDeck",
      name: "Steam Deck",
      company: "Valve",
      iconUri: "",
      startAmount: 0.1,
      marketKeyPoints: [
        {
          date: "30/1/1",
          amount: 0.32,
        },
        {
          date: "31/1/1",
          amount: 0.6,
        },
        {
          date: "33/12/4",
          amount: 0.8,
        },
      ],
      unitsSold: 0.8,
      licencePrize: 650000,
      published: "29/2/4",
      platformRetireDate: "260/12/4",
      developmentCosts: 120000,
      genreWeightings: [1, 0.9, 1, 0.9, 0.9, 1, 0.9, 0.9, 0.9, 0.9, 1, 1, 1, 0.9, 0.9, 0.8, 1, 1, 1, 1],
      audienceWeightings: [0.7, 0.9, 1],
      techLevel: 7,
    },
    {
      id: "Switch2",
      name: "Nintendo Switch 2",
      company: "Nintendo",
      iconUri: "",
      startAmount: 0.8,
      marketKeyPoints: [
        {
          date: "32/12/4",
          amount: 2.8,
        },
        {
          date: "33/12/4",
          amount: 3.972,
        },
      ],
      unitsSold: 3.972,
      licencePrize: 1800000,
      published: "32/6/1",
      platformRetireDate: "260/12/4",
      developmentCosts: 200000,
      genreWeightings: [
        0.9, 0.8, 1, 0.9, 0.7, 0.9, 1, 1, 0.9, 1, 0.9, 0.9, 0.9, 1, 0.9, 1, 0.9, 0.9, 0.9, 0.9,
      ],
      audienceWeightings: [0.9, 1, 0.8],
      techLevel: 8,
    },
  ]);
  Platforms.resolvePlatformId = function (id) {
    return PLATFORM_ID_ALIASES[id] || id;
  };
  Platforms.getPlatformById = function (id) {
    id = Platforms.resolvePlatformId(id);
    return (
      Platforms.allPlatforms.first(function (platform) {
        return platform.id === id;
      }) || null
    );
  };
  // Ảnh platform theo tuần hiện tại (imageDates = các mốc đổi ảnh, vd PC qua các thời kỳ)
  Platforms.getPlatformImage = function (platform, week) {
    if (platform && platform.hasOwnProperty("iconUri")) return platform.iconUri;
    let basePath =
        -1 != initialPlatforms.indexOf(platform) ? "./images/platforms" : "./images/platforms/superb",
      imagePath = null;
    if (week && platform.imageDates)
      for (let i = 0; i < platform.imageDates.length; i++)
        General.getWeekFromDateString(platform.imageDates[i]) <= week &&
          (0 === i
            ? (imagePath = "{0}/{1}.png".format(basePath, platform.id))
            : ("PC" === platform.id && (basePath = "./images/platforms/superb"),
              (imagePath = "{0}/{1}{2}.png".format(basePath, platform.id, "-" + (i + 1)))));
    return null === imagePath ? "{0}/{1}.png".format(basePath, platform.id) : imagePath;
  };
  // Tiện ích dev (quirk gốc: dựng chuỗi CSV xong vứt, không return/log)
  Platforms._getMarketShareDataForExelGraph = function () {
    let csv, i, platform, week;

    for (csv = "", i = 0; i < Platforms.allPlatforms.length; i++) {
      for (
        platform = Platforms.allPlatforms[i], csv = csv + (platform.id + ","), week = 0;
        2e3 > week;
        week += 4
      )
        Platforms.getRetireDate(platform) > week &&
          (csv =
            Platforms.getPublishDate(platform) <= week
              ? csv + (Math.floor(Platforms.getMarketSizeForWeek(platform, week) / 5) + ",")
              : csv + ",");
      csv += "\n";
    }
  };
  // Tiện ích dev: mô phỏng doanh số mọi điểm (điểm 1-10 x 144 tuần) — kết quả chỉ nằm trong sales log
  Platforms._getSalesGraph = function () {
    for (let score = 1; 11 > score; score++)
      for (let week = 0; 144 > week; week += 1) {
        let testCompany = new Company("SalesLogCompany");
        testCompany.currentWeek = week;
        let testGame = new Game(testCompany);
        testGame.topic = runtimeGlobals.Topics.topics[0];
        testGame.genre = GameGenre.Action;
        for (let i = 0; i < Platforms.allPlatforms.length; i++)
          Platforms.getRetireDate(Platforms.allPlatforms[i]) > week &&
            Platforms.getPublishDate(Platforms.allPlatforms[i]) <= week &&
            0 < Platforms.getMarketSizeForWeek(Platforms.allPlatforms[i], week, testCompany) &&
            (testGame.platform = Platforms.allPlatforms[i]);
        testGame.score = score;
        runtimeGlobals.Sales.calculateSales(testCompany, testGame);
      }
  };
  // Tuần khai tử: console tự làm bán đúng CONSOLE_SALES_LENGTH tuần; "260/12/4" = vĩnh viễn (+1000 tuần)
  Platforms.getRetireDate = function (platform) {
    return platform.isCustom
      ? GameManager.company.currentWeek + GameFlags.CONSOLE_SALES_LENGTH
      : "260/12/4" === platform.platformRetireDate
        ? GameManager.company.currentWeek + 1e3
        : General.getWeekFromDateString(platform.platformRetireDate);
  };
  Platforms.getPublishDate = function (platform) {
    return General.getWeekFromDateString(platform.published);
  };
  Platforms.getMarketSize = function (platform, company) {
    return Platforms.getMarketSizeForWeek(platform, company.currentWeek, company);
  };
  // Platform mạnh nhất = market size lớn nhất trong {PC, các console tự làm} (phục vụ bonus Grid)
  Platforms.isStrongestPlatform = function (platform, week, company) {
    let candidates, strongestSize, i;
    for (
      candidates = Platforms.getPlatformsOnMarket(company),
        strongestSize = Platforms.getMarketSizeForWeek(
          candidates.first(function (candidate) {
            return "PC" === candidate.id;
          }),
          week,
          company,
          true
        ),
        candidates = candidates.filter((candidate) => {
          return candidate.isCustom;
        }),
        i = 0;
      i < candidates.length;
      i++
    )
      strongestSize = Math.max(
        strongestSize,
        Platforms.getMarketSizeForWeek(candidates[i], week, company, true)
      );
    return Platforms.getMarketSizeForWeek(platform, week, company, true) === strongestSize
      ? true
      : false;
  };
  // Thị trường (số máy) của platform tại 1 tuần: nội suy tuyến tính giữa các marketKeyPoints;
  // console tự làm tính theo doanh thu bán console; Grid + mạnh nhất => x1.05.
  Platforms.getMarketSizeForWeek = function (platform, week, company, skipGridBonus) {
    let gridBonus, startUnits, endUnits, segmentLength, segmentStartWeek, i, keyPointWeek;

    if (platform.isCustom) {
      if (platform.currentSalesCash) {
        gridBonus = 1;
        company.flags.grid &&
          !skipGridBonus &&
          Platforms.isStrongestPlatform(platform, week, company) &&
          (gridBonus = 1.05);
        return Math.max(
          5 *
            Math.floor((platform.currentSalesCash / runtimeGlobals.Sales.consoleUnitPrice) * gridBonus),
          5e6 * platform.startAmount
        );
      }
      return 5e6 * platform.startAmount;
    }
    let weeksIntoSegment = week - Platforms.getPublishDate(platform);
    if (0 > weeksIntoSegment) return 0;
    ((startUnits = platform.startAmount),
      (endUnits = platform.unitsSold),
      (segmentLength = Platforms.getRetireDate(platform) - Platforms.getPublishDate(platform)));
    if (platform.marketKeyPoints) {
      // Tìm đoạn [keypoint trước, keypoint sau] chứa tuần hiện tại rồi nội suy trong đoạn đó
      for (
        segmentStartWeek = Platforms.getPublishDate(platform),
          segmentLength = Platforms.getRetireDate(platform),
          i = 0;
        i < platform.marketKeyPoints.length;
        i++
      ) {
        keyPointWeek = General.getWeekFromDateString(platform.marketKeyPoints[i].date);
        week >= keyPointWeek &&
          ((weeksIntoSegment = week - keyPointWeek),
          (startUnits = platform.marketKeyPoints[i].amount),
          (segmentStartWeek = keyPointWeek));
      }
      for (i = platform.marketKeyPoints.length - 1; 0 <= i; i--)
        ((keyPointWeek = General.getWeekFromDateString(platform.marketKeyPoints[i].date)),
          week <= keyPointWeek &&
            ((segmentLength = keyPointWeek), (endUnits = platform.marketKeyPoints[i].amount)));
      segmentLength -= segmentStartWeek;
    }
    gridBonus = 1;
    company.flags.grid &&
      !skipGridBonus &&
      "PC" === platform.id &&
      Platforms.isStrongestPlatform(platform, week, company) &&
      (gridBonus = 1.05);
    if (0 === segmentLength) return 5e6 * startUnits;
    weeksIntoSegment > segmentLength && (weeksIntoSegment = segmentLength);
    return (
      5e6 * ((weeksIntoSegment / segmentLength) * (endUnits - startUnits) + startUnits) * gridBonus
    );
  };
  // % thị phần của platform so với tổng các platform đang bán
  Platforms.getTotalMarketSizePercent = function (platform, company) {
    let totalSize, platformsOnMarket, i;

    for (
      totalSize = 0, platformsOnMarket = Platforms.getPlatformsOnMarket(GameManager.company), i = 0;
      i < platformsOnMarket.length;
      i++
    )
      totalSize += Platforms.getMarketSize(platformsOnMarket[i], company);
    return (100 / totalSize) * Platforms.getMarketSize(platform, company);
  };
  // Trọng số genre khi phát hành đa nền tảng: platform sau cùng "gánh" phần còn lại,
  // các platform trước đóng góp theo luỹ thừa MULTIPLATFORM_WEIGHTING
  Platforms.getGenreWeighting = function (platforms, genre, secondGenre) {
    let tierFactor, remaining, total, i;
    for (tierFactor = 1, remaining = 1, total = 0, i = 0; i < platforms.length; i++) {
      let weighting = Platforms.getNormGenreWeighting(platforms[i].genreWeightings, genre, secondGenre);
      i < platforms.length - 1
        ? ((tierFactor *= GameFlags.MULTIPLATFORM_WEIGHTING),
          (total += weighting * tierFactor),
          (remaining -= tierFactor))
        : (total += weighting * remaining);
    }
    return total;
  };
  // Trọng số audience khi phát hành đa nền tảng (cùng công thức trên)
  Platforms.getAudienceWeighting = function (platforms, audience, useRawWeighting) {
    let tierFactor, remaining, total, i;
    if (undefined === audience) return 1;
    for (tierFactor = 1, remaining = 1, total = 0, i = 0; i < platforms.length; i++) {
      let weighting = Platforms.getPlatformsAudienceWeighting(
        platforms[i].audienceWeightings,
        audience,
        useRawWeighting
      );
      i < platforms.length - 1
        ? ((tierFactor *= GameFlags.MULTIPLATFORM_WEIGHTING),
          (total += weighting * tierFactor),
          (remaining -= tierFactor))
        : (total += weighting * remaining);
    }
    return total;
  };
  Platforms.getPlatformsAudienceWeighting =
    // Quirk gốc ở throw: nối biến `genre` không tồn tại trong scope (sẽ ReferenceError nếu audience lạ) — giữ
    function (audienceWeightings, audience, useRawWeighting) {
      if (undefined === audience || undefined === audienceWeightings) return useRawWeighting ? 0.8 : 1;
      if ("young" === audience)
        return useRawWeighting
          ? audienceWeightings[0]
          : Platforms.getNormalizedAudienceWeighting(audienceWeightings[0]);
      if ("everyone" === audience)
        return useRawWeighting
          ? audienceWeightings[1]
          : Platforms.getNormalizedAudienceWeighting(audienceWeightings[1]);
      if ("mature" === audience)
        return useRawWeighting
          ? audienceWeightings[2]
          : Platforms.getNormalizedAudienceWeighting(audienceWeightings[2]);
      throw "unknown audience: " + genre;
    };
  // Máy cầm tay/di động không chạy được game large/AAA.
  Platforms.doesPlatformSupportGameSize = function (platform, gameSize) {
    return "small" != gameSize && "medium" != gameSize
      ? "GameBoy" != platform.id &&
          "GameGear" != platform.id &&
          "iOS" != platform.id &&
          "Android" != platform.id &&
          "PSP" != platform.id &&
          "NDS" != platform.id &&
          "SteamDeck" != platform.id
      : true;
  };
  // Platform đang bán: chưa khai tử (thường) hoặc đã phát hành & chưa ngừng bán (console tự làm)
  Platforms.getPlatformsOnMarket = function (company) {
    return Platforms.getPlatforms(company).filter((platform) => {
      return (
        (Platforms.getRetireDate(platform) > Math.floor(GameManager.company.currentWeek) &&
          !platform.isCustom) ||
        (true === platform.isCustom &&
          GameManager.company.currentWeek > General.getWeekFromDateString(platform.published) &&
          !platform.soldOut)
      );
    });
  };
  // includeAll: lấy mọi platform của game thay vì chỉ các platform công ty đã mở khoá
  Platforms.getPlatforms = function (company, includeAll) {
    return includeAll
      ? Platforms.allPlatforms.concat(company.licencedPlatforms)
      : company.availablePlatforms.concat(company.licencedPlatforms);
  };
})();
("use strict"); // quirk gốc: directive lạc giữa bundle (vô tác dụng) — giữ nguyên

publishRuntime({
  get Platforms() {
    return Platforms;
  },
  set Platforms(value) {
    Platforms = value;
  },
});

export { Platforms };
