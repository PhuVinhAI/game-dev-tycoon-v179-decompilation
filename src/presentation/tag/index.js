import { publishRuntime } from "../../runtime/compatibility.js";
import { MOD_DIR, tagMod } from "./state.js";
import { loadTranslations } from "./localization.js";
import { installUtilities } from "./util.js";
import { installOverrides } from "./overrides.js";
import { installSettings } from "./settings.js";
import { installResourceStyles } from "./resources-transform.js";
import { installGameLoop } from "./gameloop.js";
import { installContextMenu } from "./contextmenu.js";
import { installModals } from "./modals.js";
import { installHud } from "./hud.js";
import { installNotifications } from "./notifications.js";
import { installNewGame } from "./newgame.js";
import { installGameDevelopment } from "./gamedevelopment.js";
import { installGameReviews } from "./gamereviews.js";
import { installGameHistory } from "./gamehistory.js";
import { installCreateEngine } from "./createengine.js";
import { installInfoStats } from "./infostats.js";
import { installStaff } from "./staff.js";
import { installTraining } from "./training.js";
import { installMarketing } from "./marketing.js";
import { installConventions } from "./convention.js";
import { installContracts } from "./contracts.js";
import { installResearchAndDevelopment } from "./rnd.js";
import { installHardware } from "./hardware.js";
import { installCoreDialogs } from "./core-dialogs.js";
import { installMainMenu } from "./mainmenu.js";

let readyPromise;

function loadChart() {
  return new Promise((resolve, reject) => {
    requireLoad([MOD_DIR + "libs/Chart.min.js"], resolve, reject);
  });
}

function loadCircleProgress() {
  const path = MOD_DIR + "libs/circle-progress.js";
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = path;
    script.onload = resolve;
    script.onerror = () => reject(new Error(path));
    document.head.appendChild(script);
  });
}

function appendSharedTemplates() {
  $("#notificationContentTemplate").find(".notificationOption3").hide();
  $("#resources").append(`
    <div id="tagGenWindowTemplate">
      <div class="featureWindowTitle windowTitle"></div>
      <div class="featureSelectionPanel featureSelectionPanelHiddenState">
        <div class="windowTitle smallerWindowTitle">${"Selected Features".localize()}</div>
        <div class="cost"></div>
        <div class="featureSelectionContainer featurePanel"></div>
      </div>
      <div class="featureStaffAsignPanel hidden">
        <div class="windowTitle smallerWindowTitle">${"Staff".localize()}</div>
        <div class="staffListContainer"></div>
      </div>
    </div>`);
}

async function initializeTag() {
  $("body").toggleClass("dark-mode", !!TechTycoon.getDataStore("TAGMod").settings["dark-mode"]);
  await tagMod.loadTranslations();
  appendSharedTemplates();
  await loadChart();
  await loadCircleProgress();

  // Core gọi sau khi DOM và thiết lập đã sẵn sàng. Giữ thứ tự các màn áp dụng bản vá UI.
  installUtilities();
  installOverrides();
  installSettings();
  installResourceStyles();
  installGameLoop();
  installContextMenu();
  installModals();
  installHud();
  installNotifications();
  installNewGame();
  installGameDevelopment();
  installGameReviews();
  installGameHistory();
  installCreateEngine();
  installInfoStats();
  installStaff();
  installTraining();
  installMarketing();
  installConventions();
  installContracts();
  installResearchAndDevelopment();
  installHardware();
  installCoreDialogs();
  installMainMenu();
}

tagMod.loadTranslations = loadTranslations;
tagMod.load = () => (readyPromise ??= initializeTag());
publishRuntime({ MOD_DIR, tagMod });
