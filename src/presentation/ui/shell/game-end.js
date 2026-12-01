/**
 * Game end dialog — thống kê cuối game và điểm tổng kết.
 *
 * Màn end-game dùng createjs tween + tick listener riêng để chạy counter/label. Các
 */

import { UI } from "../init.js";
import { Sound } from "../../../core/sound.js";
import { GameManager } from "../../../core/game-manager.js";
import { Media } from "../../../domain/simulation/media.js";
import { FlippingCounter } from "../widgets/flipping-counter.js";
import { DataStore } from "../../../persistence/data-store.js";
import { GameGenre } from "../../../domain/models/game-genre.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  let activeTweens,
    animatedElements,
    scoreStage,
    scoreCounter,
    scoreRows,
    finalScoreValue,
    animationCompleted,
    animationSpeed,
    speedUpAnimation,
    tickRegistered,
    tickEndAnimation,
    buildScoreAnimation,
    finishScoreAnimation,
    clearScoreAnimationState,
    visibleScoreRows,
    animateScoreRow,
    getScoreRows,
    getMostUsedValues,
    populateEndStatistics;

  UI.showGameEnd = function (notification, onClose) {
    const dialog = $("#gameEndDialog");
    animationSpeed = 1;
    dialog
      .find(".next")
      .hide()
      .clickExclOnce(function () {
        dialog.dialog("close");
      });
    dialog
      .find(".skipButton")
      .hide()
      .clickExclOnce(function () {
        Sound.click();
        finishScoreAnimation(dialog);
      });
    dialog.find(".companyName").text(GameManager.company.name).hide();
    $("#gameEndDialog").gdDialog({
      popout: true,
      onOpen: function () {
        populateEndStatistics(dialog);
        buildScoreAnimation(dialog);
      },
      onClose: function () {
        clearScoreAnimationState();
        GameManager.removeFromActiveNotifications(notification);
        Media.createEndOfGameStories();
        GameManager.resume(true);
        onClose && onClose();
      },
    });
  };
  ((activeTweens = []),
    (animatedElements = []),
    (scoreRows = []),
    (finalScoreValue = 0),
    (animationCompleted = false),
    (animationSpeed = 1),
    (speedUpAnimation = function () {
      animationSpeed += 0.4;
    }),
    (tickEndAnimation = function (elapsedMs) {
      let tweenIndex;

      if (0 !== activeTweens.length || scoreStage) {
        elapsedMs *= animationSpeed;
        for (tweenIndex = 0; tweenIndex < activeTweens.length; tweenIndex++)
          activeTweens[tweenIndex].tick(elapsedMs, false);
        for (tweenIndex = 0; tweenIndex < animatedElements.length; tweenIndex++)
          ((elapsedMs = animatedElements[tweenIndex]),
            elapsedMs.int_value != elapsedMs._currentValue &&
              (0 != elapsedMs.int_value &&
                elapsedMs.text(UI.getLongNumberString(Math.floor(elapsedMs.int_value))),
              (elapsedMs._currentValue = elapsedMs.int_value)),
            elapsedMs._scale != elapsedMs._currentScale &&
              (elapsedMs.transition({ scale: elapsedMs._scale }, 0),
              (elapsedMs._currentScale = elapsedMs._scale)),
            elapsedMs._opacity != elapsedMs._currentOpacity &&
              (elapsedMs.css("opacity", elapsedMs._opacity),
              (elapsedMs._currentOpacity = elapsedMs._opacity)),
            elapsedMs._top != elapsedMs._currentTop &&
              (elapsedMs.css("top", elapsedMs._top), (elapsedMs._currentTop = elapsedMs._top)),
            elapsedMs._left != elapsedMs._currentLeft &&
              (elapsedMs.css("left", elapsedMs._left), (elapsedMs._currentLeft = elapsedMs._left)));
        scoreStage && scoreStage.update();
      }
    }),
    (buildScoreAnimation = function (dialog) {
      let itemTemplate, timelineDelay, finalScore, doneTween, rowIndex;

      activeTweens = [];
      animatedElements = [];
      let company = GameManager.company,
        counterContainer = dialog.find(".counterContainer");
      counterContainer.empty();
      let canvas = document.createElement("canvas");
      canvas.width = 700;
      canvas.height = 150;
      scoreCounter = new FlippingCounter.FlippingBox(8, 6);
      scoreCounter.init();
      scoreCounter.fill(0);
      scoreCounter.container.x = 41;
      scoreCounter.container.y = 41;
      FlippingCounter._activeUITweens = activeTweens;
      const scoreContainer = new createjs.Container();
      scoreContainer.addChild(FlippingCounter.panel);
      scoreContainer.addChild(scoreCounter.container);
      scoreContainer.x = 160;
      scoreContainer.scaleX = 0.5;
      scoreContainer.scaleY = 0.5;
      scoreStage = new createjs.Stage(canvas);
      scoreStage.addChild(scoreContainer);
      counterContainer.append($(canvas));
      canvas = getScoreRows(company);
      scoreRows = canvas;
      finalScoreValue = canvas.sum(function (row) {
        return 1 <= row.value ? row.value : 0;
      });
      animationCompleted = false;
      counterContainer = dialog.find(".animationItemsContainer");
      counterContainer.empty();
      for (
        itemTemplate = $("#gameEndAnimationItem"),
          timelineDelay = 0,
          finalScore = 0,
          doneTween = createjs.Tween.get(counterContainer),
          rowIndex = 0;
        rowIndex < canvas.length;
        rowIndex++
      ) {
        let itemElement = itemTemplate.clone().removeAttr("id");
        itemElement.label = itemElement.find(".label");
        itemElement.value = itemElement.find(".value");
        itemElement.value.text("0").css("opacity", 0);
        itemElement.value._opacity = 0;
        (function (itemElement, row, rowIndex) {
          itemElement.value.int_value = 0;
          const valueTween = createjs.Tween.get(itemElement.value)
            .wait(timelineDelay)
            .call(function () {
              animateScoreRow(itemElement, rowIndex);
            });
          1 <= row.value &&
            valueTween
              .wait(1700)
              .set({ _opacity: 1 })
              .to({ int_value: row.value }, 700)
              .call(function () {
                finalScore += row.value;
                scoreCounter.fill(Math.floor(finalScore));
              });
          const labelTween = itemElement.label.text(row.label).typewrite({
            wait: timelineDelay + 650,
            delay: 20,
            soundLoop: "notificationTyping",
            volume: 0.12,
            type: "return-tween",
          });
          animatedElements.push(itemElement.value);
          itemElement.hide();
          counterContainer.append(itemElement);
          timelineDelay += 3700;
          activeTweens.addRange([valueTween, labelTween]);
        })(itemElement, canvas[rowIndex], rowIndex);
      }
      dialog.find(".skipButton").show();
      doneTween.wait(timelineDelay).call(function () {
        finishScoreAnimation(dialog);
      });
      activeTweens.push(doneTween);
      $(window).on("click", speedUpAnimation);
      doneTween.wait(timelineDelay).call(function () {
        $(window).off("click", speedUpAnimation);
      });
      tickRegistered || (GameManager.addTickListener(tickEndAnimation, false), (tickRegistered = true));
    }),
    (finishScoreAnimation = function (dialog) {
      if (animationCompleted) return;
      animationCompleted = true;
      clearScoreAnimationState();
      const itemsContainer = dialog.find(".animationItemsContainer"),
        company = GameManager.company,
        companyName = dialog.find(".companyName");
      scoreCounter && scoreCounter.fillInstant
        ? scoreCounter.fillInstant(Math.floor(finalScoreValue))
        : scoreCounter && scoreCounter.fill(Math.floor(finalScoreValue));
      scoreStage && scoreStage.update();
      itemsContainer.empty();
      for (let rowIndex = 0; rowIndex < scoreRows.length; rowIndex++) {
        let row = scoreRows[rowIndex],
          itemElement = $("#gameEndAnimationItem").clone().removeAttr("id"),
          value = row.value || 0;
        itemElement
          .css({
            position: "absolute",
            left: 20,
            top: 130 + 30 * (scoreRows.length - 1 - rowIndex),
            opacity: 1,
            transform: "scale(1)",
          })
          .show();
        itemElement.find(".label").text(row.label);
        itemElement
          .find(".value")
          .text(0 != value ? UI.getLongNumberString(Math.floor(value)) : "")
          .css("opacity", 0);
        itemsContainer.append(itemElement);
      }
      companyName.remove();
      itemsContainer.append(companyName);
      companyName.fadeIn();
      dialog.find(".skipButton").hide();
      dialog.find(".next").slideDown();
      company.flags.finalScore = finalScoreValue;
      DataStore.setScore(company.uid, company.name, finalScoreValue);
      runtimeGlobals.Achievements.activate(runtimeGlobals.Achievements.finishedGame);
      company.flags.pirateMode &&
        runtimeGlobals.Achievements.activate(runtimeGlobals.Achievements.againstAllOdds);
      GameManager.checkAchievements();
    }),
    (clearScoreAnimationState = function () {
      $(window).off("click", speedUpAnimation);
      Sound.stopSound("notificationTyping");
      activeTweens = [];
      animatedElements = [];
      FlippingCounter._activeUITweens = activeTweens;
      visibleScoreRows = [];
      animationSpeed = 1;
    }),
    (visibleScoreRows = []),
    (animateScoreRow = function (itemElement, rowIndex) {
      0 === rowIndex && (visibleScoreRows = []);
      const rowTween = createjs.Tween.get(itemElement);
      itemElement.css({ position: "absolute", opacity: 0 }).show();
      let itemWidth = itemElement.width();
      itemElement.height();
      itemElement.css({ left: 390 - itemWidth / 2, top: 20 });
      itemElement._opacity = 0;
      itemElement._scale = 0;
      itemElement._top = 20;
      itemElement._left = 390 - itemWidth / 2;
      const previousRows = visibleScoreRows.slice();
      rowTween
        .to({ _opacity: 1, _scale: 1.6 }, 1500)
        .wait(2500)
        .to({ _scale: 1, _left: 20, _top: 130 }, 400);
      itemWidth = createjs.Tween.get(previousRows);
      itemWidth
        .wait(4e3)
        .call(function () {
          itemElement.value.transition({ opacity: 0 });
        })
        .call(function () {
          for (let rowIndex = 0; rowIndex < previousRows.length; rowIndex++) {
            let rowElement = visibleScoreRows[rowIndex],
              shiftTween = createjs.Tween.get(rowElement);
            rowElement.tween &&
              -1 != activeTweens.indexOf(rowElement.tween) &&
              activeTweens.remove(rowElement.tween);
            rowElement.tween = shiftTween;
            rowElement.tween.to({ _top: rowElement._top + 30 }, 400, createjs.Ease.sineIn);
            activeTweens.push(rowElement.tween);
          }
        });
      animatedElements.push(itemElement);
      activeTweens.push(rowTween);
      activeTweens.push(itemWidth);
      visibleScoreRows.push(itemElement);
    }),
    (getScoreRows = function (company) {
      let mostProfitableGame, mostUsedTopic, mostUsedGenre;

      let rows = [],
        smallGames = company.gameLog.filter((game) => {
          return "small" === game.gameSize;
        }),
        mediumGames = company.gameLog.filter((game) => {
          return "medium" === game.gameSize;
        }),
        largeGames = company.gameLog.filter((game) => {
          return "large" === game.gameSize;
        }),
        aaaGames = company.gameLog.filter((game) => {
          return "aaa" === game.gameSize;
        }),
        scoredGames = smallGames.concat(mediumGames).concat(largeGames).concat(aaaGames),
        sortedGames = company.gameLog.slice().sort((leftGame, rightGame) => {
          return rightGame.costs - leftGame.costs;
        });
      0 < sortedGames &&
        ((sortedGames = sortedGames.first()),
        rows.push({
          label: "Most expensive ({0}): {1}"
            .localize()
            .format(sortedGames.title, UI.getShortNumberString(sortedGames.costs)),
        }));
      sortedGames = company.gameLog.slice().sort((leftGame, rightGame) => {
        return rightGame.totalSalesCash - rightGame.costs - (leftGame.totalSalesCash - leftGame.costs);
      });
      if (0 < sortedGames) {
        mostProfitableGame = sortedGames.first();
        rows.push({
          label: "Most profitable ({0}): {1}"
            .localize()
            .format(
              mostProfitableGame.title,
              UI.getShortNumberString(mostProfitableGame.totalSalesCash - mostProfitableGame.costs)
            ),
        });
      }
      1 < sortedGames.length &&
        ((sortedGames = sortedGames.last()),
        rows.push({
          label: "Least profitable ({0}): {1}"
            .localize()
            .format(
              sortedGames.title,
              UI.getShortNumberString(sortedGames.totalSalesCash - sortedGames.costs)
            ),
        }));
      sortedGames = company.gameLog.map((game) => {
        return game.topic.name;
      });
      if ((mostProfitableGame = getMostUsedValues(sortedGames))) {
        ((mostUsedTopic = mostProfitableGame[0]), (mostProfitableGame = mostProfitableGame.join(", ")));
        rows.push({
          label: "Most used topic ({0}): {1}".localize().format(
            mostProfitableGame,
            sortedGames.count(function (topicName) {
              return topicName == mostUsedTopic;
            })
          ),
        });
      }
      sortedGames = company.gameLog.map((game) => {
        return game.genre.name;
      });
      if ((mostProfitableGame = getMostUsedValues(sortedGames))) {
        ((mostUsedGenre = mostProfitableGame[0]), (mostProfitableGame = mostProfitableGame.join(" ,")));
        rows.push({
          label: "Most used genre ({0}): {1}".localize().format(
            mostProfitableGame,
            sortedGames.count(function (genreName) {
              return genreName == mostUsedGenre;
            })
          ),
        });
      }
      rows.push({
        label: "Researched topics: {0}".localize().format(company.topics.length),
        value: 100 * company.topics.length,
      });
      sortedGames = company.researchCompleted.count();
      rows.push({
        label: "Total research completed: {0}".localize().format(sortedGames),
        value: 100 * sortedGames,
      });
      sortedGames = scoredGames.sum(function (game) {
        return game.designPoints;
      });
      rows.push({
        label: "Design points generated: {0}".localize().format(sortedGames),
        value: 10 * sortedGames,
      });
      sortedGames = scoredGames.sum(function (game) {
        return game.technologyPoints;
      });
      rows.push({
        label: "Technology points generated: {0}".localize().format(sortedGames),
        value: 10 * sortedGames,
      });
      sortedGames = smallGames.sum(function (game) {
        return (
          (game.score / 10) *
          1e3 *
          GameGenre.getGenreWeighting(game.topic.genreWeightings, game.genre, game.secondGenre)
        );
      });
      rows.push({
        label: "Small games: {0}".localize().format(smallGames.count()),
        value: sortedGames,
      });
      sortedGames = mediumGames.sum(function (game) {
        return (
          5e3 *
          game.score *
          GameGenre.getGenreWeighting(game.topic.genreWeightings, game.genre, game.secondGenre)
        );
      });
      rows.push({
        label: "Medium games: {0}".localize().format(mediumGames.count()),
        value: sortedGames,
      });
      sortedGames = largeGames.sum(function (game) {
        return (
          1e4 *
          game.score *
          GameGenre.getGenreWeighting(game.topic.genreWeightings, game.genre, game.secondGenre)
        );
      });
      rows.push({
        label: "Large games: {0}".localize().format(largeGames.count()),
        value: sortedGames,
      });
      sortedGames = aaaGames.sum(function (game) {
        return (
          5e4 *
          game.score *
          GameGenre.getGenreWeighting(game.topic.genreWeightings, game.genre, game.secondGenre)
        );
      });
      rows.push({ label: "AAA games: {0}".localize().format(aaaGames.count()), value: sortedGames });
      sortedGames = scoredGames.count(function (game) {
        return 7.6 < game.score && 9 > game.score;
      });
      rows.push({ label: "Good games: {0}".localize().format(sortedGames), value: 1e5 * sortedGames });
      sortedGames = scoredGames.count(function (game) {
        return 9 <= game.score;
      });
      rows.push({ label: "Top hits: {0}".localize().format(sortedGames), value: 2e6 * sortedGames });
      sortedGames = scoredGames.count(function (game) {
        return game.flags.royaltyRate;
      });
      rows.push({
        label: "Publishers used: {0}".localize().format(sortedGames),
        value: 1e3 * sortedGames,
      });
      sortedGames = scoredGames.length - sortedGames;
      rows.push({
        label: "Self-published games: {0}".localize().format(sortedGames),
        value: 5e3 * sortedGames,
      });
      if ((smallGames = company.getBestSeller()))
        ((sortedGames = 1e6 * smallGames.score),
          rows.push({
            label: "Best seller: {0} ({1} units)"
              .localize()
              .format(smallGames.title, UI.getShortNumberString(smallGames.unitsSold)),
            value: sortedGames,
          }));
      rows.push({
        label: "Fans: {0}".localize().format(UI.getShortNumberString(company.fans)),
        value: 4 * company.fans,
      });
      rows.push({
        label: "Cash: {0}".localize().format(UI.getShortNumberString(company.cash)),
        value: (0.01 * company.cash).clamp(0, 5555555),
      });
      company = company.licencedPlatforms.filter((platform) => {
        return platform.isCustom;
      });
      sortedGames = company.sum(function (platform) {
        return 1e6 * platform.successFactor;
      });
      rows.push({
        label: "Custom consoles: {0}".localize().format(company.length),
        value: sortedGames,
      });
      return rows;
    }));
  ((getMostUsedValues = function (values) {
    let uniqueValues, valueIndex, countsByIndex, maxCount;

    for (uniqueValues = [], valueIndex = 0; valueIndex < values.length; valueIndex++)
      -1 == uniqueValues.indexOf(values[valueIndex]) && uniqueValues.push(values[valueIndex]);
    for (
      countsByIndex = {}, maxCount = 0, valueIndex = 0;
      valueIndex < uniqueValues.length;
      valueIndex++
    ) {
      let count = values.count(function (value) {
        return value == uniqueValues[valueIndex];
      });
      countsByIndex[valueIndex] = count;
      count > maxCount && (maxCount = count);
    }
    return 1 >= maxCount
      ? null
      : uniqueValues.filter((value) => {
          return countsByIndex[uniqueValues.indexOf(value)] == maxCount;
        });
  }),
    (populateEndStatistics = function (dialog) {
      let bestGame, sortedProfitGames, mostProfitableGame, mostUsedTopic, mostUsedGenre;

      dialog = dialog.find(".gameEndStatisticsContainer");
      let company = GameManager.company,
        stats = [];
      stats.push({ name: "Cash".localize(), value: UI.getShortNumberString(company.cash) });
      stats.push({ name: "Total fans".localize(), value: company.fans });
      stats.push({
        name: "Total game releases".localize(),
        value: UI.getShortNumberString(company.gameLog.length),
      });
      if (0 < company.gameLog.length) {
        stats.push({
          name: "Total unit sales".localize(),
          value: UI.getShortNumberString(
            company.gameLog.sum(function (game) {
              return game.unitsSold;
            })
          ),
        });
        stats.push({
          name: "Total design points generated".localize(),
          value: UI.getShortNumberString(
            company.gameLog.sum(function (game) {
              return game.designPoints;
            })
          ),
        });
        stats.push({
          name: "Total technology points generated".localize(),
          value: UI.getShortNumberString(
            company.gameLog.sum(function (game) {
              return game.technologyPoints;
            })
          ),
        });
        stats.push({
          name: "Total research completed".localize(),
          value: company.researchCompleted.length,
        });
        bestGame = company.gameLog
          .slice()
          .sort((leftGame, rightGame) => {
            return rightGame.unitsSold - leftGame.unitsSold;
          })
          .first();
        stats.push({
          name: "Most sales ({0})".localize().format(bestGame.title),
          value: UI.getShortNumberString(bestGame.unitsSold),
        });
        bestGame = company.gameLog
          .slice()
          .sort((leftGame, rightGame) => {
            return rightGame.fansChanged - leftGame.fansChanged;
          })
          .first();
        stats.push({
          name: "Most fans ({0})".localize().format(bestGame.title),
          value: UI.getShortNumberString(bestGame.fansChanged),
        });
        bestGame = company.gameLog
          .slice()
          .sort((leftGame, rightGame) => {
            return rightGame.costs - leftGame.costs;
          })
          .first();
        stats.push({
          name: "Most expensive ({0})".localize().format(bestGame.title),
          value: UI.getShortNumberString(bestGame.costs),
        });
        ((sortedProfitGames = company.gameLog.slice().sort((leftGame, rightGame) => {
          return (
            rightGame.totalSalesCash - rightGame.costs - (leftGame.totalSalesCash - leftGame.costs)
          );
        })),
          (mostProfitableGame = sortedProfitGames.first()));
        stats.push({
          name: "Most profitable ({0})".localize().format(mostProfitableGame.title),
          value: UI.getShortNumberString(mostProfitableGame.totalSalesCash - mostProfitableGame.costs),
        });
        1 < sortedProfitGames.length &&
          ((sortedProfitGames = sortedProfitGames.last()),
          stats.push({
            name: "Least profitable ({0})".localize().format(sortedProfitGames.title),
            value: UI.getShortNumberString(sortedProfitGames.totalSalesCash - sortedProfitGames.costs),
          }));
        sortedProfitGames = company.gameLog.map((game) => {
          return game.topic.name;
        });
        if ((mostProfitableGame = getMostUsedValues(sortedProfitGames))) {
          ((mostUsedTopic = mostProfitableGame[0]),
            (mostProfitableGame = mostProfitableGame.join(", ")));
          stats.push({
            name: "Most used topic ({0})".localize().format(mostProfitableGame),
            value: sortedProfitGames.count(function (topicName) {
              return topicName == mostUsedTopic;
            }),
          });
        }
        company = company.gameLog.map((game) => {
          return game.genre.name;
        });
        if ((sortedProfitGames = getMostUsedValues(company))) {
          ((mostUsedGenre = sortedProfitGames[0]), (mostProfitableGame = sortedProfitGames.join(" ,")));
          stats.push({
            name: "Most used genre ({0})".localize().format(mostProfitableGame),
            value: company.count(function (genreName) {
              return genreName == mostUsedGenre;
            }),
          });
        }
      }
      dialog.empty();
      company = $("#gameEndStatisticItem");
      for (bestGame = 0; bestGame < stats.length; bestGame++) {
        let stat = stats[bestGame],
          statElement = company.clone();
        statElement.removeAttr("id");
        statElement.text("{0}: {1}".format(stat.name, stat.value));
        dialog.append(statElement);
      }
    }));
})();
