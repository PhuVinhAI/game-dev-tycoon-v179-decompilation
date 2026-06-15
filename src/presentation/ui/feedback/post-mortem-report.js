/**
 * Notification báo cáo post-mortem và logic gom insight sau khi phát hành game.
 * Phụ thuộc UI notification flow, Knowledge, General, Platforms, GameGenre,
 * Missions và Sales. Report vẫn dùng tag [pause:*] do plugin typewrite xử lý.
 */
(function() {
  /* Hoàn tất post-mortem một game: KHÔNG mở dialog — gom insight rồi đẩy
   * notification "Game Report" vào hộp thư thường (kèm tag [pause:500] để
   * typewrite ngắt nhịp giữa các mục). notification.text = id game. */
  UI.showPostMortemComplete = function(notification, onDone) {
    GameManager.company.activeNotifications.remove(notification);
    var game = GameManager.company.getGameById(notification.text);
    if (game) {
      // itemNumber: số thứ tự trong nhóm (reset khi sang category mới).
      // QUIRK: ngăn cách nhóm bằng "{n}" literal — placeholder lỗi (đáng lẽ
      // xuống dòng), hiển thị nguyên văn "{n}" trong report (cùng họ với
      // quirk "{n}" ở release-game.js).
      for (var insights = gatherInsights(game), lastCategory, message = "", itemNumber = 0, i = 0; i < insights.length; i++, itemNumber++) { var insight = insights[i];
        lastCategory || (lastCategory = insight.category);
        lastCategory != insight.category && (message += "{n}" + "We have some additional insights:".localize() + "\n", itemNumber = 0, lastCategory = insight.category);
        0 < i && (message += "[pause:500]");
        message += "\n{0}. {1}".format(itemNumber + 1, insights[i].msg) } 0 === insights.length && (message = "No new insights".localize());
      GameManager.company.notifications.push(new Notification("Game Report".localize(),
        "Our post-release analysis of {0} is complete and we got the following results:".localize().format(game.title) + "\n" + message, { type: NotificationType.GameReports }))
    }
    GameManager.resume(!0);
    onDone && onDone()
  };
  /* Thu thập insight post-mortem — trả mảng { category, msg }.
   * Nhóm "1": knowledge học dần kèm xác suất (combo, trọng số mission,
   * platform-genre, platform-audience, topic-audience — xác suất nền 0.2,
   * chắc chắn nếu trọng số <= 0.7, +0.4 mỗi game lặp lại). Nhóm "2": lời
   * khuyên vận hành (nhân viên mới, dồn team, tự phát hành). Nhóm "3"
   * (pirateMode): tỉ lệ crack + hiệu quả DRM. */
  var gatherInsights = function(game) {
    // tmpK: (1) text mức combo → (2) text trọng số mission → (3) text mức
    //       factor → (4) text hiệu quả DRM.
    // tmpM: (1) câu combo → (2) ds mission chưa có knowledge → (3) chỉ số
    //       vòng lặp (dùng lại cho nhiều vòng) → (4) câu "nhân viên mới".
    // tmpL: (1) ds mission được chọn ngẫu nhiên → (2) xác suất học knowledge
    //       → (3) ds nhân viên mới.
    // tmpG: (1) mission đang xét → (2) số game đã ra trên platform (trừ 1)
    //       → (3) chỉ số vòng lặp staff.
    // tmpN: (1) trọng số genre của mission → (2) câu insight mission → (3)
    //       trọng số platform/topic → (4) chuỗi tên staff nối nhau.
    var company = GameManager.company,
      insights = [],
      category = "1";
    if (!Knowledge.hasComboKnowledge(company, game)) { var tmpK = Knowledge.getComboHintText(game);
      Knowledge.setComboKnowledge(company, game); var tmpM = "{0} and {1} is a {2} combination.".localize().format(game.topic.name, game.getGenreDisplayName(), tmpK),
        tmpM = tmpM.replace("a okay", "an okay");
      insights.push({ category: category, msg: tmpM }) } tmpM =
      game.featureLog.filter(function(entry) { return "mission" === entry.missionType }).filter(function(entry) { return !Knowledge.hasMissionWeightingKnowledge(company, entry, game, !1) });
    if (0 < tmpM.length) {
      // Chọn ngẫu nhiên 1 mission, 10% cơ hội thêm mission thứ 2.
      var tmpL = [tmpM.pickRandom()];
      1 < tmpM.length && 0.9 < company.getRandom() && tmpL.push(tmpM.except(tmpL).pickRandom());
      for (tmpM = 0; tmpM < tmpL.length; tmpM++) {
        var tmpG = tmpL[tmpM];
        // BUG GỐC (beautified 11643): lời gọi đứng trơ — kết quả bị vứt.
        General.getGameSizeDurationFactor(game.gameSize);
        var tmpN = Missions.getGenreWeighting(tmpG, game),
          missionDef = Missions.getMissionWithId(tmpG.id),
          tmpK = Knowledge.getMissionWeightingDisplayText(tmpN, !0),
          tmpN = "{0} seems to be {1} for this type of game.".localize().format(missionDef.name,
            tmpK);
        insights.push({ category: category, msg: tmpN });
        Knowledge.setMissionWeightingKnowledge(company, tmpG, game)
      }
    }
    for (tmpM = 0; tmpM < game.platforms.length; tmpM++) {
      var platform = game.platforms[tmpM],
        genre = game.genre;
      // BUG GỐC (beautified 11656): "game.genre.id == genre.id" LUÔN ĐÚNG
      // (genre vừa gán từ game.genre) — bộ đếm đếm mọi game từng ra trên
      // platform, không lọc genre như ý định.
      if (!Knowledge.hasPlatformGenreWeightingKnowledge(company, platform, genre) && (tmpN = GameGenre.getGenreWeighting(platform.genreWeightings, genre), tmpL = 0.2, 0.7 >= tmpN ? tmpL = 1 : (tmpG = company.gameLog.count(function(pastGame) { return pastGame.platforms.first(function(pastPlatform) { return pastPlatform.id == platform.id && game.genre.id == genre.id }) }) - 1, tmpL += 0.4 * tmpG), company.getRandom() < tmpL)) {
        Knowledge.setPlatformGenreWeightingKnowledge(company, platform, genre);
        tmpK = Knowledge.getFactorAdj(tmpN, !0);
        insights.push({
          category: category,
          msg: "Platform genre-match ({0}/{1}): {2}.".localize().format(platform.name, genre.name, tmpK)
        });
        break
      }
    }
    if (company.canSetTargetAudience()) {
      // BUG GỐC (beautified 11668): tương tự trên — "game.targetAudience ==
      // audience" luôn đúng, không lọc audience của game cũ.
      for (var audience = game.targetAudience, tmpM = 0; tmpM < game.platforms.length; tmpM++)
        if (platform = game.platforms[tmpM], !Knowledge.hasPlatformAudienceWeightingKnowledge(company, platform, audience) && (tmpN = Platforms.getAudienceWeighting([platform], audience, !0), tmpL = 0.2, 0.7 >= tmpN ? tmpL = 1 : (tmpG = company.gameLog.count(function(pastGame) { return pastGame.platforms.first(function(pastPlatform) { return pastPlatform.id == platform.id && game.targetAudience == audience }) }) - 1, tmpL += 0.4 * tmpG), company.getRandom() < tmpL)) {
          Knowledge.setPlatformAudienceWeightingKnowledge(company,
            platform, audience);
          tmpK = Knowledge.getFactorAdj(tmpN, !0);
          insights.push({ category: category, msg: "Platform audience-match ({0}/{1}): {2}.".localize().format(platform.name, General.getAudienceLabel(audience), tmpK) });
          break
        }
      // Bản topic-audience dưới đây viết ĐÚNG scope pastGame (đối chứng
      // cho 2 bug trên).
      var topic = game.topic;
      Knowledge.hasTopicAudienceWeightingKnowledge(company, topic, audience) || (tmpN = General.getAudienceWeighting(topic.audienceWeightings, audience), tmpL = 0.2, 0.7 >= tmpN ? tmpL = 1 : (tmpG = company.gameLog.count(function(pastGame) { return pastGame.topic.id == topic.id && pastGame.targetAudience == audience }) - 1, tmpL += 0.4 * tmpG), company.getRandom() < tmpL && (Knowledge.setTopicAudienceWeightingKnowledge(company, topic, audience), tmpK = Knowledge.getFactorAdj(tmpN, !0), insights.push({
        category: category,
        msg: "Topic audience-match ({0}/{1}): {2}.".localize().format(topic.name, General.getAudienceLabel(audience), tmpK)
      })))
    }
    category = "2";
    game.flags.sameGenreTopic && insights.push({ category: category, msg: "The market really doesn't like when we publish very similar games too close to each other.".localize() });
    if (game.flags.newStaffIds && (tmpL = game.flags.newStaffIds.map(function(staffId) { return GameManager.company.staff.first(function(member) { return member.id == staffId }) }).filter(function(member) { return member }), 0 < tmpL.length)) {
      tmpN = tmpL[0].name;
      for (tmpG = 1; tmpG < tmpL.length; tmpG++) tmpN += ", {0}".format(tmpL[tmpG].name);
      tmpM = 1 == tmpL.length ? "{0} is still new to the team.".localize("{0} is a single name").format(tmpN) : "{0} are still new to the team.".localize("{0} is a list of names").format(tmpN);
      tmpM += " " + "A few more games and the team will have higher potential".localize();
      insights.push({ category: category, msg: tmpM })
    }
    1 < company.staff.length && game.flags.teamContribution && 0.8 >= game.flags.teamContribution && insights.push({ category: category, msg: "We should try to focus our entire team on the development of a game.".localize() });
    // Lời khuyên tự phát hành và ngược lại — mỗi nhánh 20% cơ hội xuất hiện.
    "small" != game.gameSize && (game.flags.royaltyRate && game.flags.fansAtLaunch >
      Sales.getTargetFans(company, game) ? 0.2 > company.getRandom() && insights.push({ category: category, msg: "Our fan base is big enough to make self-publishing {0} games viable. Unless a publishing deal gives us a great royalty rate we are likely better off publishing {0} games ourselves".localize().format(General.getGameSizeLabel(game.gameSize)) }) : !game.flags.royaltyRate && game.flags.fansAtLaunch < Sales.getTargetFans(company, game) && 0.2 > company.getRandom() && insights.push({
        category: category,
        msg: "Self-publishing {1} games will be most efficient when we have at least {0} fans. Publishing deals can give us great exposure and help us reach more players.".localize().format(UI.getShortNumberString(Sales.getTargetFans(company,
          game)), General.getGameSizeLabel(game.gameSize))
      }));
    // QUIRK: drmStrength ngoài 1/2/-1 thì tmpK GIỮ GIÁ TRỊ CŨ của phase
    // trước (text factor) — guard "tmpK &&" vẫn truthy nên câu DRM dùng rác.
    if (company.flags.pirateMode && (category = "3", insights.push({ category: category, msg: "Approximately {0}% of players pirated {1}.".localize("{0} is a number, {1} is game title").format(Math.floor(game.flags.piracyRate), game.title) }), 0 != game.flags.drmStrength)) { switch (game.flags.drmStrength) {
        case 1:
          tmpK = "acceptable".localize(); break;
        case 2:
          tmpK = "excellent".localize(); break;
        case -1:
          tmpK = "inadequate".localize() } tmpK && insights.push({ category: category, msg: "The effectiveness of our copy protection technology was {0}.".localize().format(tmpK) }) }
    return insights
  }
})();
