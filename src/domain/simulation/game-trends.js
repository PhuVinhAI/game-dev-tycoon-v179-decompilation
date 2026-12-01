/**
 * GameTrends — trend thị trường xoay vòng, ảnh hưởng hệ số bán hàng:
 * - "genre": thể loại hot (+20%) · "newTopics": topic chưa từng làm (+20%)
 * - "audience": đối tượng hot (+20%) · "strangeCombos": combo lạ được thưởng,
 *   combo "chuẩn" bị phạt (0.85x với combo hoàn hảo → 1.4x với combo dị).
 * Trend sống 24-36 tuần (expireBy); updateTrends được General gọi mỗi tuần.
 * Trạng thái lưu trong company.flags.trends (format save — không đổi property).
 */

import { GameManager } from "../../core/game-manager.js";
import { GameGenre } from "../models/game-genre.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let GameTrends = {};
(function () {
  let getTrendsState, rollNewTrend, notifyTrendChange;

  const trends = GameTrends;
  // Hệ số trend áp lên doanh số của một game cụ thể (1 = không ảnh hưởng)
  trends.getCurrentTrendFactor = function (game) {
    const currentTrend = getTrendsState(GameManager.company).currentTrend;
    if (!currentTrend) return 1;
    if ("genre" === currentTrend.type) {
      if (game.genre.id == currentTrend.genre) return 1.2;
    } else if ("newTopics" === currentTrend.type) {
      const topicId = game.topic.id;
      if (
        0 ===
        GameManager.company.gameLog.count(function (pastGame) {
          return pastGame.topic.id === topicId;
        })
      )
        return 1.2;
    } else if ("audience" === currentTrend.type) {
      if (game.targetAudience === currentTrend.audience) return 1.2;
    } else if ("strangeCombos" === currentTrend.type) {
      // Trọng số combo topic+genre càng "chuẩn" thì trend này càng phạt, càng lạ càng thưởng
      const weighting = GameGenre.getGenreWeighting(game.topic.genreWeightings, game.genre);
      return 1 === weighting ? 0.85 : 0.9 === weighting ? 1.1 : 0.8 === weighting ? 1.2 : 1.4;
    }
    return 1;
  };
  // Lấy state trend trong company.flags (khởi tạo + roll trend đầu nếu chưa có)
  ((getTrendsState = function (company) {
    company.flags.trends || ((company.flags.trends = {}), rollNewTrend(company));
    return company.flags.trends;
  }),
    // Roll trend mới: đặt hạn 24-36 tuần; từ level 2 trở đi mới có trend thật.
    // Xen kẽ trend ↔ không trend: đang có trend thì xóa, đang trống thì 50% roll mới
    (rollNewTrend = function (company) {
      const state = company.flags.trends;
      state.expireBy =
        GameManager.gameTime + (24 + 12 * company.getRandom()) * GameManager.SECONDS_PER_WEEK * 1e3;
      if (1 != company.currentLevel) {
        const previousTrend = state.currentTrend;
        state.currentTrend = null;
        if (null === previousTrend && 0.5 <= company.getRandom()) {
          // pick: lần lượt giữ giá trị random → genre → audience (mirror biến tái dùng của bản gốc)
          let pick = company.getRandom();
          0.5 >= pick
            ? ((pick = runtimeGlobals.General.getAvailableGenres(company).pickRandom()),
              (state.currentTrend = {
                type: "genre",
                genre: pick.id,
                label: "Popular genre: ".localize() + pick.name,
              }))
            : 0.7 >= pick
              ? (state.currentTrend = { type: "newTopics", label: "Popular: New topics".localize() })
              : 0.95 >= pick
                ? company.canSetTargetAudience() &&
                  ((pick = ["young", "everyone", "mature"].pickRandom()),
                  (state.currentTrend = {
                    type: "audience",
                    audience: pick,
                    label:
                      "Strong audience: ".localize() + runtimeGlobals.General.getAudienceLabel(pick),
                  }))
                : 0.96 <= pick &&
                  (state.currentTrend = {
                    type: "strangeCombos",
                    strength: 1,
                    label: "Trend: Strange combinations".localize(),
                  });
        }
        notifyTrendChange(company, previousTrend, state.currentTrend);
      }
    }),
    // Đẩy notification "Market Analysis" mô tả trend mới (audience cố ý im lặng)
    (notifyTrendChange = function (company, previousTrend, newTrend) {
      let genre;

      let message;
      if (previousTrend && !newTrend)
        message = [
          "It seems that the market has normalized again with no particular strong trends at the moment.".localize(),
        ].pickRandom();
      else if (newTrend)
        switch (newTrend.type) {
          case "genre":
            genre = runtimeGlobals.General.getAvailableGenres(company).first(function (candidate) {
              return candidate.id === newTrend.genre;
            });
            message = [
              "It seems that {0} games are especially popular at the moment.".localize(),
              "There is a clear trend towards {0} games recently.".localize(),
            ]
              .pickRandom()
              .format(genre.name);
            break;
          case "newTopics":
            message =
              "It seems that the market responds particularly well to games with new topics at the moment.".localize();
            break;
          case "audience":
            message = "";
            break;
          case "strangeCombos":
            message =
              "Analysts have observed a strange trend lately where players around the world seem to have developed a curious taste for unusual games.{n}As one player put it: 'Sometimes you just want to play something unique. A game based on an idea that's not the usual Military/Action game or Fantasy/RPG just to name two examples.\nI really hope companies bring some unique games to market soon. I would definitely prefer them right now.'{n}This new trend promises to bring an interesting challenge to game developers as topic/genre combinations which used to work well will suddenly be less favorable while more outlandish ideas might flourish.".localize();
        }
      message &&
        company.notifications.push(
          new runtimeGlobals.Notification("Market Analysis".localize("heading"), message, {
            type: runtimeGlobals.NotificationType.IndustryNews,
          })
        );
    }));
  // Gọi mỗi tuần từ General.proceedOneWeek: hết hạn thì roll trend mới
  trends.updateTrends = function (company) {
    getTrendsState(company).expireBy <= GameManager.gameTime && rollNewTrend(company);
  };
})();

publishRuntime({
  get GameTrends() {
    return GameTrends;
  },
  set GameTrends(value) {
    GameTrends = value;
  },
});

export { GameTrends };
