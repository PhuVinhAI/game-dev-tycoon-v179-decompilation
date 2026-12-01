/**
 * domain/simulation/knowledge.js — Hệ thống "tri thức" người chơi tích luỹ được.
 * Định nghĩa global: Knowledge.
 *
 * Theo dõi những gì người chơi đã khám phá: combo topic+genre hay/dở,
 * trọng số feature theo genre (mission weighting), độ hợp genre/audience
 * của từng platform, audience của topic, và stats của các khoá training.
 * Tri thức được lưu ở 2 nơi song song:
 *   1. company.knowledge — nằm trong save game (format save, không đổi key).
 *   2. playerKnowledge (biến module, gốc là `k`) — lưu xuyên-save qua
 *      DataStore slot "knowledge" (load/save/merge ở cuối file).
 * UI dùng các hàm get...Html/Hint để hiện gợi ý (+++/--, great/terrible...).
 */

import { GameGenre } from "../models/game-genre.js";
import { General } from "./general.js";
import { GameManager } from "../../core/game-manager.js";
import { Missions } from "./missions.js";
import { Platforms } from "../content/platforms.js";
import { DataStore } from "../../persistence/data-store.js";
import { Logger } from "../../core/logger.js";
import { publishRuntime } from "../../runtime/compatibility.js";

