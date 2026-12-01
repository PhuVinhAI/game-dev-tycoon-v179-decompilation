/**
 * UI.showGenericProjectWindow — picker dự án phụ dạng slider (R&D lab,
 * hardware lab…). Lấy danh sách từ General.getAvailableProjects, hiển thị
 * tên/icon/mô tả/chi phí điểm; bấm OK → GameManager.startProject.
 */

import { UI } from "../init.js";
import { General } from "../../../domain/simulation/general.js";
import { GameManager } from "../../../core/game-manager.js";
import { PlatformShim } from "../../../core/platform-shim.js";
import { Sound } from "../../../core/sound.js";

(function () {
  UI.showGenericProjectWindow = function (projectType) {
    const projects = General.getAvailableProjects(GameManager.company, projectType);
    if (projects && projects.length) {
      const dialog = $("#genericProjectMenu");
      const modalOptions = { close: true },
        sliderContainer = dialog.find(".genericProjectSliderContainer");
      sliderContainer.empty();
      const slider = $('<div class="projectSlider royalSlider rsDefaultInv"></div>');
      sliderContainer.append(slider);
      for (let template = $("#genericProjectTemplate"), i = 0; i < projects.length; i++) {
        let project = projects[i],
          card = template.clone();
        card[0].id = undefined;
        card.find(".projectTitle").text(project.name);
        card.find(".projectIcon").attr("src", project.iconUri);
        card.find(".projectDescription").text(project.description);
        card.find(".projectPointCost").text("Project Size: ".localize() + project.pointsCost);
        slider.append(card);
      }
      // Win8 khởi tạo slider ngay; nền tảng khác chờ modal mở xong
      PlatformShim.ISWIN8
        ? slider.gdSlider()
        : (modalOptions.onOpen = function () {
            slider.gdSlider();
          });
      dialog.find(".okButton").clickExcl(function () {
        Sound.click();
        const selectedTitle = $(".simplemodal-data")
            .find(".projectSlider")
            .find(".rsActiveSlide")
            .find(".projectTitle")
            .text(),
          selectedProject = projects.first(function (candidate) {
            return candidate.name == selectedTitle;
          });
        selectedProject && (GameManager.startProject(selectedProject), UI.closeModal());
      });
      UI.showModalContent("#genericProjectMenu", modalOptions);
    }
  };
})();
