import { tagMod } from "./state.js";

export function installTraining() {
  {
    const template = $("#trainingOverlayTemplate");
    template.find(".trainingInnerBorder").remove();

    const content = template.find(".trainingContent");
    const skillKeys = ["D", "T", "S", "R"];

    for (let skillIndex = 0; skillIndex < skillKeys.length; skillIndex++) {
      let skillKey = skillKeys[skillIndex];
      content.append(
        '<div class="tm-training-overlay tm-training-overlay-' +
          skillKey +
          '"><div class="tm-training-overlay-left tm-icon tm-icon-' +
          skillKey +
          '"></div><div class="tm-training-overlay-right"></div></div>'
      );
      content
        .find(
          ".training" + skillKey + ".trainingColumnLeft, .training" + skillKey + ".trainingColumnRight"
        )
        .appendTo(
          "#trainingOverlayTemplate .tm-training-overlay-" + skillKey + " .tm-training-overlay-left"
        );
      content
        .find(".training" + skillKey + ".trainingGain")
        .appendTo(
          "#trainingOverlayTemplate .tm-training-overlay-" + skillKey + " .tm-training-overlay-right"
        );
    }
  }

  tagMod.patch(
    UI,
    "showTrainingMenu",
    function () {
      $("#researchMenu").addClass("tm-training-menu");
    },
    function () {
      const trainingMenu = $("#researchMenu");
      trainingMenu.find(".staffInfoPanel").remove();

      const selectedStaff = GameManager.company.staff.first(function (staffMember) {
        return staffMember.id === GameManager.uiSettings.selectedChar;
      });
      tagMod.showStaffSideMenu(trainingMenu, selectedStaff);

      const specializationTabMerge = {};
      specializationTabMerge["Specialization".localize()] = "Specialization".localize();
      specializationTabMerge["Specialists".localize()] = "Specialization".localize();
      specializationTabMerge["Special".localize()] = "Specialization".localize();

      tagMod.convertSelectList(trainingMenu.find("#researchButtonContainer"), {
        tabs: true,
        tabMerge: specializationTabMerge,
      });

      $("#researchMenu .selectableGameFeatureItem").on("click", function (event) {
        const trainingName = $(event.currentTarget).find(".tm-select-content-label").text().trim();
        const training = Training.getAvailableTraining(selectedStaff).first(function (candidate) {
          return candidate.name.indexOf(trainingName) == 0;
        });

        if (
          Knowledge.hasTrainingKnowledge(training) &&
          GameManager.areHintsEnabled() &&
          training.isSkillTraining
        ) {
          $(
            "#researchMenu .tagStaffModuleInfoSkillItemStat.tagDesign .tagStaffModuleInfoSkillItemHint"
          ).text(tagMod.getHint(training.dF));
          $(
            "#researchMenu .tagStaffModuleInfoSkillItemStat.tagTech .tagStaffModuleInfoSkillItemHint"
          ).text(tagMod.getHint(training.tF));
          $(
            "#researchMenu .tagStaffModuleInfoSkillItemStat.tagSpeed .tagStaffModuleInfoSkillItemHint"
          ).text(tagMod.getHint(training.sF));
          $(
            "#researchMenu .tagStaffModuleInfoSkillItemStat.tagResearch .tagStaffModuleInfoSkillItemHint"
          ).text(tagMod.getHint(training.rF));
        } else {
          $(
            "#researchMenu .tagStaffModuleInfoSkillItemStat.tagDesign .tagStaffModuleInfoSkillItemHint"
          ).text("");
          $(
            "#researchMenu .tagStaffModuleInfoSkillItemStat.tagTech .tagStaffModuleInfoSkillItemHint"
          ).text("");
          $(
            "#researchMenu .tagStaffModuleInfoSkillItemStat.tagSpeed .tagStaffModuleInfoSkillItemHint"
          ).text("");
          $(
            "#researchMenu .tagStaffModuleInfoSkillItemStat.tagResearch .tagStaffModuleInfoSkillItemHint"
          ).text("");
        }
      });
    }
  );

  tagMod.patch(
    UI,
    "showResearchMenu",
    function () {
      $("#researchMenu").removeClass("tm-training-menu");
    },
    function () {
      const researchContainer = $("#researchMenu #researchButtonContainer");
      tagMod.convertSelectList(researchContainer);
      researchContainer.find(".featureSelectionCategoryHeading").slice(0, 1).remove();

      $('<div class="tm-modal-section"></div>').insertAfter(
        "#researchMenu > .windowBorder > .windowTitle"
      );
      $("#researchMenu .tm-modal-section").append(
        researchContainer.find(".pickTopicButton").addClass("tm-icon tm-icon-bordered tm-icon-newtopic")
      );

      $("#researchButtonContainer .selectableGameFeatureItem").click(function () {
        tagMod.convertSelectItemContent($("#researchMenu .pickTopicButton"));
      });
    }
  );
}
