$(function() {
  function renderStaffList(modalRoot, listContainer, staffMembers, options) {
    modalRoot.find(".staffWinTitle").text(
      (options.title ? options.title : "Staff".localize()) + " (" + staffMembers.length + ")"
    );
    listContainer.empty();

    for (var staffIndex = 0; staffIndex < staffMembers.length; staffIndex++) {
      var staffMember = staffMembers[staffIndex];
      var staffItem = tagMod.buildStaffItem(staffMember, options);

      (function(selectedStaff) {
        staffItem.click(function(event) {
          listContainer.find(".tm-staff-item").removeClass("tm-staff-item-selected");
          $(event.currentTarget).addClass("tm-staff-item-selected");
          tagMod.showStaffSideMenu(modalRoot, selectedStaff, options);
        });
      })(staffMember);

      listContainer.append(staffItem);
    }
  }

  $("#resources").append(
    '<div id="tagStaffModuleInfo" class="tagStaffModuleInfo"> <div class="tagStaffModuleInfoTitle tm-staff-name">Chizbe Joe</div> <hr> <div class="tagStaffModuleInfoSkills"> <div class="tagStaffModuleInfoSkillItem"> <div class="tagStaffModuleInfoSkillItemStat tagDesign"> <div class="tagStaffModuleInfoSkillItemHeader">{0}:</div> <div class="tagStaffModuleInfoSkillItemNum">0</div> <div class="tagStaffModuleInfoSkillItemHint">++</div> </div> </div> <div class="tagStaffModuleInfoSkillItem"> <div class="tagStaffModuleInfoSkillItemStat tagTech"> <div class="tagStaffModuleInfoSkillItemHeader">{1}:</div> <div class="tagStaffModuleInfoSkillItemNum">0</div> <div class="tagStaffModuleInfoSkillItemHint">++</div> </div> </div> <div class="tagStaffModuleInfoSkillItem"> <div class="tagStaffModuleInfoSkillItemStat tagSpeed"> <div class="tagStaffModuleInfoSkillItemHeader">{2}:</div> <div class="tagStaffModuleInfoSkillItemNum">0</div> <div class="tagStaffModuleInfoSkillItemHint">++</div> </div> </div> <div class="tagStaffModuleInfoSkillItem"> <div class="tagStaffModuleInfoSkillItemStat tagResearch"> <div class="tagStaffModuleInfoSkillItemHeader">{3}:</div> <div class="tagStaffModuleInfoSkillItemNum">0</div> <div class="tagStaffModuleInfoSkillItemHint">++</div> </div> </div> </div> <hr> <div class="tagStaffModuleInfoTitle">{4}</div> <hr> <div class="tagStaffModuleInfoSpec"> <div class="tagStaffModuleInfoSpecLeft"> <img class="tagStaffModuleInfoSpecIcon"></img> <div class="tagStaffModuleInfoSpecName">Engines</div> </div> <div class="tagStaffModuleInfoSpecButt" style="float: right !important;"> <img class="tagStaffModuleInfoSpecButtInner tagArrowLoop"  src="{5}Img/SVG/tag-arrowLoop.svg"></img> </div> </div> <hr> <div class="tagStaffModuleInfoPay"> <div class="tagStaffModuleInfoPayBox"> <div class="tagStaffModuleInfoPayTitle">{6}:</div> <div class="tagStaffModuleInfoPayNum">84,000</div> </div> </div> <hr> <div class="tagStaffModuleInfoActions"><div class="tagStaffModuleInfoSpecButt"> <img class="tagStaffModuleInfoSpecButtInner tagRndBottle" src="{5}Img/SVG/tag-rndBottleWhite.svg"></img> </div><div class="tagStaffModuleInfoSpecButt" onclick="tagMod.goOnVacationButt()"> <img class="tagStaffModuleInfoSpecButtInner tagBeachBall" src="{5}Img/SVG/tag-beachBall.svg"> </img> </div><div class="tagStaffModuleInfoSpecButt" onclick="tagMod.fireStaffButt()"> <img class="tagStaffModuleInfoSpecButtInner tagFlame" src="{5}Img/SVG/tag-flame.svg"> </img> </div> </div> </div>'
      .format(
        "Design".localize(),
        "Technology".localize(),
        "Speed".localize(),
        "Research".localize(),
        "Specialization".localize(),
        MOD_DIR,
        "Salary".localize()
      )
  );

  $("#resources").append(
    '<div id="tagStaffModuleTemplate"> <div class="tagStaffModuleList"> <div class="tagStaffWindowTitle"><img class="tagStaffModuleIcon" src="' +
    MOD_DIR +
    'Img/SVG/tag-staffTrans.svg"></img><div class="staffWinTitle">Staff (25)</div></div> <hr> <div class="tagStaffStaffList"> </div> </div> </div>'
  );

  tagMod.showStaffSideMenu = function(modalRoot, staffMember, options) {
    if (options == null) {
      options = {};
    }

    modalRoot.find(".tagStaffModuleInfo").remove();

    var sidePanel = $("#tagStaffModuleInfo").clone();
    var specializationContainer = sidePanel.find(".tagStaffModuleInfoSpecLeft");
    specializationContainer.empty();

    if (!options.noSpecialization) {
      specializationContainer.append(tagMod.buildSpecialization(staffMember));
    }

    sidePanel.find(".tagStaffModuleInfoTitle").eq(0).text(staffMember.name);

    var skillsPanel = sidePanel.find(".tagStaffModuleInfoSkills");
    var designSkill = skillsPanel.find(".tagDesign");
    designSkill.find(".tagStaffModuleInfoSkillItemNum").text(Math.floor(500 * staffMember.designFactor).toString());
    designSkill.find(".tagStaffModuleInfoSkillItemHint").empty();

    var techSkill = skillsPanel.find(".tagTech");
    techSkill.find(".tagStaffModuleInfoSkillItemNum").text(Math.floor(500 * staffMember.technologyFactor).toString());
    techSkill.find(".tagStaffModuleInfoSkillItemHint").empty();

    var speedSkill = skillsPanel.find(".tagSpeed");
    speedSkill.find(".tagStaffModuleInfoSkillItemNum").text(Math.floor(500 * staffMember.speedFactor).toString());
    speedSkill.find(".tagStaffModuleInfoSkillItemHint").empty();

    var researchSkill = skillsPanel.find(".tagResearch");
    researchSkill.find(".tagStaffModuleInfoSkillItemNum").text(Math.floor(500 * staffMember.researchFactor).toString());
    researchSkill.find(".tagStaffModuleInfoSkillItemHint").empty();

    sidePanel.find(".tagStaffModuleInfoPayNum").text(UI.getShortNumberString(staffMember.salary));
    sidePanel.find(".tagStaffModuleInfoSpecButt").hide();

    if (options.acceptLabel != null) {
      sidePanel.find(".tagStaffModuleInfoActions").append(
        '<div class="btn-tm-action btn-tm-accept">' + options.acceptLabel + "</div>"
      );
      if (options.staffAvailable == null || !options.staffAvailable(staffMember)) {
        sidePanel.find(".btn-tm-accept").addClass("disabledButton");
      }
    }

    modalRoot.append(sidePanel);
    sidePanel.find(".btn-tm-accept").click(function(event) {
      if ($(event.currentTarget).hasClass("disabledButton")) {
        return;
      }
      if (options.acceptCallback) {
        options.acceptCallback(staffMember);
      }
      UI.closeModal();
    });
  };

  tagMod.buildStaffItem = function(staffMember, options) {
    if (options == null) {
      options = {};
    }

    var hasEfficiency = staffMember.efficiency != null;
    var staffItem = $(
      '<div class="tm-staff-item"><div class="tm-staff-item-top"></div><div class="tm-staff-item-middle"></div><div class="tm-staff-item-bottom"></div></div>'
    );
    var topRow = staffItem.find(".tm-staff-item-top");
    var middleRow = staffItem.find(".tm-staff-item-middle");
    var bottomRow = staffItem.find(".tm-staff-item-bottom");

    topRow.append('<div class="tm-staff-item-name"></div>');
    topRow.find(".tm-staff-item-name").text(staffMember.name);
    topRow.append(tagMod.buildSpecialization(staffMember));

    middleRow.append(
      '<div class="tm-staff-item-design"></div><div class="tm-staff-item-level"></div><div class="tm-staff-item-tech"></div>'
    );

    var designElement = middleRow.find(".tm-staff-item-design");
    var levelElement = middleRow.find(".tm-staff-item-level");
    var techElement = middleRow.find(".tm-staff-item-tech");

    designElement.text("{0}: {1}".format("Design".localize(), tagMod.getFriendlyStat(staffMember.designFactor)));
    if (hasEfficiency) {
      levelElement.text("{0} {1}".format("Level".localize(), LevelCalculator.getLevel(staffMember.experience)));
    }
    techElement.text("{0}: {1}".format("Tech".localize(), tagMod.getFriendlyStat(staffMember.technologyFactor)));

    bottomRow.append('<div class="tm-staff-item-bar"></div>');
    var barContainer = bottomRow.find(".tm-staff-item-bar");

    if (hasEfficiency) {
      var energyPercent = tagMod.getFriendlyEfficiency(staffMember.efficiency);
      var energyClass = "";
      if (energyPercent < 25) {
        energyClass = "tm-staff-item-bar-energy-bad";
      } else if (energyPercent < 50) {
        energyClass = "tm-staff-item-bar-energy-warn";
      } else {
        energyClass = "tm-staff-item-bar-energy-good";
      }

      barContainer.append(
        '<div class="tm-staff-item-bar-inner tm-staff-item-bar-energy ' + energyClass +
        '" style="width: ' + energyPercent + '%;">' +
        "Energy".localize() + ": " + energyPercent + "%</div>"
      );
    } else {
      var skillTotal = staffMember.designFactor + staffMember.technologyFactor;
      barContainer.append(
        '<div class="tm-staff-item-bar-inner tm-staff-item-bar-design" style="width: ' +
        100 * staffMember.designFactor / skillTotal + '%;"></div>'
      );
      barContainer.append(
        '<div class="tm-staff-item-bar-inner tm-staff-item-bar-tech" style="width: ' +
        100 * staffMember.technologyFactor / skillTotal + '%;"></div>'
      );
    }

    if (options.staffAvailable != null && !options.staffAvailable(staffMember)) {
      staffItem.addClass("tm-staff-item-unavailable");
    }

    return staffItem;
  };

  tagMod.buildSpecialization = function(staffMember) {
    var specializationClass = "";
    var specializationLabel = "";

    if (staffMember.flags && Missions.getMissionWithId(staffMember.flags.expert) !== null) {
      var mission = Missions.getMissionWithId(staffMember.flags.expert);
      specializationClass = "specialization-" + mission.name.toLowerCase().replace(/[ \/]/g, "");
      specializationLabel = mission.name;
    } else {
      specializationClass = "specialization-none";
      specializationLabel = "No Specialization".localize();
    }

    return $('<div class="specialization tm-staff-item-specialization ' + specializationClass + '">' +
      specializationLabel + "</div>");
  };

  UI.showStaffList = function(options, onClose) {
    if (options == null) {
      options = {};
    }

    var modalRoot = $("#tagStaffModuleTemplate");
    renderStaffList(modalRoot, modalRoot.find(".tagStaffStaffList"), GameManager.company.staff, options);

    UI.showModalContent("#tagStaffModuleTemplate", {
      disableCheckForNotifications: false,
      close: true,
      onClose: function() {
        if (onClose) {
          onClose();
        }
      }
    });
  };

  UI.showHireStaff = function(notification, onClose) {
    var modalRoot = $("#tagStaffModuleTemplate");
    var applicants = UI._generateJobApplicants();

    renderStaffList(modalRoot, modalRoot.find(".tagStaffStaffList"), applicants, {
      title: "Hire Staff".localize(),
      acceptCallback: function(staffMember) {
        UI._hireStaff(staffMember);
      },
      acceptLabel: "Hire".localize()
    });

    UI.showModalContent("#tagStaffModuleTemplate", {
      disableCheckForNotifications: true,
      close: true,
      onClose: function() {
        GameManager.uiSettings.findStaffData = void 0;
        VisualsManager.refreshHiringButtons();
        GameManager.company.activeNotifications.remove(notification);
        GameManager.resume(true);
        if (onClose) {
          onClose();
        }
      }
    });
  };

  tagMod.patch(UI, "showFindStaffWindow", function() {
    var filterItems = $("#findStaffDialog .findStaffFilters .selectableGameFeatureItem");
    filterItems.slice(0, 1).addClass("tm-icon tm-icon-lg tm-icon-gear-tech");
    filterItems.slice(1, 2).addClass("tm-icon tm-icon-lg tm-icon-game-controller-purple");
    filterItems.slice(2, 3).addClass("tm-icon tm-icon-lg tm-icon-pencil");
  });
});
