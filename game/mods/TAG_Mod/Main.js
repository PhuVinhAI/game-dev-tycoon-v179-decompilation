var tagMod = {};
var mod = null;

for (var modIndex = 0; modIndex < ModSupport.availableMods.length; modIndex++) {
  var availableMod = ModSupport.availableMods[modIndex];
  if (availableMod.id == "TAGMod") {
    mod = availableMod;
    window.MOD_DIR = "file://" + mod.folder + "/";
    break;
  }
}

(function() {
  function loadModScript(relativePath) {
    return new Promise(function(resolve, reject) {
      TechTycoon.loadJs(["{0}/{1}".format(mod.folder, relativePath)], function() {
        resolve();
      }, function() {
        alert("TAG Mod: Failed to load '" + relativePath + "'");
        console.log("TAG Mod: '" + relativePath + "' has failed to load");
        reject();
      });
    });
  }

  function appendTagStylesheets() {
    var stylesheets = [
      "css/open-sans.css",
      "css/roboto.css",
      "css/buttons.css",
      "css/general.css",
      "css/mainmenu.css",
      "css/scrollbar.css",
      "css/forms.css",
      "css/list.css",
      "css/contextmenu.css",
      "css/points.css",
      "css/modals.css",
      "css/icons.css",
      "css/hud.css",
      "css/staff.css",
      "css/newgame.css",
      "css/gamedevelopment.css",
      "css/gamerelease.css",
      "css/gamereviews.css",
      "css/notifications.css",
      "css/research.css",
      "css/gamehistory.css",
      "css/infostats.css",
      "css/createengine.css",
      "css/training.css",
      "css/marketing.css",
      "css/contracts.css",
      "css/companysetup.css",
      "css/saveload.css",
      "css/hardware.css"
    ];

    var html = "";
    for (var styleIndex = 0; styleIndex < stylesheets.length; styleIndex++) {
      html += '<link rel="stylesheet" type="text/css" href="' + MOD_DIR + stylesheets[styleIndex] + '">';
    }
    $("head").append(html);
  }

  function appendSharedTemplates() {
    $("#notificationContentTemplate").find(".notificationOption3").hide();
    $("#resources").append(
      '<div id="tagGenWindowTemplate">' +
      '<div class="featureWindowTitle windowTitle"></div>' +
      '<div class="featureSelectionPanel featureSelectionPanelHiddenState">' +
      '<div class="windowTitle smallerWindowTitle">' + "Selected Features".localize() + '</div>' +
      '<div class="cost"></div>' +
      '<div class="featureSelectionContainer featurePanel"></div>' +
      '</div>' +
      '<div class="featureStaffAsignPanel hidden">' +
      '<div class="windowTitle smallerWindowTitle">' + "Staff".localize() + '</div>' +
      '<div class="staffListContainer"></div>' +
      '</div>' +
      '</div>'
    );
  }

  function loadRuntimeModules() {
    var modules = [
      "Code/overrides.js",
      "Code/settings.js",
      "Code/mainmenu.js",
      "Code/resources-transform.js",
      "Code/gameloop.js",
      "Code/contextmenu.js",
      "Code/modals.js",
      "Code/hud.js",
      "Code/notifications.js",
      "Code/newgame.js",
      "Code/gamedevelopment.js",
      "Code/gamereviews.js",
      "Code/gamehistory.js",
      "Code/createengine.js",
      "Code/infostats.js",
      "Code/staff.js",
      "Code/training.js",
      "Code/marketing.js",
      "Code/convention.js",
      "Code/contracts.js",
      "Code/rnd.js",
      "Code/hardware.js"
    ];

    for (var moduleIndex = 0; moduleIndex < modules.length; moduleIndex++) {
      loadModScript(modules[moduleIndex]);
    }

    if (TechTycoon.getDataStore("TAGMod").settings["dark-mode"]) {
      $("body").addClass("dark-mode");
    }
  }

  appendTagStylesheets();
  appendSharedTemplates();

  TechTycoon.loadJs(["{0}/{1}".format(mod.folder, "libs/promise.js")], function() {
    Promise.all([
      loadModScript("libs/circle-progress.js"),
      loadModScript("libs/Chart.min.js"),
      loadModScript("Code/polyfills.js")
    ]).then(function() {
      // Bản dịch TAG phải nạp xong trước HUD, Info & Stats và sales card.
      return Promise.all([
        loadModScript("Code/util.js"),
        loadModScript("Code/localization.js").then(function() {
          return window.TM_LANGS_LOADED;
        })
      ]);
    }).then(loadRuntimeModules);
  }, function() {
    alert("TAG Mod: Failed to load 'libs/promise.js'");
    console.log("TAG Mod: 'libs/promise.js' has failed to load");
  });
})();
