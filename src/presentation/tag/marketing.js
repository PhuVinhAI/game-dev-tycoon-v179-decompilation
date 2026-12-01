import { MOD_DIR, tagMod } from "./state.js";

export function installMarketing() {
  tagMod.patch(UI, "showMarketingList", function () {
    tagMod.setupSingleContainerListDisplay(
      $("#marketingPicker .dialogScreen1ContentContainer"),
      Missions.MarketingMissions,
      function (mission) {
        const detailPanel = $(
          '<div class="tm-list-content rsActiveSlide"><img class="tm-marketing-select-img" /><div class="tm-marketing-select-title marketingTitle"></div>' +
            '<div class="tm-marketing-select-desc"></div><div class="tm-marketing-select-cost"></div></div>'
        );
        const imageElement = detailPanel.find(".tm-marketing-select-img");
        const titleElement = detailPanel.find(".tm-marketing-select-title");
        const descriptionElement = detailPanel.find(".tm-marketing-select-desc");
        const costElement = detailPanel.find(".tm-marketing-select-cost");
        let imageSuffix = "";

        switch (mission.shortName) {
          case "Magazines".localize():
            imageSuffix = "mag";
            break;
          case "Magazines & Demos".localize():
            imageSuffix = "small";
            break;
          case "Small Campaign".localize():
            imageSuffix = "med";
            break;
          case "Large Campaign".localize():
            imageSuffix = "large";
            break;
        }

        imageElement.attr("src", MOD_DIR + "Img/Badges/marketing-" + imageSuffix + "-camp.png");
        titleElement.text(mission.name);
        descriptionElement.text(mission.description);
        costElement.text("Costs: {0}".localize().format(UI.getShortNumberString(mission.cost)));
        return detailPanel;
      }
    );
  });
}