let Knowledge = {};
(function () {
  let addComboKnowledge,
    addMissionWeightingKnowledge,
    addPlatformGenreKnowledge,
    addPlatformAudienceKnowledge,
    addTopicAudienceKnowledge,
    playerKnowledge;

  // Đã biết combo topic+genre(+secondGenre) của game này chưa?
  // Trả về entry combo (truthy) hoặc !1. store mặc định = company.knowledge.
  Knowledge.hasComboKnowledge = function (company, game, store) {
    store || (store = company.knowledge);
    return store.combos
      ? store.combos.first(function (combo) {
          return (
            combo.topicId == game.topic.id &&
            combo.genreId == game.genre.id &&
            (!game.secondGenre || game.secondGenre.id == combo.secondGenreId)
          );
        })
      : false;
  };
  // Ghi nhận combo vào cả tri thức của company lẫn tri thức xuyên-save.
  Knowledge.setComboKnowledge = function (company, game) {
    addComboKnowledge(company, game, company.knowledge);
    addComboKnowledge(company, game, playerKnowledge);
  };
  // (gốc: var a) Thêm 1 entry combo vào store nếu chưa có.
  // QUIRK gốc: tham số company bị tái sử dụng làm entry object mới.
  addComboKnowledge = function (company, game, store) {
    store.combos || (store.combos = []);
    Knowledge.hasComboKnowledge(company, game, store) ||
      ((company = { topicId: game.topic.id, genreId: game.genre.id }),
      game.secondGenre && (company.secondGenreId = game.secondGenre.id),
      store.combos.push(company));
  };
  // Chuỗi gợi ý combo của game ("great"/"good"/...).
  // QUIRK gốc: tham số game bị tái sử dụng làm trọng số (number).
  Knowledge.getComboHintText = function (game) {
    game = GameGenre.getGenreWeighting(game.topic.genreWeightings, game.genre, game.secondGenre);
    return Knowledge.getFactorAdj(game, true);
  };
  // Đổi trọng số (0.6..1+) thành chữ (useWords=true: great/good/okay/bad/terrible)
  // hoặc ký hiệu (+++/++/+/--/---). QUIRK: tham số factor bị ghi đè sau khi làm tròn.
  Knowledge.getFactorAdj = function (factor, useWords) {
    factor = Math.round(10 * factor) / 10;
    return 1 <= factor
      ? useWords
        ? "great".localize()
        : "+++"
      : 0.9 <= factor
        ? useWords
          ? "good".localize()
          : "++"
        : 0.8 <= factor
          ? useWords
            ? "okay".localize()
            : "+"
          : 0.7 <= factor
            ? useWords
              ? "bad".localize()
              : "--"
            : useWords
              ? "terrible".localize()
              : "---";
  };
  // HTML gợi ý audience của 1 platform (chỉ khi đã nghiên cứu Target Audience).
  Knowledge.getPlatformAudienceHintHtml = function (company, platform) {
    if (!company.canSetTargetAudience()) return "";
    const weightings = Knowledge.getPlatformAudienceWeightingKnowledge(company, platform);
    return Knowledge.getAudienceHintHtml(weightings, true);
  };
  // Dựng HTML gợi ý audience từ mảng trọng số [young, everyone, mature].
  // showLabel=true thì kèm tiêu đề "Audience match:".
  Knowledge.getAudienceHintHtml = function (weightings, showLabel) {
    let html, renderSegment;

    html = "";
    showLabel &&
      (html = '<span style="font-weight:bold">{0}</span>'.format("Audience match:".localize()));
    if (!weightings || 0 === weightings.sum())
      return html + ' <span style="font-style:italic">{0}</span>'.format("unknown".localize());
    // (gốc: var d) Render 1 phân khúc audience; chưa biết thì hiện "Y?/E?/M?".
    // QUIRK gốc giữ nguyên: style "opacity=0.5" sai cú pháp CSS (đúng phải là
    // "opacity:0.5") nên trình duyệt bỏ qua; chuỗi "{0}?" được format lồng 2 lần.
    ((renderSegment = function (audience, weighting) {
      if (!weighting || 0 == weighting)
        return '<span style="opacity=0.5;font-style:italic">{0}</span>'
          .format("{0}?")
          .format(General.getShortAudienceLabel(audience));
      const adj = Knowledge.getFactorAdj(weighting),
        color = adj.startsWith("+") ? "green" : "red";
      return '<span class="{0}" style="font-weight:bold">{1}</span>'.format(
        color,
        "{0}".format(General.getShortAudienceLabel(audience) + adj)
      );
    }),
      (html = html + (" " + renderSegment("young", weightings[0]))),
      (html = html + (" " + renderSegment("everyone", weightings[1]))));
    return (html += " " + renderSegment("mature", weightings[2]));
  };
  // HTML gợi ý độ hợp genre của 1 platform (xuống dòng sau genre thứ 2).
  Knowledge.getPlatformGenreHintHtml = function (company, platform) {
    let weighting, color;

    let html = '<span style="font-weight:bold">{0}</span>'.format("Genre match:".localize()),
      genres = General.getAvailableGenres(company),
      weightings = Knowledge.getPlatformGenreWeightingKnowledge(company, platform);
    if (!weightings || 0 === weightings.sum())
      return html + ' <span style="font-style:italic">{0}</span>'.format("unknown".localize());
    for (let count = 0, i = 0; i < genres.length; i++) {
      count++;
      html += " ";
      2 == count && (html += "<br/>");
      // QUIRK gốc: segment (gốc: u) ban đầu là genre object, sau bị ghi đè thành chuỗi HTML;
      // weighting (gốc: t) là số, sau bị khai báo lại thành chuỗi +++/--.
      let segment;
      segment = genres[i];
      weighting = weightings[i];
      if (weighting && 0 != weighting) {
        ((weighting = Knowledge.getFactorAdj(weighting)),
          (color = weighting.startsWith("+") ? "green" : "red"));
        segment = '<span class="{0}" style="font-weight:bold">{1}</span>'.format(
          color,
          "{0}".format(segment.name + weighting)
        );
      } else
        segment = '<span style="opacity=0.5;font-style:italic">{0}</span>'
          .format("{0}?")
          .format(segment.name);
      html += segment;
    }
    return html;
  };
  // Đã biết trọng số của mission (feature) với combo của game này chưa?
  // ignoreTopic=true: chấp nhận entry khác topic (chỉ cần đúng genre).
  // QUIRK gốc: nếu store chưa có missionWeightings thì trả về undefined (falsy).
  Knowledge.hasMissionWeightingKnowledge = function (company, mission, game, ignoreTopic, store) {
    store || (store = company.knowledge);
    if (store.missionWeightings)
      return (
        undefined !=
        store.missionWeightings.first(function (entry) {
          return (
            entry.missionId == mission.id &&
            (ignoreTopic || entry.topicId == game.topic.id) &&
            entry.genreId == game.genre.id &&
            (!game.secondGenre || game.secondGenre.id == entry.secondGenreId)
          );
        })
      );
  };
  // Ghi nhận trọng số mission vào cả company lẫn tri thức xuyên-save.
  Knowledge.setMissionWeightingKnowledge = function (company, mission, game) {
    addMissionWeightingKnowledge(company, mission, game, company.knowledge);
    addMissionWeightingKnowledge(company, mission, game, playerKnowledge);
  };
  // (gốc: var b) Thêm entry trọng số mission nếu chưa có.
  // QUIRK gốc: tham số company bị tái sử dụng làm entry object mới.
  addMissionWeightingKnowledge = function (company, mission, game, store) {
    store.missionWeightings || (store.missionWeightings = []);
    Knowledge.hasMissionWeightingKnowledge(company, mission, game, false, store) ||
      ((company = { missionId: mission.id, genreId: game.genre.id, topicId: game.topic.id }),
      game.secondGenre && (company.secondGenreId = game.secondGenre.id),
      store.missionWeightings.push(company));
  };
  // Đổi trọng số mission thành chữ/ký hiệu. QUIRK gốc: không có mức "+"
  // (nhảy từ "-" lên "++"), và giá trị lạ sẽ trả về undefined.
  Knowledge.getMissionWeightingDisplayText = function (weighting, useWords) {
    weighting = Math.round(10 * weighting) / 10;
    let text;
    if (useWords)
      switch (weighting) {
        case 0.6:
          text = "not at all important".localize();
          break;
        case 0.7:
          text = "not important".localize();
          break;
        case 0.8:
          text = "not very important".localize();
          break;
        case 0.9:
          text = "quite important".localize();
          break;
        case 1:
          text = "very important".localize();
      }
    else
      switch (weighting) {
        case 0.6:
          text = "---";
          break;
        case 0.7:
          text = "--";
          break;
        case 0.8:
          text = "-";
          break;
        case 0.9:
          text = "++";
          break;
        case 1:
          text = "+++";
      }
    return text;
  };
  // Gợi ý trọng số mission cho UI develop: ưu tiên tri thức đúng topic
  // (exactMatch), nếu không có thì dùng tri thức cùng genre (ước lượng).
  Knowledge.getMissionWeightingHint = function (mission, game) {
    let weighting,
      exactMatch = false;
    Knowledge.hasMissionWeightingKnowledge(GameManager.company, mission, game, false)
      ? ((exactMatch = true), (weighting = Missions.getGenreWeighting(mission, game)))
      : Knowledge.hasMissionWeightingKnowledge(GameManager.company, mission, game, true) &&
        (weighting = GameGenre.getGenreWeighting(
          mission.genreWeightings,
          game.genre,
          game.secondGenre
        ));
    if (weighting)
      return { hint: Knowledge.getMissionWeightingDisplayText(weighting), exactMatch: exactMatch };
  };
  // Đã biết độ hợp genre của platform chưa? QUIRK gốc: tham số company
  // bị tái sử dụng làm mảng trọng số.
  Knowledge.hasPlatformGenreWeightingKnowledge = function (company, platform, genre) {
    return (company = Knowledge.getPlatformGenreWeightingKnowledge(company, platform))
      ? 0 != company[GameGenre.getIndexOf(genre)]
      : false;
  };
  // Lấy mảng genreWeightings đã biết của platform (undefined nếu chưa có entry).
  // QUIRK gốc: biến entries bị tái sử dụng làm entry tìm được.
  Knowledge.getPlatformGenreWeightingKnowledge = function (company, platform) {
    let entries = company.knowledge.platformKnowledge;
    entries || (entries = company.knowledge.platformKnowledge = []);
    if (
      (entries = entries.first(function (entry) {
        return entry.id == platform.id;
      }))
    )
      return entries.genreWeightings;
  };
  // Ghi nhận độ hợp genre của platform vào cả 2 store.
  Knowledge.setPlatformGenreWeightingKnowledge = function (company, platform, genre) {
    addPlatformGenreKnowledge(company, platform, genre, company.knowledge);
    addPlatformGenreKnowledge(company, platform, genre, playerKnowledge);
  };
  // (gốc: var c) Ghi trọng số genre thật của platform vào đúng ô index.
  // QUIRK gốc: company bị tái sử dụng làm mảng platformKnowledge rồi làm index;
  // store bị tái sử dụng làm entry; kết quả GameGenre.getGenreWeighting bị bỏ.
  addPlatformGenreKnowledge = function (company, platform, genre, store) {
    company = store.platformKnowledge;
    company || (company = store.platformKnowledge = []);
    store = company.first(function (entry) {
      return entry.id == platform.id;
    });
    store || ((store = { id: platform.id }), company.push(store));
    store.genreWeightings ||
      (store.genreWeightings = GameGenre.getAll().map(() => {
        return 0;
      }));
    company = GameGenre.getIndexOf(genre);
    GameGenre.getGenreWeighting(platform.genreWeightings, genre);
    store.genreWeightings[company] = platform.genreWeightings[company];
  };
  // Đã biết độ hợp audience của platform chưa? (company tái sử dụng làm mảng)
  Knowledge.hasPlatformAudienceWeightingKnowledge = function (company, platform, audience) {
    return (company = Knowledge.getPlatformAudienceWeightingKnowledge(company, platform))
      ? 0 != company[General.getAudienceWeightinIndex(audience)]
      : false;
  };
  // Lấy mảng audienceWeightings đã biết của platform (undefined nếu chưa có entry).
  Knowledge.getPlatformAudienceWeightingKnowledge = function (company, platform) {
    let entries = company.knowledge.platformKnowledge;
    entries || (entries = company.knowledge.platformKnowledge = []);
    if (
      (entries = entries.first(function (entry) {
        return entry.id == platform.id;
      }))
    )
      return entries.audienceWeightings;
  };
  // Ghi nhận độ hợp audience của platform vào cả 2 store.
  Knowledge.setPlatformAudienceWeightingKnowledge = function (company, platform, audience) {
    addPlatformAudienceKnowledge(company, platform, audience, company.knowledge);
    addPlatformAudienceKnowledge(company, platform, audience, playerKnowledge);
  };
  // (gốc: var f) Ghi trọng số audience thật (tính qua Platforms.getAudienceWeighting)
  // vào entry platform. QUIRK gốc: company/store bị tái sử dụng như hàm genre ở trên.
  addPlatformAudienceKnowledge = function (company, platform, audience, store) {
    company = store.platformKnowledge;
    company || (company = store.platformKnowledge = []);
    store = company.first(function (entry) {
      return entry.id == platform.id;
    });
    store || ((store = { id: platform.id }), company.push(store));
    store.audienceWeightings || (store.audienceWeightings = [0, 0, 0]);
    company = Platforms.getAudienceWeighting([platform], audience, true);
    store.audienceWeightings[General.getAudienceWeightinIndex(audience)] = company;
  };
  // Đã biết audience của topic chưa? Không truyền audience thì kiểm tra "biết bất kỳ ô nào".
  Knowledge.hasTopicAudienceWeightingKnowledge = function (company, topic, audience) {
    return (company = Knowledge.getTopicAudienceWeightingKnowledge(company, topic))
      ? audience
        ? 0 != company[General.getAudienceWeightinIndex(audience)]
        : 0 != company.sum()
      : false;
  };
  // HTML gợi ý audience của topic (không kèm tiêu đề).
  Knowledge.getTopicAudienceHtml = function (company, topic) {
    return Knowledge.getAudienceHintHtml(
      Knowledge.getTopicAudienceWeightingKnowledge(company, topic),
      false
    );
  };
  // Lấy mảng audienceWeightings đã biết của topic (undefined nếu chưa có entry).
  Knowledge.getTopicAudienceWeightingKnowledge = function (company, topic) {
    let entries = company.knowledge.topicKnowledge;
    entries || (entries = company.knowledge.topicKnowledge = []);
    if (
      (entries = entries.first(function (entry) {
        return entry.id == topic.id;
      }))
    )
      return entries.audienceWeightings;
  };
  // Ghi nhận audience của topic vào cả 2 store.
  Knowledge.setTopicAudienceWeightingKnowledge = function (company, topic, audience) {
    addTopicAudienceKnowledge(company, topic, audience, company.knowledge);
    addTopicAudienceKnowledge(company, topic, audience, playerKnowledge);
  };
  // (gốc: var d) Ghi trọng số audience thật của topic vào entry.
  // QUIRK gốc: company/store bị tái sử dụng (mảng -> giá trị, store -> entry).
  addTopicAudienceKnowledge = function (company, topic, audience, store) {
    company = store.topicKnowledge;
    company || (company = store.topicKnowledge = []);
    store = company.first(function (entry) {
      return entry.id == topic.id;
    });
    store || ((store = { id: topic.id }), company.push(store));
    store.audienceWeightings || (store.audienceWeightings = [0, 0, 0]);
    company = General.getAudienceWeighting(topic.audienceWeightings, audience);
    store.audienceWeightings[General.getAudienceWeightinIndex(audience)] = company;
  };
  // Ghi nhận đã biết stats của 1 khoá training. LƯU Ý: chỉ ghi vào
  // company.knowledge (không ghi trực tiếp playerKnowledge như các setter khác);
  // nhưng nếu company đang dùng usePlayerKnowledge thì 2 store là một (alias).
  // QUIRK gốc: biến company bị tái sử dụng làm entry tìm được/entry mới.
  Knowledge.setTrainingKnowledge = function (training) {
    let company = GameManager.company,
      entries = company.knowledge.trainingKnowledge;
    entries || (entries = company.knowledge.trainingKnowledge = []);
    company = entries.first(function (entry) {
      return entry.id == training.id;
    });
    company || ((company = { id: training.id }), entries.push(company));
  };
  // Đã biết stats của khoá training này chưa? (trả về entry hoặc undefined)
  Knowledge.hasTrainingKnowledge = function (training) {
    let company = GameManager.company,
      entries = company.knowledge.trainingKnowledge;
    entries || (entries = company.knowledge.trainingKnowledge = []);
    return entries.first(function (entry) {
      return entry.id == training.id;
    });
  };
  // HTML mô tả stats của khoá training (Technology++/Design+...), sắp xếp
  // theo độ mạnh giảm dần, bỏ qua stat = 0. Chưa biết thì hiện "unknown".
  Knowledge.getTrainingKnowledgeHtml = function (training) {
    if (!Knowledge.hasTrainingKnowledge(training))
      return '<span style="font-style:italic;opacity:0.5">{0}</span>'.format("unknown".localize());
    let stats = [
        { key: "tF", name: "Technology".localize() },
        { key: "dF", name: "Design".localize() },
        { key: "rF", name: "Research".localize() },
        { key: "sF", name: "Speed".localize() },
      ],
      html = "";
    stats.sort((statA, statB) => {
      return training[statB.key] - training[statA.key];
    });
    for (let i = 0; i < stats.length; i++) {
      let stat = stats[i];
      0 != training[stat.key] &&
        (html += ' <span class="green">{0}{1}</span>'.format(
          stat.name,
          1 <= training[stat.key] ? "+++" : 0.5 <= training[stat.key] ? "++" : "+"
        ));
    }
    return html;
  };
  // (gốc: var k) Tri thức xuyên-save của người chơi, lưu trong DataStore slot
  // "knowledge". Mọi setter ở trên ghi song song vào đây.
  playerKnowledge = {};
  // Nạp tri thức xuyên-save từ DataStore (lỗi parse thì chỉ log, giữ object rỗng).
  Knowledge.loadPlayerKnowledge = function () {
    DataStore.loadSlotAsync(
      "knowledge",
      function (data) {
        if (data)
          try {
            playerKnowledge = JSON.parse(data);
          } catch (error) {
            Logger.LogInfo("Could not load already gained knowledge", error);
          }
      },
      function (error) {}
    );
  };
  // Lưu tri thức xuyên-save xuống DataStore (commit ngay nếu backend hỗ trợ).
  Knowledge.savePlayerKnowledge = function () {
    const json = JSON.stringify(playerKnowledge);
    DataStore.saveToSlotAsync(
      "knowledge",
      json,
      function () {
        DataStore.commit && DataStore.commit();
      },
      function (error) {}
    );
  };
  // Cho company mới dùng lại tri thức cũ (gán THAM CHIẾU trực tiếp —
  // từ đó company.knowledge và playerKnowledge là cùng một object).
  Knowledge.usePlayerKnowledge = function (company) {
    company.knowledge = playerKnowledge;
  };
  // Có tri thức xuyên-save nào không? (để hỏi "dùng lại tri thức?" khi tạo game mới)
  // QUIRK gốc: không kiểm tra trainingKnowledge.
  Knowledge.isPlayerKnowledgeAvailable = function () {
    return [
      playerKnowledge.combos,
      playerKnowledge.missionWeightings,
      playerKnowledge.platformKnowledge,
      playerKnowledge.topicKnowledge,
    ].some((list) => {
      return list && 0 < list.length;
    });
  };
  // Gộp 2 chuỗi JSON tri thức local: lấy hợp của
  // combos/missionWeightings/trainingKnowledge, còn platform/topicKnowledge
  // thì điền các ô trọng số còn 0 bằng giá trị từ bản kia. Trả về chuỗi JSON.
  Knowledge.merge = function (jsonA, jsonB) {
    if (jsonA == jsonB) return jsonA;
    const merged = JSON.parse(jsonA);
    if (null == merged) return jsonB;
    const other = JSON.parse(jsonB);
    if (null == other) return jsonA;
    merged.combos
      ? other.combos &&
        other.combos.forEach((combo) => {
          undefined ==
            merged.combos.first(function (existing) {
              return (
                existing.topicId == combo.topicId &&
                existing.genreId == combo.genreId &&
                ((!existing.secondGenreId && !combo.secondGenreId) ||
                  existing.secondGenreId == combo.secondGenreId)
              );
            }) && merged.combos.push(combo);
        })
      : (merged.combos = other.combos);
    merged.missionWeightings
      ? other.missionWeightings &&
        other.missionWeightings.forEach((entry) => {
          undefined ==
            merged.missionWeightings.first(function (existing) {
              return (
                existing.missionId == entry.missionId &&
                ((!existing.topicId && !entry.topicId) || existing.topicId == entry.topicId) &&
                existing.genreId == entry.genreId &&
                ((!existing.secondGenreId && !entry.secondGenreId) ||
                  existing.secondGenreId == entry.secondGenreId)
              );
            }) && merged.missionWeightings.push(entry);
        })
      : (merged.missionWeightings = other.missionWeightings);
    merged.platformKnowledge
      ? other.platformKnowledge &&
        other.platformKnowledge.forEach((entry) => {
          let i;

          const existing = merged.platformKnowledge.first(function (item) {
            return entry.id == item.id;
          });
          if (undefined == existing) merged.platformKnowledge.push(entry);
          else {
            if (undefined == existing.genreWeightings) existing.genreWeightings = entry.genreWeightings;
            else if (undefined != entry.genreWeightings)
              for (i = 0; i < GameGenre.getAll().length; i++)
                0 == existing.genreWeightings[i] &&
                  (existing.genreWeightings[i] = entry.genreWeightings[i]);
            if (undefined == existing.audienceWeightings)
              existing.audienceWeightings = entry.audienceWeightings;
            else if (undefined != entry.audienceWeightings)
              for (i = 0; 3 > i; i++)
                0 == existing.audienceWeightings[i] &&
                  (existing.audienceWeightings[i] = entry.audienceWeightings[i]);
          }
        })
      : (merged.platformKnowledge = other.platformKnowledge);
    merged.topicKnowledge
      ? other.topicKnowledge &&
        other.topicKnowledge.forEach((entry) => {
          const existing = merged.topicKnowledge.first(function (item) {
            return item.id == entry.id;
          });
          if (undefined == existing) merged.topicKnowledge.push(entry);
          else if (undefined == existing.audienceWeightings)
            existing.audienceWeightings = entry.audienceWeightings;
          else if (undefined != entry.audienceWeightings)
            for (let i = 0; 3 > i; i++)
              0 == existing.audienceWeightings[i] &&
                (existing.audienceWeightings[i] = entry.audienceWeightings[i]);
        })
      : (merged.topicKnowledge = other.topicKnowledge);
    merged.trainingKnowledge
      ? other.trainingKnowledge &&
        other.trainingKnowledge.forEach((entry) => {
          undefined ==
            merged.trainingKnowledge.first(function (existing) {
              return existing.id == entry.id;
            }) && merged.trainingKnowledge.push(entry);
        })
      : (merged.trainingKnowledge = other.trainingKnowledge);
    return JSON.stringify(merged);
  };
})();

publishRuntime({
  get Knowledge() {
    return Knowledge;
  },
  set Knowledge(value) {
    Knowledge = value;
  },
});

export { Knowledge };
