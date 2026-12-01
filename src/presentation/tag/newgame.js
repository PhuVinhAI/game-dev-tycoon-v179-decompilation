import { MOD_DIR, tagMod } from "./state.js";

export function installNewGame() {
  $("#resources .dialogNextButton").addClass("btn-tm-action");

  const pickTopicButton = $("#gameDefinitionContentTemplate .pickTopicButton");
  const pickGenreButton = $("#pickGenreButton");
  const pickSecondGenreButton = $("#pickSecondGenreButton");
  const mmoGenreButton = $("#gameDefinitionContentTemplate .gameGenreMMO");

  const topicGenrePanel = $(
    (
      '<div id="tm-topic-genre" class="tm-header-panel tm-topic-genre">' +
      '<div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>'
    ).format("Topic and Genre".localize())
  );
  const topicGenreBody = topicGenrePanel.find(".tm-header-panel-body");

  pickTopicButton.addClass("btn-tm-action btn-tm-action-light");
  pickGenreButton.addClass("btn-tm-action btn-tm-action-light");
  pickSecondGenreButton.addClass("btn-tm-action btn-tm-action-light");
  mmoGenreButton.addClass("btn-tm-action btn-tm-action-light");
  $("#targetRating").after(topicGenrePanel);
  pickTopicButton.appendTo(topicGenreBody);
  pickGenreButton.appendTo(topicGenreBody);
  pickSecondGenreButton.appendTo(topicGenreBody);
  mmoGenreButton.appendTo(topicGenreBody);

  const pickPlatformButton = $("#gameDefinitionContentTemplate .pickPlatformButton");
  const platformPanel = $(
    '<div class="tm-header-panel"><div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>'.format(
      "Platforms".localize()
    )
  );
  const platformBody = platformPanel.find(".tm-header-panel-body");
  pickPlatformButton.addClass("btn-tm-action btn-tm-action-light");
  $("#tm-topic-genre").after(platformPanel);
  pickPlatformButton.appendTo(platformBody);

  const ratingButtons = $("#targetRating .rating");
  const ratingPanel = $(
    '<div class="tm-header-panel"><div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>'.format(
      "Rating".localize()
    )
  );
  const ratingBody = ratingPanel.find(".tm-header-panel-body");
  ratingButtons
    .filter(".ratingY")
    .addClass("tm-icon tm-icon-fullbleed tm-icon-young")
    .text("Young".localize());
  ratingButtons
    .filter(".ratingE")
    .addClass("tm-icon tm-icon-fullbleed tm-icon-everyone")
    .text("Everyone".localize());
  ratingButtons
    .filter(".ratingM")
    .addClass("tm-icon tm-icon-fullbleed tm-icon-mature")
    .text("Mature".localize());
  ratingButtons.addClass("btn-tm-action btn-tm-action-light");
  $("#targetRating").html(ratingPanel);
  ratingButtons.appendTo(ratingBody);

  const pickEngineButton = $(".pickEngineButtonWrapper .pickEngineButton");
  const enginePanel = $(
    '<div class="tm-header-panel"><div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>'.format(
      "Choose Engine".localize()
    )
  );
  const engineBody = enginePanel.find(".tm-header-panel-body");
  pickEngineButton.addClass("btn-tm-action btn-tm-action-light");
  $(".pickEngineButtonWrapper").html(enginePanel);
  pickEngineButton.appendTo(engineBody);

  const gameSizeButtons = $("#gameSizeGroup .gameSizeButton");
  const gameSizePanel = $(
    '<div class="tm-header-panel"><div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>'.format(
      "Game Size".localize()
    )
  );
  const gameSizeBody = gameSizePanel.find(".tm-header-panel-body");
  gameSizeButtons.filter(".gameSizeSmall").addClass("tm-icon tm-icon-small");
  gameSizeButtons.filter(".gameSizeMedium").addClass("tm-icon tm-icon-medium");
  gameSizeButtons.filter(".gameSizeLarge").addClass("tm-icon tm-icon-large");
  gameSizeButtons.filter(".gameSizeAAA").addClass("tm-icon tm-icon-star");
  gameSizeButtons.addClass("btn-tm-action btn-tm-action-light");
  $("#gameSizeGroup").html(gameSizePanel);
  gameSizeButtons.appendTo(gameSizeBody);

  const basePickTopicClick = UI.pickTopicClick;

  function decorateGenrePicker() {
    const cards = $(".simplemodal-data .selectionOverlayContainer .pickTopicListButton")
      .not(".tm-btn-genre")
      .get();
    if (!cards.length) return;
    cards.sort((a, b) => {
      return (
        parseInt(a.style.top, 10) - parseInt(b.style.top, 10) ||
        parseInt(a.style.left, 10) - parseInt(b.style.left, 10)
      );
    });
    const buttons = $(cards).addClass("tm-btn-genre");
    const grid = $('<div class="tm-genre-grid"></div>')
      .toggleClass("tm-genre-grid-short", cards.length <= 6)
      .insertBefore(buttons.first());
    grid.append(buttons);

    let lastGenre = null;
    if (GameManager.company.gameLog.length > 0) {
      lastGenre = GameManager.company.gameLog[GameManager.company.gameLog.length - 1].genre;
      if (lastGenre)
        grid.before(
          $('<div class="tm-genre-last-used"></div>')
            .text("Last Genre Used".localize() + ": ")
            .append($('<span class="tm-genre-last-used-value"></span>').text(lastGenre.name))
        );
    }

    buttons.each(function () {
      const button = $(this);
      const icon = button.find(".topicIcon");
      const genreName = button.find(".topicButtonText").text();
      const genre = GameGenre.getAll().first(function (candidate) {
        return candidate.name === genreName;
      });
      if (!genre) return;
      const genreId = genre.id.toLowerCase();
      if (/^(action|adventure|rpg|simulation|strategy|casual)$/i.test(genreId)) {
        icon.attr("src", MOD_DIR + "Img/Genres/genre_icon_" + genreId + ".png");
      } else {
        icon
          .attr("src", MOD_DIR + "Img/Genres/expanded-genres.svg#" + genreId)
          .addClass("tm-expanded-genre-icon");
      }

      if (lastGenre != null && genreId == lastGenre.id.toLowerCase()) {
        button.addClass("tm-btn-genre-last-used");
      }

      const usageCount = GameManager.company.gameLog
        .filter((game) => {
          return game.genre && game.genre.id.toLowerCase() == genreId;
        })
        .sum(function () {
          return 1;
        });
      button.append('<div class="tm-topic-uses">' + usageCount + "</div>");
    });
  }

  UI.pickTopicClick = function () {
    basePickTopicClick.apply(UI, arguments);
    $(".pickTopicListButton").addClass("tm-btn-topic");
    $(".pickTopicListButton .topicIcon").each(function () {
      const icon = $(this);
      const iconSrc = icon.attr("src");
      if (!iconSrc) return;
      const topicIndex = iconSrc.lastIndexOf("icon_topic_");
      const topicFile =
        topicIndex != -1 ? iconSrc.substr(topicIndex + "icon_topic_".length) : "generic.png";

      const topicButton = icon.closest(".pickTopicListButton");
      const topicName = topicButton.find(".topicButtonText").text().trim();
      if (topicName != "?") {
        const usageCount = GameManager.company.gameLog
          .filter((game) => {
            return game.topic.name == topicName;
          })
          .sum(function () {
            return 1;
          });
        topicButton.append('<div class="tm-topic-uses">' + usageCount + "</div>");
      } else {
        topicButton.addClass("tm-topic-locked");
      }

      icon
        .one("error", function () {
          icon.attr("src", MOD_DIR + "Img/topics/generic.png");
        })
        .attr("src", MOD_DIR + "Img/topics/" + topicFile);
    });
    setTimeout(function () {}, 100);
  };

  tagMod.patch(UI, "_selectTopic", function () {
    const topicButton = $(".simplemodal-data").find(".pickTopicButton");
    topicButton.get(0).innerText = topicButton.get(0).innerText.trim();
  });

  tagMod.patch(UI, "pickGenreClick", decorateGenrePicker);
  tagMod.patch(UI, "pickSecondGenreClick", decorateGenrePicker);

  const basePickPlatformClick = UI.pickPlatformClick;

  UI.pickPlatformClick = function () {
    basePickPlatformClick.apply(UI, arguments);

    const availablePlatforms = Platforms.getPlatformsOnMarket(GameManager.company);
    $(".platformButton")
      .find(".cost, .licenseCost, .marketShare, .audienceHints, .genreHints")
      .remove();

    $(".platformButton").each(function () {
      const platformButton = $(this);
      const platform = availablePlatforms.find((candidate) => {
        return candidate.name == platformButton.find(".platformTitle").text().trim();
      });

      if (platform == null) {
        return;
      }

      const platformImage = platformButton.find(".platformButtonImage").attr("src");
      platformButton.find(".platformTitle, .platformButtonImage").remove();
      platformButton.append(
        '<div class="tm-platform-item"><div class="tm-platform-item-left"><img class="tm-platform-img" src="' +
          platformImage +
          '" /></div><div class="tm-platform-item-right"><div class="tm-platform-title tm-icon tm-icon-console platformTitle">' +
          platform.name +
          '</div><div class="tm-platform-stats"><div class="tm-platform-stats-top"></div><div class="tm-platform-stats-bottom"></div></div></div></div>'
      );

      appendPlatformStat(
        ".tm-platform-stats-top",
        "dev-cost",
        "{0}:".format("Dev Cost".localize()),
        UI.getShortNumberString(platform.developmentCosts),
        "red",
        "hammer"
      );

      const marketShare = Platforms.getTotalMarketSizePercent(platform, GameManager.company);
      let marketRank = 1;
      for (let platformIndex = 0; platformIndex < availablePlatforms.length; platformIndex++) {
        if (
          Platforms.getTotalMarketSizePercent(availablePlatforms[platformIndex], GameManager.company) >
          marketShare
        ) {
          marketRank++;
        }
      }

      let rankLabel = marketRank + "th";
      switch (marketRank) {
        case 1:
          rankLabel = "1st";
          break;
        case 2:
          rankLabel = "2nd";
          break;
        case 3:
          rankLabel = "3rd";
          break;
      }

      appendPlatformStat(
        ".tm-platform-stats-top",
        "market-share",
        "{0}:".format("Market Share".localize()),
        UI.getPercentNumberString(marketShare) + " " + rankLabel,
        null,
        "pie-chart"
      );

      if (GameManager.company.licencedPlatforms.indexOf(platform) == -1) {
        appendPlatformStat(
          ".tm-platform-item-left",
          "license-cost",
          "{0}:".format("License Cost".localize()),
          UI.getShortNumberString(platform.licencePrize),
          "red",
          "double-dollars"
        );
      }

      appendPlatformStat(
        ".tm-platform-stats-bottom",
        "genre-match",
        "{0}:".format("Genre Match".localize()),
        Knowledge.getPlatformGenreHintHtml(GameManager.company, platform),
        null,
        "game-controller"
      );

      platformButton
        .find(".tm-platform-item")
        .append(Knowledge.getPlatformAudienceHintHtml(GameManager.company, platform));

      function appendPlatformStat(containerSelector, statClass, label, value, valueClass, iconName) {
        if (valueClass == null) {
          valueClass = "";
        }
        const iconClass = iconName == null ? "" : "tm-icon tm-icon-" + iconName;
        platformButton
          .find(containerSelector)
          .append(
            '<div class="tm-platform-stats-item tm-platform-stats-' +
              statClass +
              " " +
              iconClass +
              '"><div class="tm-platform-stats-label">' +
              label +
              '</div><div class="tm-platform-stats-value ' +
              valueClass +
              '">' +
              value +
              "</div></div>"
          );
      }
    });

    $(".removePlatformButton").addClass("btn-tm-action btn-tm-action-danger");
  };

  tagMod.patch(UI, "_updateGameDefinitionNextButtonEnabled", function () {
    const comboHint = $(".gameDefinitionContent .comboHint");
    const hintText = comboHint.text().toLowerCase();
    comboHint.removeClass("red green");

    if (hintText.indexOf("great".localize()) != -1 || hintText.indexOf("good".localize()) != -1) {
      comboHint.addClass("green");
    } else if (
      hintText.indexOf("bad".localize()) != -1 ||
      hintText.indexOf("terrible".localize()) != -1
    ) {
      comboHint.addClass("red");
    }
  });

  tagMod.patch(UI, "showGameDefinition", function () {
    $("#gameDefinition #gameTitle").after("<hr>");
    $("#gameDefinition .dialogNextButton")[0].addEventListener(
      "click",
      function () {
        setTimeout(function () {
          tagMod.convertSelectList($("#gameDefinition .dialogScreen2 .featureSelectionContainer"));
        }, 0);
      },
      true
    );
  });

  tagMod.patch(UI, "_updateGameDefinitionCost", function () {
    const costLabel = $("#gameDefinition .windowCostLabel");
    const costValue = costLabel.text().trim().substr("Cost: {0}".localize().format("").length);
    costLabel.html("Cost: {0}".localize().format('<span class="tm-cr">' + costValue + "</span>"));
  });

  tagMod.patch(UI, "_updatePickPlatformButtonStates", function () {
    $("#gameDefinitionContentTemplate .pickPlatformButton").each(function () {
      const button = $(this);
      const platformName = button.text().trim();
      const licensedPlatform = GameManager.company.licencedPlatforms
        .slice()
        .reverse()
        .find((platform) => {
          return platform.name == platformName;
        });

      if (licensedPlatform != null) {
        button.prepend(
          '<img src="' +
            Platforms.getPlatformImage(licensedPlatform, GameManager.company.currentWeek) +
            '" />'
        );
      }
    });
  });
}
