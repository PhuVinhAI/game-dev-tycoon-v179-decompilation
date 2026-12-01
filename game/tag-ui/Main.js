/** Điểm vào giao diện TAG của core. Tài nguyên được nạp từ payload của game. */
var tagMod = {},
  MOD_DIR = "./tag-ui/";

(function () {
  let readyPromise;
  const modules = [
    "Code/overrides.js",
    "Code/settings.js",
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
    "Code/hardware.js",
    "Code/core-dialogs.js",
    "Code/mainmenu.js",
  ];

  function loadScript(path) {
    return new Promise(function (resolve, reject) {
      const script = document.createElement("script");
      script.src = MOD_DIR + path;
      script.onload = resolve;
      script.onerror = function () {
        reject(new Error(path));
      };
      document.head.appendChild(script);
    });
  }

  function loadChart() {
    return new Promise(function (resolve, reject) {
      requireLoad([MOD_DIR + "libs/Chart.min.js"], resolve, reject);
    });
  }

  function appendSharedTemplates() {
    $("#notificationContentTemplate").find(".notificationOption3").hide();
    $("#resources").append(
      '<div id="tagGenWindowTemplate">' +
        '<div class="featureWindowTitle windowTitle"></div>' +
        '<div class="featureSelectionPanel featureSelectionPanelHiddenState">' +
        '<div class="windowTitle smallerWindowTitle">' +
        "Selected Features".localize() +
        "</div>" +
        '<div class="cost"></div>' +
        '<div class="featureSelectionContainer featurePanel"></div>' +
        "</div>" +
        '<div class="featureStaffAsignPanel hidden">' +
        '<div class="windowTitle smallerWindowTitle">' +
        "Staff".localize() +
        "</div>" +
        '<div class="staffListContainer"></div>' +
        "</div>" +
        "</div>"
    );
  }

  tagMod.load = function () {
    if (!readyPromise) {
      $("body").toggleClass("dark-mode", !!TechTycoon.getDataStore("TAGMod").settings["dark-mode"]);
      readyPromise = loadScript("Code/localization.js")
        .then(function () {
          return tagMod.loadTranslations();
        })
        .then(function () {
          appendSharedTemplates();
          return loadChart();
        })
        .then(function () {
          return ["libs/circle-progress.js", "Code/polyfills.js", "Code/util.js"]
            .concat(modules)
            .reduce((chain, path) => {
              return chain.then(function () {
                return loadScript(path);
              });
            }, Promise.resolve());
        });
    }
    return readyPromise;
  };
})();
