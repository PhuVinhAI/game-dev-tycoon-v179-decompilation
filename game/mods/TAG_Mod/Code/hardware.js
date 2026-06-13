$(function() {
  tagMod.getAvailableConsoleImages = function() {
    var images = [];
    for (var generation = 1; generation < 5; generation++) {
      if (!GameManager.company.flags["console" + generation + "Used"]) {
        if (generation === 4) {
          images = images.concat([
            "CustomPlatform" + generation + "V1.png",
            "CustomPlatform" + generation + "V2.png"
          ]);
        } else {
          images = images.concat([
            "CustomPlatform" + generation + "V1.png",
            "CustomPlatform" + generation + "V2.png",
            "CustomPlatform" + generation + "V3.png"
          ]);
        }
      }
      if (images.length === 6) {
        break;
      }
    }

    if (images.length !== 0) {
      return images;
    }

    for (generation = 1; generation < 5; generation++) {
      GameManager.company.flags["console" + generation + "Used"] = void 0;
    }
    return tagMod.getAvailableConsoleImages();
  };

  tagMod.patch(UI, "showDevelopConsoleMenu", function() {
    var consoleVariants = tagMod.getAvailableConsoleImages();
    for (var variantIndex = 0; variantIndex < consoleVariants.length; variantIndex++) {
      consoleVariants[variantIndex] = {
        name: "Variation {0}".localize().format(variantIndex + 1),
        img: consoleVariants[variantIndex]
      };
    }

    function updateConsoleCostLabel() {
      var costLabel = $("#createConsoleMenu .windowCostLabel");
      var costValue = costLabel.text().trim().substr("Cost: {0}".localize().format("").length);
      costLabel.html("Cost: {0}".localize().format('<span class="tm-cr">' + costValue + "</span>"));
    }

    tagMod.setupSingleContainerListDisplay(
      $("#createConsoleMenu .consoleSliderContainer"),
      consoleVariants,
      function(variant) {
        var variantPanel = $('<div class="tm-console-variant-content rsActiveSlide"><img class="tm-console-img" /></div>');
        variantPanel.find(".tm-console-img").attr("src", "images/platforms/superb/" + variant.img);
        return variantPanel;
      }
    );

    $("#createConsoleMenu .dialogNextButton")[0].addEventListener("click", function() {
      setTimeout(function() {
        tagMod.convertSelectList($("#createConsoleMenu .dialogScreen2 .featureSelectionContainer"));
      }, 0);
    }, true);

    $("#createConsoleMenu").on("click", updateConsoleCostLabel);
    $("#createConsoleMenu .budgetSlider").on("slide", function() {
      setTimeout(updateConsoleCostLabel, 0);
    });
    updateConsoleCostLabel();
  });

  tagMod.patch(GameManager, "finishCustomConsole", function(consoleDefinition) {
    if (consoleDefinition.id !== "custom console") {
      return;
    }

    var modData = TechTycoon.getDataStore("TAGMod").data;
    var latestConsole = GameManager.company.licencedPlatforms[GameManager.company.licencedPlatforms.length - 1];
    var featureIds = consoleDefinition.features;
    var featureDefinitions = featureIds.map(function(featureId) {
      return General.getAvailableFeaturesForConsole().find(function(feature) {
        return feature.id == featureId;
      });
    });

    if (modData.consoles == null) {
      modData.consoles = {};
    }

    modData.consoles[latestConsole.id] = {
      features: featureIds,
      featureCost: featureDefinitions.sum(function(feature) {
        return 100 * Research.getEngineCost(feature);
      })
    };
  });
});
