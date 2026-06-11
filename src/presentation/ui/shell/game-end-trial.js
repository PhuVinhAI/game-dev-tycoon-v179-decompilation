/**
 * Game end & trial dialogs — thống kê cuối game, điểm tổng kết và luồng mua bản full.
 *
 * Màn end-game dùng createjs tween + tick listener riêng để chạy counter/label. Các
 * API public cũ như `purchaseGame` và `UI.showgameTrialDialog` giữ nguyên tên.
 */
(function() {
  UI.showGameEnd = function(notification, onClose) { var dialog = $("#gameEndDialog");
    animationSpeed = 1;
    dialog.find(".next").hide().clickExclOnce(function() { dialog.dialog("close") });
    dialog.find(".companyName").text(GameManager.company.name).hide();
    $("#gameEndDialog").gdDialog({ popout: !0, onOpen: function() { populateEndStatistics(dialog);
        buildScoreAnimation(dialog) }, onClose: function() { activeTweens = [];
        animatedElements = [];
        GameManager.removeFromActiveNotifications(notification);
        Media.createEndOfGameStories();
        GameManager.resume(!0);
        onClose && onClose() } }) };
  var activeTweens = [],
    animatedElements = [],
    scoreStage, animationSpeed = 1,
    speedUpAnimation = function() { animationSpeed += 0.4 },
    tickRegistered, tickEndAnimation = function(elapsedMs) {
      if (0 !== activeTweens.length || scoreStage) {
        elapsedMs *= animationSpeed;
        for (var tweenIndex = 0; tweenIndex <
          activeTweens.length; tweenIndex++) activeTweens[tweenIndex].tick(elapsedMs, !1);
        for (tweenIndex = 0; tweenIndex < animatedElements.length; tweenIndex++) elapsedMs = animatedElements[tweenIndex], elapsedMs.int_value != elapsedMs._currentValue && (0 != elapsedMs.int_value && elapsedMs.text(UI.getLongNumberString(Math.floor(elapsedMs.int_value))), elapsedMs._currentValue = elapsedMs.int_value), elapsedMs._scale != elapsedMs._currentScale && (elapsedMs.transition({ scale: elapsedMs._scale }, 0), elapsedMs._currentScale = elapsedMs._scale), elapsedMs._opacity != elapsedMs._currentOpacity && (elapsedMs.css("opacity", elapsedMs._opacity), elapsedMs._currentOpacity = elapsedMs._opacity), elapsedMs._top != elapsedMs._currentTop && (elapsedMs.css("top", elapsedMs._top), elapsedMs._currentTop = elapsedMs._top), elapsedMs._left != elapsedMs._currentLeft && (elapsedMs.css("left", elapsedMs._left), elapsedMs._currentLeft = elapsedMs._left);
        scoreStage && scoreStage.update()
      }
    },
    buildScoreAnimation = function(dialog) {
      activeTweens = [];
      animatedElements = [];
      var company = GameManager.company,
        counterContainer = dialog.find(".counterContainer");
      counterContainer.empty();
      var canvas = document.createElement("canvas");
      canvas.width = 700;
      canvas.height = 150;
      var scoreCounter = new FlippingCounter.FlippingBox(8, 6);
      scoreCounter.init();
      scoreCounter.fill(0);
      scoreCounter.container.x = 41;
      scoreCounter.container.y = 41;
      FlippingCounter._activeUITweens = activeTweens;
      var scoreContainer = new createjs.Container;
      scoreContainer.addChild(FlippingCounter.panel);
      scoreContainer.addChild(scoreCounter.container);
      scoreContainer.x = 160;
      scoreContainer.scaleX = 0.5;
      scoreContainer.scaleY = 0.5;
      scoreStage = new createjs.Stage(canvas);
      scoreStage.addChild(scoreContainer);
      counterContainer.append($(canvas));
      canvas = getScoreRows(company);
      counterContainer = dialog.find(".animationItemsContainer");
      counterContainer.empty();
      for (var itemTemplate = $("#gameEndAnimationItem"), timelineDelay = 0, finalScore = 0, doneTween = createjs.Tween.get(counterContainer), rowIndex = 0; rowIndex < canvas.length; rowIndex++) {
        var itemElement = itemTemplate.clone().removeAttr("id");
        itemElement.label = itemElement.find(".label");
        itemElement.value = itemElement.find(".value");
        itemElement.value.text("0").css("opacity", 0);
        itemElement.value._opacity = 0;
        (function(itemElement, row, rowIndex) {
          itemElement.value.int_value = 0;
          var valueTween = createjs.Tween.get(itemElement.value).wait(timelineDelay).call(function() { animateScoreRow(itemElement, rowIndex) });
          1 <= row.value && valueTween.wait(1700).set({ _opacity: 1 }).to({ int_value: row.value }, 700).call(function() { finalScore += row.value;
            scoreCounter.fill(Math.floor(finalScore)) });
          var labelTween = itemElement.label.text(row.label).typewrite({
            wait: timelineDelay +
              650,
            delay: 20,
            soundLoop: "notificationTyping",
            volume: 0.12,
            type: "return-tween"
          });
          animatedElements.push(itemElement.value);
          itemElement.hide();
          counterContainer.append(itemElement);
          timelineDelay += 3700;
          activeTweens.addRange([valueTween, labelTween])
        })(itemElement, canvas[rowIndex], rowIndex)
      }
      doneTween.wait(timelineDelay).call(function() { var companyName = dialog.find(".companyName").remove();
        counterContainer.append(companyName);
        companyName.fadeIn();
        dialog.find(".next").slideDown();
        company.flags.finalScore = finalScore;
        DataStore.setScore(company.uid, company.name, finalScore) }).wait(700).call(function() { Achievements.activate(Achievements.finishedGame);
        company.flags.pirateMode && Achievements.activate(Achievements.againstAllOdds);
        GameManager.checkAchievements() });
      activeTweens.push(doneTween);
      $(window).on("click", speedUpAnimation);
      doneTween.wait(timelineDelay).call(function() { $(window).off("click", speedUpAnimation) });
      tickRegistered || (GameManager.addTickListener(tickEndAnimation, !1), tickRegistered = !0)
    },
    visibleScoreRows = [],
    animateScoreRow = function(itemElement, rowIndex) {
      0 === rowIndex && (visibleScoreRows = []);
      var rowTween = createjs.Tween.get(itemElement);
      itemElement.css({ position: "absolute", opacity: 0 }).show();
      var itemWidth = itemElement.width();
      itemElement.height();
      itemElement.css({ left: 390 - itemWidth / 2, top: 20 });
      itemElement._opacity = 0;
      itemElement._scale = 0;
      itemElement._top = 20;
      itemElement._left = 390 - itemWidth / 2;
      var previousRows = visibleScoreRows.slice();
      rowTween.to({ _opacity: 1, _scale: 1.6 }, 1500).wait(2500).to({ _scale: 1, _left: 20, _top: 130 }, 400);
      itemWidth = createjs.Tween.get(previousRows);
      itemWidth.wait(4E3).call(function() { itemElement.value.transition({ opacity: 0 }) }).call(function() {
        for (var rowIndex =
            0; rowIndex < previousRows.length; rowIndex++) { var rowElement = visibleScoreRows[rowIndex],
            shiftTween = createjs.Tween.get(rowElement);
          rowElement.tween && -1 != activeTweens.indexOf(rowElement.tween) && activeTweens.remove(rowElement.tween);
          rowElement.tween = shiftTween;
          rowElement.tween.to({ _top: rowElement._top + 30 }, 400, createjs.Ease.sineIn);
          activeTweens.push(rowElement.tween) }
      });
      animatedElements.push(itemElement);
      activeTweens.push(rowTween);
      activeTweens.push(itemWidth);
      visibleScoreRows.push(itemElement)
    },
    getScoreRows = function(company) {
      var rows = [],
        smallGames = company.gameLog.filter(function(game) { return "small" === game.gameSize }),
        mediumGames = company.gameLog.filter(function(game) { return "medium" === game.gameSize }),
        largeGames = company.gameLog.filter(function(game) { return "large" === game.gameSize }),
        aaaGames = company.gameLog.filter(function(game) { return "aaa" === game.gameSize }),
        scoredGames = smallGames.concat(mediumGames).concat(largeGames).concat(aaaGames),
        sortedGames = company.gameLog.slice().sort(function(leftGame, rightGame) { return rightGame.costs - leftGame.costs });
      0 < sortedGames && (sortedGames = sortedGames.first(), rows.push({ label: "Most expensive ({0}): {1}".localize().format(sortedGames.title, UI.getShortNumberString(sortedGames.costs)) }));
      sortedGames = company.gameLog.slice().sort(function(leftGame, rightGame) { return rightGame.totalSalesCash - rightGame.costs - (leftGame.totalSalesCash - leftGame.costs) });
      if (0 < sortedGames) { var mostProfitableGame = sortedGames.first();
        rows.push({ label: "Most profitable ({0}): {1}".localize().format(mostProfitableGame.title, UI.getShortNumberString(mostProfitableGame.totalSalesCash - mostProfitableGame.costs)) }) } 1 < sortedGames.length && (sortedGames = sortedGames.last(), rows.push({
        label: "Least profitable ({0}): {1}".localize().format(sortedGames.title,
          UI.getShortNumberString(sortedGames.totalSalesCash - sortedGames.costs))
      }));
      sortedGames = company.gameLog.map(function(game) { return game.topic.name });
      if (mostProfitableGame = getMostUsedValues(sortedGames)) { var mostUsedTopic = mostProfitableGame[0],
          mostProfitableGame = mostProfitableGame.join(", ");
        rows.push({ label: "Most used topic ({0}): {1}".localize().format(mostProfitableGame, sortedGames.count(function(topicName) { return topicName == mostUsedTopic })) }) } sortedGames = company.gameLog.map(function(game) { return game.genre.name });
      if (mostProfitableGame = getMostUsedValues(sortedGames)) { var mostUsedGenre = mostProfitableGame[0],
          mostProfitableGame = mostProfitableGame.join(" ,");
        rows.push({ label: "Most used genre ({0}): {1}".localize().format(mostProfitableGame, sortedGames.count(function(genreName) { return genreName == mostUsedGenre })) }) } rows.push({
        label: "Researched topics: {0}".localize().format(company.topics.length),
        value: 100 * company.topics.length
      });
      sortedGames = company.researchCompleted.count();
      rows.push({ label: "Total research completed: {0}".localize().format(sortedGames), value: 100 * sortedGames });
      sortedGames = scoredGames.sum(function(game) { return game.designPoints });
      rows.push({ label: "Design points generated: {0}".localize().format(sortedGames), value: 10 * sortedGames });
      sortedGames = scoredGames.sum(function(game) { return game.technologyPoints });
      rows.push({ label: "Technology points generated: {0}".localize().format(sortedGames), value: 10 * sortedGames });
      sortedGames = smallGames.sum(function(game) { return game.score / 10 * 1E3 * GameGenre.getGenreWeighting(game.topic.genreWeightings, game.genre, game.secondGenre) });
      rows.push({ label: "Small games: {0}".localize().format(smallGames.count()), value: sortedGames });
      sortedGames = mediumGames.sum(function(game) { return 5E3 * game.score * GameGenre.getGenreWeighting(game.topic.genreWeightings, game.genre, game.secondGenre) });
      rows.push({ label: "Medium games: {0}".localize().format(mediumGames.count()), value: sortedGames });
      sortedGames = largeGames.sum(function(game) { return 1E4 * game.score * GameGenre.getGenreWeighting(game.topic.genreWeightings, game.genre, game.secondGenre) });
      rows.push({ label: "Large games: {0}".localize().format(largeGames.count()), value: sortedGames });
      sortedGames = aaaGames.sum(function(game) {
        return 5E4 * game.score * GameGenre.getGenreWeighting(game.topic.genreWeightings,
          game.genre, game.secondGenre)
      });
      rows.push({ label: "AAA games: {0}".localize().format(aaaGames.count()), value: sortedGames });
      sortedGames = scoredGames.count(function(game) { return 7.6 < game.score && 9 > game.score });
      rows.push({ label: "Good games: {0}".localize().format(sortedGames), value: 1E5 * sortedGames });
      sortedGames = scoredGames.count(function(game) { return 9 <= game.score });
      rows.push({ label: "Top hits: {0}".localize().format(sortedGames), value: 2E6 * sortedGames });
      sortedGames = scoredGames.count(function(game) { return game.flags.royaltyRate });
      rows.push({ label: "Publishers used: {0}".localize().format(sortedGames), value: 1E3 * sortedGames });
      sortedGames = scoredGames.length - sortedGames;
      rows.push({
        label: "Self-published games: {0}".localize().format(sortedGames),
        value: 5E3 * sortedGames
      });
      if (smallGames = company.getBestSeller()) sortedGames = 1E6 * smallGames.score, rows.push({ label: "Best seller: {0} ({1} units)".localize().format(smallGames.title, UI.getShortNumberString(smallGames.unitsSold)), value: sortedGames });
      rows.push({ label: "Fans: {0}".localize().format(UI.getShortNumberString(company.fans)), value: 4 * company.fans });
      rows.push({ label: "Cash: {0}".localize().format(UI.getShortNumberString(company.cash)), value: (0.01 * company.cash).clamp(0, 5555555) });
      company = company.licencedPlatforms.filter(function(platform) { return platform.isCustom });
      sortedGames = company.sum(function(platform) { return 1E6 * platform.successFactor });
      rows.push({
        label: "Custom consoles: {0}".localize().format(company.length),
        value: sortedGames
      });
      return rows
    };
  UI.getThanksForPurchasingNotification = function(playerName) {
    (playerName = playerName ? playerName : PlatformShim.getUserName()) && 0 != playerName.length && playerName != "Player".localize() || (playerName = "you".localize());
    playerName = "To: {0}\nFrom: Patrick & Daniel Klug (Greenheart Games).\nHi {0}, we are the creators of Game Dev Tycoon and would like to thank you very much for purchasing the game and supporting us.{n}Game Dev Tycoon is our very first game and it means a lot to us that you are enjoying it. With your purchase you support our little start-up and this will hopefully make sure that we can bring you more games in the future.{n}Seriously, you rock! Thank you very much and have fun with Game Dev Tycoon.".localize().format(playerName) +
      "\n\nPatrick & Daniel Klug\nGreenheart Games\nwww.greenheartgames.com";
    playerName = new Notification({ header: "Thank you".localize("heading"), text: playerName, image: "./images/greenheart.png", weeksUntilFired: 1, previewImage: "./images/notificationIcons/icon_notification_thank_you.png", type: NotificationType.CompanyMilestones });
    playerName.adjustFans(2);
    return playerName
  };
  purchaseGame = function(unusedAction, onSuccess) {
    ghg4.ghg5("purchased-clicked");
    GameManager.ghg3().requestAppPurchaseAsync(!0).done(function(result) {
      result ? GameManager.ghg2() ? (PlatformShim.alert("It seems that something went wrong when purchasing the app.\nPlease close the app and try again later.\n If the issue persists please contact\n\n{0}".localize().format("support@greenheartgames.com"),
        "Store Confirmation Error".localize("heading")), ghg4.ghg5("purchased but still trial")) : GameManager.ghg2() || (ghg4.ghg5("purchased"), Achievements.activate(Achievements.supporter), GameManager.checkAchievements(), GameManager.company.notifications.push(UI.getThanksForPurchasingNotification()), DataStore.setValue("thankYouMessageShown", !0), onSuccess && onSuccess()) : ghg4.ghg5("purchase cancelled")
    }, function(error) {
      ghg4.ghg5("purchase unsuccessful", { error: error.message, "error-number": error.number });
      PlatformShim.alert("It seems that something went wrong when trying to purchase the app.\nThis usually indicates a problem with the Store. Please try again later and if the issue persists please contact\n\n{0}".localize().format("support@greenheartgames.com"),
        "Store Error".localize("heading"))
    })
  };
  var openFullGameOrPurchase = function(dialog, notification) {
    Sound.click();
    if (GameManager.ghg0()) {
      var fullGameUrl = DataStore.getValue("full-game-uri");
      if (PlatformShim.ISWIN8) {
        fullGameUrl || (fullGameUrl = "http://www.greenheartgames.com/game-dev-tycoon-status");
        var uri = new Windows.Foundation.Uri(fullGameUrl);
        Windows.System.Launcher.launchUriAsync(uri).then(function(result) {
          result ? ghg4.ghg5("navigate-to-full-game", { url: fullGameUrl, success: !0 }) : (ghg4.ghg5("navigate-to-full-game", { url: fullGameUrl, success: !1 }), Windows.UI.Popups.MessageDialog("It seems that something went wrong when trying to go to the Store page for the full app.\nPlease try again and if the issue persists please contact {0} or search for Game Dev Tycoon manually on the Windows Store.".localize().format("support@greenheartgames.com"),
            "Store Error".localize("heading")).showAsync())
        })
      } else fullGameUrl || (fullGameUrl = "http://www.greenheartgames.com/game-dev-tycoon-downloads"), PlatformShim.openUrlExternal(fullGameUrl)
    } else purchaseGame(notification, function() { GameManager.ghg2() || dialog.dialog("close") })
  };
  UI.showTrialEnd = function(notification, onClose) {
    if (GameManager.ghg2()) {
      var dialog = $("#gameEndTrialDialog"),
        editionName = GameManager.ghg0() ? "lite".localize("as in lite edition of the game") : "trial".localize(),
        blurb = "You have reached the end of the {0} version.\nIf you like what you've seen so far then you should definitely check out the full game. You can find a brief description of what awaits you below.".localize();
      GameManager.ghg0() || (blurb += "\n\n<strong>If you unlock the full game you can continue playing the game you've already started.</strong>".localize());
      dialog.find(".endOfGameBlurb").html(blurb.replaceAll("\n", "<br/>").format(editionName));
      editionName = $("#fullGameFeatureTeaser").clone();
      editionName.removeAttr("id");
      dialog.find(".featureTeaserContainer").empty().append(editionName);
      var purchaseButton = dialog.find(".purchaseButton");
      purchaseButton.text(GameManager.ghg0() ? "Go to full game ...".localize() : " Unlock full game ...".localize()).clickExcl(function() { openFullGameOrPurchase(dialog, notification) });
      dialog.gdDialog({
        popout: !0,
        close: !1,
        onOpen: function() { populateEndStatistics(dialog);
          UI.maxFont(void 0, purchaseButton, 18) },
        onClose: function() { GameManager.ghg2() || (GameManager.removeFromActiveNotifications(notification), GameManager.resume(!0), onClose && onClose()) }
      })
    } else GameManager.removeFromActiveNotifications(notification), GameManager.resume(!0), onClose && onClose()
  };
  var getMostUsedValues = function(values) {
      for (var uniqueValues = [], valueIndex = 0; valueIndex < values.length; valueIndex++) - 1 == uniqueValues.indexOf(values[valueIndex]) && uniqueValues.push(values[valueIndex]);
      for (var countsByIndex = {}, maxCount = 0, valueIndex = 0; valueIndex < uniqueValues.length; valueIndex++) { var count = values.count(function(value) { return value == uniqueValues[valueIndex] });
        countsByIndex[valueIndex] = count;
        count > maxCount && (maxCount = count) }
      return 1 >= maxCount ? null : uniqueValues.filter(function(value) {
        return countsByIndex[uniqueValues.indexOf(value)] ==
          maxCount
      })
    },
    populateEndStatistics = function(dialog) {
      dialog = dialog.find(".gameEndStatisticsContainer");
      var company = GameManager.company,
        stats = [];
      stats.push({ name: "Cash".localize(), value: UI.getShortNumberString(company.cash) });
      stats.push({ name: "Total fans".localize(), value: company.fans });
      stats.push({ name: "Total game releases".localize(), value: UI.getShortNumberString(company.gameLog.length) });
      if (0 < company.gameLog.length) {
        stats.push({ name: "Total unit sales".localize(), value: UI.getShortNumberString(company.gameLog.sum(function(game) { return game.unitsSold })) });
        stats.push({
          name: "Total design points generated".localize(),
          value: UI.getShortNumberString(company.gameLog.sum(function(game) { return game.designPoints }))
        });
        stats.push({ name: "Total technology points generated".localize(), value: UI.getShortNumberString(company.gameLog.sum(function(game) { return game.technologyPoints })) });
        stats.push({ name: "Total research completed".localize(), value: company.researchCompleted.length });
        var bestGame = company.gameLog.slice().sort(function(leftGame, rightGame) { return rightGame.unitsSold - leftGame.unitsSold }).first();
        stats.push({ name: "Most sales ({0})".localize().format(bestGame.title), value: UI.getShortNumberString(bestGame.unitsSold) });
        bestGame = company.gameLog.slice().sort(function(leftGame, rightGame) { return rightGame.fansChanged - leftGame.fansChanged }).first();
        stats.push({ name: "Most fans ({0})".localize().format(bestGame.title), value: UI.getShortNumberString(bestGame.fansChanged) });
        bestGame = company.gameLog.slice().sort(function(leftGame, rightGame) { return rightGame.costs - leftGame.costs }).first();
        stats.push({ name: "Most expensive ({0})".localize().format(bestGame.title), value: UI.getShortNumberString(bestGame.costs) });
        var sortedProfitGames = company.gameLog.slice().sort(function(leftGame, rightGame) { return rightGame.totalSalesCash - rightGame.costs - (leftGame.totalSalesCash - leftGame.costs) }),
          mostProfitableGame = sortedProfitGames.first();
        stats.push({
          name: "Most profitable ({0})".localize().format(mostProfitableGame.title),
          value: UI.getShortNumberString(mostProfitableGame.totalSalesCash - mostProfitableGame.costs)
        });
        1 < sortedProfitGames.length && (sortedProfitGames = sortedProfitGames.last(), stats.push({ name: "Least profitable ({0})".localize().format(sortedProfitGames.title), value: UI.getShortNumberString(sortedProfitGames.totalSalesCash - sortedProfitGames.costs) }));
        sortedProfitGames = company.gameLog.map(function(game) { return game.topic.name });
        if (mostProfitableGame = getMostUsedValues(sortedProfitGames)) { var mostUsedTopic = mostProfitableGame[0],
            mostProfitableGame = mostProfitableGame.join(", ");
          stats.push({ name: "Most used topic ({0})".localize().format(mostProfitableGame), value: sortedProfitGames.count(function(topicName) { return topicName == mostUsedTopic }) }) } company = company.gameLog.map(function(game) { return game.genre.name });
        if (sortedProfitGames = getMostUsedValues(company)) {
          var mostUsedGenre = sortedProfitGames[0],
            mostProfitableGame = sortedProfitGames.join(" ,");
          stats.push({
            name: "Most used genre ({0})".localize().format(mostProfitableGame),
            value: company.count(function(genreName) { return genreName == mostUsedGenre })
          })
        }
      }
      dialog.empty();
      company = $("#gameEndStatisticItem");
      for (bestGame = 0; bestGame < stats.length; bestGame++) { var stat = stats[bestGame],
          statElement = company.clone();
        statElement.removeAttr("id");
        statElement.text("{0}: {1}".format(stat.name, stat.value));
        dialog.append(statElement) }
    };
  UI.showgameTrialDialog = function() {
    GameManager.pause(!0);
    Sound.click();
    var dialog = $("#gameTrialDialog"),
      editionName = GameManager.ghg0() ? "lite" : "trial",
      blurb = "Thank you for playing the {0} version.\nIf you like what you've seen so far then you should definitely check out the full game.".localize();
    GameManager.ghg0() ||
      (blurb += "\n\n<strong>" + "If you unlock the full game you can continue playing the game you've already started.".localize() + "</strong>");
    dialog.find(".gameTrialBlurb").html(PlatformShim.toStaticHtml(blurb.replaceAll("\n", "<br/>").format(editionName)));
    editionName = $("#fullGameFeatureTeaser").clone();
    editionName.removeAttr("id");
    dialog.find(".featureTeaserContainer").empty().append(editionName);
    dialog.find(".purchaseButton").text(GameManager.ghg0() ? "Go to full game ...".localize() : " Unlock full game ...".localize()).clickExcl(function() { openFullGameOrPurchase(dialog) });
    $("#gameTrialDialog").gdDialog({
      popout: !0,
      close: !0,
      onClose: function() { GameManager.resume(!0) }
    })
  }
})();
