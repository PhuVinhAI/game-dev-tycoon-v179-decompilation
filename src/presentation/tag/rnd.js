import { MOD_DIR, tagMod } from "./state.js";

export function installResearchAndDevelopment() {
  tagMod.patch(UI, "showGenericProjectWindow", function (projectType) {
    const company = GameManager.company;
    const projects = General.getAvailableProjects(company, projectType);
    if (!projects || projects.length === 0) {
      return;
    }

    const modalContainer = $("#genericProjectMenu").parent();
    modalContainer.append(
      '<div class="tm-modal-side-panel tm-modal-side-panel-right"><div class="tm-modal-title tm-rnd-title"></div><div class="tm-rnd-details tm-modal-side-panel-content"></div></div>'
    );
    tagMod.moveModal(modalContainer, -80, 0);

    $("#genericProjectMenu").append(
      '<div class="projectSlider" style="display: none;"><div class="rsActiveSlide"><div class="projectTitle"></div></div></div>'
    );

    tagMod.setupListDisplay(
      modalContainer.find(".genericProjectSliderContainer"),
      modalContainer.find(".tm-rnd-details"),
      projects,
      function (project) {
        modalContainer.find(".tm-modal-side-panel-right .tm-rnd-title").text(project.name);

        const detailPanel = $(
          '<div class="tm-project-details"><div class="tm-project-details-points"></div><div class="tm-project-details-desc"></div></div>'
        );
        detailPanel
          .find(".tm-project-details-points")
          .text("Points: {0}".localize().format(project.pointsCost));
        detailPanel.find(".tm-project-details-desc").text(project.description);
        $("#genericProjectMenu .projectTitle").text(project.name);
        return detailPanel;
      },
      function (project, listIndex) {
        const listItem = $(
          '<div class="tm-project btn-tm-list-select' +
            (listIndex == 0 ? " selected" : "") +
            '"><div class="tm-project-img"></div><div class="tm-project-label"></div></div>'
        );
        const iconFile = project.iconUri.substr(project.iconUri.lastIndexOf("/") + 1);
        listItem.find(".tm-project-img").html('<img src="' + MOD_DIR + "Img/RnD/" + iconFile + '" />');
        listItem.find(".tm-project-label").text(project.name);
        return listItem;
      }
    );
  });
}
