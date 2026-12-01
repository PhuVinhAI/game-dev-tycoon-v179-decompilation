$(function() {
  $("#resources .dialogNextButton").addClass("btn-tm-action");

  var pickTopicButton = $("#gameDefinitionContentTemplate .pickTopicButton");
  var pickGenreButton = $("#pickGenreButton");
  var pickSecondGenreButton = $("#pickSecondGenreButton");
  var mmoGenreButton = $("#gameDefinitionContentTemplate .gameGenreMMO");

  var topicGenrePanel = $(
    ('<div id="tm-topic-genre" class="tm-header-panel tm-topic-genre">' +
    '<div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>')
      .format("Topic and Genre".localize())
  );
  var topicGenreBody = topicGenrePanel.find(".tm-header-panel-body");

  pickTopicButton.addClass("btn-tm-action btn-tm-action-light");
  pickGenreButton.addClass("btn-tm-action btn-tm-action-light");
  pickSecondGenreButton.addClass("btn-tm-action btn-tm-action-light");
  mmoGenreButton.addClass("btn-tm-action btn-tm-action-light");
  $("#targetRating").after(topicGenrePanel);
  pickTopicButton.appendTo(topicGenreBody);
  pickGenreButton.appendTo(topicGenreBody);
  pickSecondGenreButton.appendTo(topicGenreBody);
  mmoGenreButton.appendTo(topicGenreBody);

  var pickPlatformButton = $("#gameDefinitionContentTemplate .pickPlatformButton");
  var platformPanel = $(
    ('<div class="tm-header-panel"><div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>')
      .format("Platforms".localize())
  );
  var platformBody = platformPanel.find(".tm-header-panel-body");
  pickPlatformButton.addClass("btn-tm-action btn-tm-action-light");
  $("#tm-topic-genre").after(platformPanel);
  pickPlatformButton.appendTo(platformBody);

  var ratingButtons = $("#targetRating .rating");
  var ratingPanel = $(
    ('<div class="tm-header-panel"><div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>')
      .format("Rating".localize())
  );
  var ratingBody = ratingPanel.find(".tm-header-panel-body");
  ratingButtons.filter(".ratingY").addClass("tm-icon tm-icon-fullbleed tm-icon-young").text("Young".localize());
  ratingButtons.filter(".ratingE").addClass("tm-icon tm-icon-fullbleed tm-icon-everyone").text("Everyone".localize());
  ratingButtons.filter(".ratingM").addClass("tm-icon tm-icon-fullbleed tm-icon-mature").text("Mature".localize());
  ratingButtons.addClass("btn-tm-action btn-tm-action-light");
  $("#targetRating").html(ratingPanel);
  ratingButtons.appendTo(ratingBody);

  var pickEngineButton = $(".pickEngineButtonWrapper .pickEngineButton");
  var enginePanel = $(
    ('<div class="tm-header-panel"><div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>')
      .format("Choose Engine".localize())
  );
  var engineBody = enginePanel.find(".tm-header-panel-body");
  pickEngineButton.addClass("btn-tm-action btn-tm-action-light");
  $(".pickEngineButtonWrapper").html(enginePanel);
  pickEngineButton.appendTo(engineBody);

  var gameSizeButtons = $("#gameSizeGroup .gameSizeButton");
  var gameSizePanel = $(
    ('<div class="tm-header-panel"><div class="tm-header-panel-title">{0}:</div><div class="tm-header-panel-body"></div></div>')
      .format("Game Size".localize())
  );
  var gameSizeBody = gameSizePanel.find(".tm-header-panel-body");
  gameSizeButtons.filter(".gameSizeSmall").addClass("tm-icon tm-icon-small");
  gameSizeButtons.filter(".gameSizeMedium").addClass("tm-icon tm-icon-medium");
  gameSizeButtons.filter(".gameSizeLarge").addClass("tm-icon tm-icon-large");
  gameSizeButtons.filter(".gameSizeAAA").addClass("tm-icon tm-icon-star");
  gameSizeButtons.addClass("btn-tm-action btn-tm-action-light");
  $("#gameSizeGroup").html(gameSizePanel);
  gameSizeButtons.appendTo(gameSizeBody);

  var basePickTopicClick = UI.pickTopicClick;

  function decorateGenrePicker() {
    var cards = $(".simplemodal-data .selectionOverlayContainer .pickTopicListButton").not(".tm-btn-genre").get();
    if (!cards.length) return;
    cards.sort(function(a, b) {
      return parseInt(a.style.top, 10) - parseInt(b.style.top, 10) ||
        parseInt(a.style.left, 10) - parseInt(b.style.left, 10)
    });
    var buttons = $(cards).addClass("tm-btn-genre");
    var grid = $('<div class="tm-genre-grid"></div>').toggleClass("tm-genre-grid-short", cards.length <= 6)
      .insertBefore(buttons.first());
    grid.append(buttons);

    var lastGenre = null;
    if (GameManager.company.gameLog.length > 0) {
      lastGenre = GameManager.company.gameLog[GameManager.company.gameLog.length - 1].genre;
      if (lastGenre) grid.before($('<div class="tm-genre-last-used"></div>')
        .text("Last Genre Used".localize() + ": ")
        .append($('<span class="tm-genre-last-used-value"></span>').text(lastGenre.name)));
    }

    buttons.each(function() {
      var button = $(this);
      var icon = button.find(".topicIcon");
      var genreName = button.find(".topicButtonText").text();
      var genre = GameGenre.getAll().first(function(candidate) { return candidate.name === genreName; });
      if (!genre) return;
      var genreId = genre.id.toLowerCase();
      if (/^(action|adventure|rpg|simulation|strategy|casual)$/i.test(genreId)) {
        icon.attr("src", MOD_DIR + "Img/Genres/genre_icon_" + genreId + ".png");
      } else {
        icon.attr("src", MOD_DIR + "Img/Genres/expanded-genres.svg#" + genreId).addClass("tm-expanded-genre-icon");
      }

      if (lastGenre != null && genreId == lastGenre.id.toLowerCase()) {
        button.addClass("tm-btn-genre-last-used");
      }

      var usageCount = GameManager.company.gameLog
        .filter(function(game) { return game.genre && game.genre.id.toLowerCase() == genreId })
        .sum(function() { return 1 });
      button.append('<div class="tm-topic-uses">' + usageCount + "</div>");
    });
  }

  UI.pickTopicClick = function() {
    basePickTopicClick.apply(UI, arguments);
    $(".pickTopicListButton").addClass("tm-btn-topic");
    $(".pickTopicListButton .topicIcon").each(function() {
      var icon = $(this);
      var iconSrc = icon.attr("src");
      if (!iconSrc) return;
      var topicIndex = iconSrc.lastIndexOf("icon_topic_");
      var topicFile = topicIndex != -1 ? iconSrc.substr(topicIndex + "icon_topic_".length) : "generic.png";


      var topicButton = icon.closest(".pickTopicListButton");
      var topicName = topicButton.find(".topicButtonText").text().trim();
      if (topicName != "?") {
        var usageCount = GameManager.company.gameLog
          .filter(function(game) { return game.topic.name == topicName })
          .sum(function() { return 1 });
        topicButton.append('<div class="tm-topic-uses">' + usageCount + "</div>");
      } else {
        topicButton.addClass("tm-topic-locked");
      }

      icon.one("error", function() {
        icon.attr("src", MOD_DIR + "Img/topics/generic.png");
      }).attr("src", MOD_DIR + "Img/topics/" + topicFile);
    });
    setTimeout(function() {}, 100);
  };

  tagMod.patch(UI, "_selectTopic", function() {
    var topicButton = $(".simplemodal-data").find(".pickTopicButton");
    topicButton.get(0).innerText = topicButton.get(0).innerText.trim();
  });

  tagMod.patch(UI, "pickGenreClick", decorateGenrePicker);
  tagMod.patch(UI, "pickSecondGenreClick", decorateGenrePicker);

  var basePickPlatformClick = UI.pickPlatformClick;

  UI.pickPlatformClick = function() {
    basePickPlatformClick.apply(UI, arguments);

    var availablePlatforms = Platforms.getPlatformsOnMarket(GameManager.company);
    $(".platformButton").find(".cost, .licenseCost, .marketShare, .audienceHints, .genreHints").remove();

    $(".platformButton").each(function() {
      var platformButton = $(this);
      var platform = availablePlatforms.find(function(candidate) {
        return candidate.name == platformButton.find(".platformTitle").text().trim();
      });

      if (platform == null) {
        return;
      }

      var platformImage = platformButton.find(".platformButtonImage").attr("src");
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

      var marketShare = Platforms.getTotalMarketSizePercent(platform, GameManager.company);
      var marketRank = 1;
      for (var platformIndex = 0; platformIndex < availablePlatforms.length; platformIndex++) {
        if (Platforms.getTotalMarketSizePercent(availablePlatforms[platformIndex], GameManager.company) > marketShare) {
          marketRank++;
        }
      }

      var rankLabel = marketRank + "th";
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

      platformButton.find(".tm-platform-item").append(
        Knowledge.getPlatformAudienceHintHtml(GameManager.company, platform)
      );

      function appendPlatformStat(containerSelector, statClass, label, value, valueClass, iconName) {
        if (valueClass == null) {
          valueClass = "";
        }
        var iconClass = iconName == null ? "" : "tm-icon tm-icon-" + iconName;
        platformButton.find(containerSelector).append(
          '<div class="tm-platform-stats-item tm-platform-stats-' + statClass + " " + iconClass +
          '"><div class="tm-platform-stats-label">' + label +
          '</div><div class="tm-platform-stats-value ' + valueClass + '">' + value + "</div></div>"
        );
      }
    });

    $(".removePlatformButton").addClass("btn-tm-action btn-tm-action-danger");
  };

  tagMod.patch(UI, "_updateGameDefinitionNextButtonEnabled", function() {
    var comboHint = $(".gameDefinitionContent .comboHint");
    var hintText = comboHint.text().toLowerCase();
    comboHint.removeClass("red green");

    if (hintText.indexOf("great".localize()) != -1 || hintText.indexOf("good".localize()) != -1) {
      comboHint.addClass("green");
    } else if (hintText.indexOf("bad".localize()) != -1 || hintText.indexOf("terrible".localize()) != -1) {
      comboHint.addClass("red");
    }
  });

  tagMod.patch(UI, "showGameDefinition", function() {
    $("#gameDefinition #gameTitle").after("<hr>");
    $("#gameDefinition .dialogNextButton")[0].addEventListener("click", function() {
      setTimeout(function() {
        tagMod.convertSelectList($("#gameDefinition .dialogScreen2 .featureSelectionContainer"));
      }, 0);
    }, true);
  });

  tagMod.patch(UI, "_updateGameDefinitionCost", function() {
    var costLabel = $("#gameDefinition .windowCostLabel");
    var costValue = costLabel.text().trim().substr("Cost: {0}".localize().format("").length);
    costLabel.html("Cost: {0}".localize().format('<span class="tm-cr">' + costValue + "</span>"));
  });

  tagMod.patch(UI, "_updatePickPlatformButtonStates", function() {
    $("#gameDefinitionContentTemplate .pickPlatformButton").each(function() {
      var button = $(this);
      var platformName = button.text().trim();
      var licensedPlatform = GameManager.company.licencedPlatforms.slice().reverse().find(function(platform) {
        return platform.name == platformName;
      });

      if (licensedPlatform != null) {
        button.prepend(
          '<img src="' + Platforms.getPlatformImage(licensedPlatform, GameManager.company.currentWeek) + '" />'
        );
      }
    });
  });
});
