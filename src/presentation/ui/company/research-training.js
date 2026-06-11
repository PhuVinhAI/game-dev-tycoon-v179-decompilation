/**
 * Menu Research / Training (dùng chung một dialog #researchMenu):
 * - showResearchMenu: chọn đề tài nghiên cứu (lọc đề tài đang nghiên cứu dở).
 * - showTrainingMenu: chọn khóa huấn luyện cho nhân viên đang chọn
 *   (kèm panel thông số design/tech/speed/research của nhân viên).
 * Mỗi item hiện chi phí RP (+ tiền nếu có); thiếu thì tô đỏ và khóa click.
 * Item "Research Topic" mở picker topic riêng (UI.pickTopicClick).
 */
(function() {
  UI.showResearchMenu = function(notification, onClosed) { showMenu(notification, !1, onClosed) };
  UI.showTrainingMenu = function(notification, onClosed) { showMenu(notification, !0, onClosed) };
  var isTrainingMode = !0,
    showMenu = function(notification, trainingMode, onClosed) {
      isTrainingMode = trainingMode;
      var staffMember = GameManager.company.staff.first(function(person) { return person.id === GameManager.uiSettings.selectedChar });
      PlatformShim.execUnsafeLocalFunction(function() {
        $(".selectionOverlayContainer").hide();
        renderItems(staffMember, isTrainingMode);
        var dialog = $("#researchMenu");
        dialog.find(".windowTitle").text(isTrainingMode ? "Training Options".localize("heading") : "What do you want to research?".localize());
        var infoPanel = dialog.find(".staffInfoPanel");
        isTrainingMode &&
          infoPanel.empty().append(buildStaffInfo(staffMember));
        var buttonLabel = isTrainingMode ? "Start Training".localize("button") : "Start Research".localize("button");
        UI.showModalContent("#researchMenu", {
          close: !0,
          disableCheckForNotifications: !0,
          onClose: function() { GameManager.company.activeNotifications.splice(0, 1);
            onClosed && onClosed() },
          onOpen: function() {
            isTrainingMode ? infoPanel.delay(200).queue(function() { $(this).removeClass("hidden").addClass("showState");
              $(this).dequeue() }) : infoPanel.removeClass("showState").addClass("hidden");
            UI.maxFont("bold", $(".simplemodal-data").find(".okButton"), 22, buttonLabel);
            UI.maxFont(void 0,
              $(".simplemodal-data").find(".trainingD .leftColumn"), 22, void 0, !0);
            UI.maxFont(void 0, $(".simplemodal-data").find(".trainingS .leftColumn"), 22, void 0, !0);
            UI.maxFont(void 0, $(".simplemodal-data").find(".trainingT .leftColumn"), 22, void 0, !0);
            UI.maxFont(void 0, $(".simplemodal-data").find(".trainingR .leftColumn"), 22, void 0, !0)
          }
        })
      })
    },
    // Panel thông số nhân viên (tên co giãn font cho lọt 195px)
    buildStaffInfo = function(staffMember) {
      var panel = $("#trainingStaffInfo").clone(),
        nameElement = panel.find(".name"),
        fontSize = 15,
        fontFamily = UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans";
      do {
        var font = "{0} {1}pt {2}".format("bold", fontSize, fontFamily),
          measured = new createjs.Text(staffMember.name, font, "black");
        fontSize--
      } while (195 < 1.1 * measured.getMeasuredWidth() && 10 < fontSize);
      nameElement.css({ font: "{0} {1}pt {2}".format("bold", fontSize, fontFamily) }).text(staffMember.name);
      staffMember.flags.expert && panel.find(".expert").text("({0})".format(Missions.getMissionWithId(staffMember.flags.expert).name));
      panel.find(".lvl").text(staffMember.getLevel());
      panel.find(".design").text(staffMember.getDesignSkillPoints());
      panel.find(".technology").text(staffMember.getTechnologySkillPoints());
      panel.find(".speed").text(staffMember.getSpeedSkillPoints());
      panel.find(".research").text(staffMember.getResearchSkillPoints());
      return panel
    },
    // Bật nút Start khi đã chọn một item
    enableStartButton =
    function() { var button = $(".simplemodal-data").find("#startResearchButton");
      selectedItem && !button.hasClass("orangeButton") && (button.removeClass("disabledButton").addClass("orangeButton"), button.clickExcl(function() { startClick() })) },
    selectedItem,
    // Đổ danh sách item: training của nhân viên hoặc research khả dụng (nhóm theo category)
    renderItems = function(staffMember, trainingMode) {
      var container = $("#researchButtonContainer"),
        items;
      items = trainingMode ? Training.getAvailableTraining(staffMember) : GameManager.company.availableResearch.filter(function(item) { return "New Topic" === item.id || 0 === GameManager.currentResearches.filter(function(current) { return current.id === item.id }).length }).groupBy(function(item) { return item.category });
      container.empty();
      var currentCategory =
        null;
      $("#selectableGameFeatureItem");
      selectedItem = null;
      for (var toggleSelection = function(element, item) { element.hasClass("selectedFeature") ? (element.removeClass("selectedFeature"), selectedItem = null) : ($(".simplemodal-data").find(".selectedFeature").removeClass("selectedFeature"), element.addClass("selectedFeature"), selectedItem = item);
          enableStartButton() }, i = 0; i < items.length; i++) {
        var item = items[i],
          pointsCost = Research.getPointsCost(item);
        item.category != currentCategory && (container.append($('<div class="featureSelectionCategoryHeading">{0}</div>'.format(item.categoryDisplayName ? item.categoryDisplayName : item.category))), currentCategory = item.category);
        var element = UI.generateFeatureElement(item);
        element.find(".levelLabel").hide();
        item.style && element.addClass(item.style);
        item.isTraining && item.canUse && !item.canUse(staffMember, GameManager.company) && element.addClass("disabled");
        var labelHtml = item.name + ' (<span class="rpCost">{0} {1}</span>'.format(UI.getShortNumberString(pointsCost), "RP".localize("RP short for research points")),
          creditCost = Research.getResearchCost(item);
        creditCost && (labelHtml += ', <span class="crCost">{0} {1}</span>'.format(UI.getShortNumberString(creditCost), "cr.".localize("cr. short for credits")));
        labelHtml += ")";
        element.find(".featureContent").html(labelHtml);
        var affordable = !0;
        pointsCost > GameManager.company.researchPoints &&
          (element.find(".rpCost").addClass("red"), affordable = !1);
        GameManager.company.cash < creditCost && (element.find(".crCost").addClass("red"), affordable = !1);
        element.addClass("radioButton");
        affordable || element.addClass("disabled").addClass("disabledButton").addClass("no-click").addClass("no-hover");
        (function(itemElement, researchItem) {
          var itemPointsCost = Research.getPointsCost(researchItem);
          itemElement.clickExcl(function() {
            if (!(itemPointsCost > GameManager.company.researchPoints || researchItem.isTraining && researchItem.canUse && !researchItem.canUse(staffMember, GameManager.company)))
              // Item "Research Topic": mở picker topic; các item khác cập nhật nhãn nút topic
              if (toggleSelection(itemElement, researchItem), researchItem == Research.ResearchTopicItem) UI.pickTopicClick("research"), itemElement.hasClass("selectedFeature") ||
                toggleSelection(itemElement, researchItem);
              else { var topicLabel = Research.ResearchTopicItem.name + " ({0} ".format(UI.getShortNumberString(Research.getPointsCost(Research.ResearchTopicItem))) + "RP".localize("RP short for research points"),
                  topicCreditCost = Research.getResearchCost(Research.ResearchTopicItem);
                topicCreditCost && (topicLabel += ", {0} ".format(UI.getShortNumberString(topicCreditCost)) + "cr.".localize("cr. short for credits"));
                topicLabel += ")";
                $(".simplemodal-data").find(".pickTopicButton").text(topicLabel) }
          })
        })(element, item);
        item == Research.ResearchTopicItem && element.addClass("pickTopicButton");
        container.append(element)
      }
    },
    // Bấm Start: topic thì researchTopic theo tên trên nút, còn lại research/training
    startClick = function() {
      Sound.click();
      if (selectedItem) { var modal = $(".simplemodal-data"); if (selectedItem === Research.ResearchTopicItem) { var topicName = modal.find(".pickTopicButton").get(0).innerText,
            topic = Topics.topics.first(function(candidate) { return candidate.name == topicName }); if (!topic) return;
          GameManager.researchTopic(topic) } else GameManager.research(selectedItem, isTrainingMode ? "training" : "research");
        UI.closeModal() }
    }
})();
