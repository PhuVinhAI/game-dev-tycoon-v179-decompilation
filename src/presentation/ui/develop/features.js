/**
 * Features — hộp thoại chọn feature theo stage phát triển (3 slider focus theo mission
 * D/T, danh sách feature theo nhóm, panel kéo-thả nhân viên phụ trách khi đã mở
 * staff responsibility): preview thanh thời lượng + workload từng nhân viên cập nhật
 * realtime, mọi thao tác ghi DOM gom vào hàng đợi pendingDomWrites và flush MỖI TICK
 * (tránh reflow liên tục khi kéo slider). OK chốt: lưu slider theo stage, ghi
 * percentage vào mission, trừ tiền, cộng feature mới vào game, commit workload rồi
 * GameManager.executeFeatures.
 *
 * BUG GỐC GIỮ NGUYÊN:
 * - 5 lời gọi UI.maxFont trong onOpen truyền SAI THỨ TỰ đối số — `find("bolder", …)`/
 *   `find(void 0, …)` (tìm thẻ <bolder>!) trả jQuery RỖNG vào chỗ fontWeight, còn
 *   element nhận số 34/16/22 → guard `0 < element.length` của maxFont chặn → cả 5
 *   đều NO-OP (4 hit find("bolder")).
 * - updateWorkloads tham chiếu biến toàn cục `workloads` KHÔNG TỒN TẠI (beautified
 *   9162) trong nhánh ternary CHẾT — newWorkloads[id] luôn falsy lúc đọc vì mỗi
 *   nhân viên chỉ được duyệt một lần mỗi lượt gọi.
 *
 * QUIRK GIỮ NGUYÊN:
 * - Drop handler đọc tên staff qua selector có DẤU PHẨY THỪA ".staffName," (jQuery
 *   vẫn chấp nhận).
 * - _updateFeatureFocusPreview ghi đè METHOD jQuery .width bằng CHUỖI "<px>px" trên
 *   phần tử preview — điều kiện `preview.width &&` lần đầu truthy nhờ chính method.
 * - Filter danh sách: feature nhóm "graphic-type" chỉ hiện nếu game ĐÃ có sẵn nó.
 */

import { UI } from "../init.js";
import { GameManager } from "../../../core/game-manager.js";
import { WorkstationService } from "../../../domain/workstation/workstation-service.js";
import { PlatformShim } from "../../../core/platform-shim.js";
import { Knowledge } from "../../../domain/simulation/knowledge.js";
import { Missions } from "../../../domain/simulation/missions.js";
import { General } from "../../../domain/simulation/general.js";
import { Sound } from "../../../core/sound.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  let swapTextAnimated,
    assignResponsibility,
    initStaffNameLabel,
    updateWorkloads,
    getCurrentSelectedFeatures,
    updateCategoryEfficiency;

  // Mảng giá trị 3 slider đã lưu cho stage (key "stage{0}SliderValues" trong uiSettings).
  UI.getDevStageSliderValues = function (stage) {
    return GameManager.uiSettings["stage{0}SliderValues".format(stage)];
  };
  UI.selectedFeatures = [];
  // durationPreviews: 3 thanh preview thời lượng; sliderWrappers: 3 wrapper slider
  // (gắn .value); previewWrapperWidth: bề rộng vùng preview (px); staffListItems:
  // record nhân viên trong panel kéo-thả; categoryHeadings: heading nhóm feature
  // (gắn .missionId) để ghi % hiệu suất.
  let durationPreviews = [],
    sliderWrappers = [],
    previewWrapperWidth = 0,
    staffListItems = [],
    categoryHeadings = [];
  UI.updateWorkstationProjectWarning = function (container, game, selectedFeatures, workItems) {
    if (
      !container ||
      !container.find ||
      "undefined" == typeof WorkstationService ||
      !WorkstationService.getProjectHardwareWarnings
    )
      return [];
    const warningEl = container.find(".workstationProjectWarning");
    if (0 === warningEl.length) return [];
    const warnings = WorkstationService.getProjectHardwareWarnings(
      GameManager.company,
      game || GameManager.company.currentGame,
      selectedFeatures,
      workItems
    );
    if (warnings.length) {
      warningEl.text(warnings[0].message);
      warningEl.addClass("showState");
    } else {
      warningEl.text("");
      warningEl.removeClass("showState");
    }
    return warnings;
  };
  UI.showFeatureList = function (missions, options) {
    let sliderValues, i;

    const staffResponsibility = GameManager.company.currentGame.isStaffResponsibilityEnabled();
    UI.selectedFeatures = [];
    durationPreviews = [];
    sliderWrappers = [];
    staffListItems = [];
    categoryHeadings = [];
    for (
      sliderValues = UI.getDevStageSliderValues(GameManager.getCurrentDevStage()), i = 0;
      i < missions.length;
      i++
    )
      UI.selectedFeatures.push(missions[i]);
    PlatformShim.execUnsafeLocalFunction(function () {
      const menu = $("#selectFeatureMenu");
      menu.empty();
      const template = $("#selectFeatureMenuTemplate").clone();
      template.find(".focusSliderStaffName").css("opacity", 0);
      const game = GameManager.company.currentGame;
      template
        .find(".featureWindowTitle")
        .text("Development Stage {0}".localize().format(GameManager.getCurrentDevStage()));
      template.find(".gameName").text(game.title);
      game.secondGenre
        ? template
            .find(".topicGenre")
            .text(game.topic.name + "/" + game.genre.name + "-" + game.secondGenre.name)
        : template.find(".topicGenre").text(game.topic.name + "/" + game.genre.name);
      template.find(".featureDurationPreview").each(function (index, el) {
        const preview = $(el);
        durationPreviews.push(preview);
      });
      // Mỗi wrapper slider: gắn tên staff phụ trách (nếu có), slider dọc 0..100,
      // tiêu đề "{mission} Lvl. {n}", hint trọng số từ Knowledge (mờ "?" khi chưa chắc),
      // và droppable nhận thả nhân viên.
      template.find(".focusSliderWrapper").each(function (index, el) {
        const wrapper = $(el);
        staffResponsibility &&
          initStaffNameLabel(wrapper.find(".focusSliderStaffName"), missions[index]);
        sliderWrappers.push(wrapper);
        wrapper.value = sliderValues[index];
        wrapper.find(".focusSlider").slider({
          orientation: "vertical",
          range: "min",
          min: 0,
          max: 100,
          value: sliderValues[index],
          animate: false,
          slide: function (event, ui) {
            wrapper.value = ui.value;
            UI._updateFeatureFocusPreview();
          },
        });
        wrapper.find(".focusSliderTitle")[0].innerText = "{0} Lvl. {1}"
          .localize("{0} feature name, {1} lvl number")
          .format(
            missions[index].name,
            runtimeGlobals.LevelCalculator.getMissionLevel(missions[index])
          );
        let hintEl = wrapper.find(".focusSliderHint"),
          hintText = "";
        if (GameManager.areHintsEnabled()) {
          const hint = Knowledge.getMissionWeightingHint(
            Missions.getMissionWithId(missions[index].id),
            game
          );
          hint &&
            ((hintText = hint.hint),
            hint.exactMatch
              ? hintEl.removeClass("unsure")
              : (hintEl.addClass("unsure"), (hintText += " ?")));
        }
        hintEl.text(hintText);
        // Thả staff vào slider: đổi tên trên nhãn đích; nếu kéo TỪ slider khác thì
        // hoán đổi (tên cũ của đích chuyển về slider nguồn) rồi cập nhật workload.
        // tmpD: (1) nhãn staff của slider đích → (2) alias hàm assignResponsibility.
        // tmpP: (1) nhãn đang kéo (undefined nếu kéo từ danh sách) → (2) wrapper
        //       slider nguồn → (3) chỉ số slider nguồn 0/1/2.
        // QUIRK: selector ".staffName," có dấu phẩy thừa — giữ.
        staffResponsibility &&
          wrapper.droppable({
            hoverClass: "dragHover",
            tolerance: "pointer",
            drop: function (event, ui) {
              let tmpD = $(this).find(".focusSliderStaffName"),
                previousName = tmpD.text(),
                draggedName,
                tmpP = undefined;
              ui.draggable.hasClass("focusSliderStaffName")
                ? ((draggedName = ui.draggable.text()), (tmpP = ui.draggable))
                : (draggedName = ui.draggable.find(".staffName,").text());
              swapTextAnimated(tmpD, draggedName) &&
                (assignResponsibility(missions[index], draggedName),
                tmpP &&
                  (swapTextAnimated(tmpP, previousName),
                  (tmpD = assignResponsibility),
                  (tmpP = tmpP.parent(".focusSliderWrapper")),
                  (tmpP = tmpP.hasClass("feature1")
                    ? 0
                    : tmpP.hasClass("feature2")
                      ? 1
                      : tmpP.hasClass("feature3")
                        ? 2
                        : undefined),
                  tmpD(missions[tmpP], previousName)),
                updateWorkloads());
            },
          });
      });
      menu.append(template);
    });
    // onOpen: co popup khi màn hẹp (≤1024 → zoom 90% + canh giữa tay), dựng danh sách
    // feature + panel staff, rồi bật các panel bằng hiệu ứng trễ 200ms.
    // tmpB: (1) bề rộng vùng canvas → (2) bề rộng popup → (3) toạ độ left.
    // tmpF: (1) #simplemodal-container → (2) chiều cao popup → (3) toạ độ top
    //       → (4) kết quả _updateFeatureListContainer (>0 → hiện panel feature).
    UI.showModalContent("#selectFeatureMenu", {
      close: false,
      onOpen: function () {
        let modalData, tmpB, tmpF, listReady, refreshCostLabel, existingFeatureIds;

        ((modalData = $(".simplemodal-data")),
          (tmpB = $("#canvasScrollContainer").width()),
          (tmpF = $("#simplemodal-container")));
        tmpF.removeClass("smallScreenPopup");
        1024 >= tmpB &&
          (tmpF.addClass("smallScreenPopup"),
          (tmpB = tmpF.width()),
          (tmpF = tmpF.height()),
          (tmpB = 0.9 * (0.5 * window.innerWidth - 0.5 * tmpB)),
          (tmpF = 0.9 * (0.5 * window.innerHeight - 0.5 * tmpF)),
          $("#simplemodal-container").css({
            zoom: "90%",
            left: tmpB,
            top: tmpF,
          }));
        previewWrapperWidth = modalData.find(".featureDurationPreviewWrapper").width();
        GameManager.company.currentGame.isStaffResponsibilityEnabled()
          ? UI._updateStaffListForFeatures()
          : (GameManager.company.currentGame.flags.featureResponsibility = {});
        // listReady chặn onChange bắn preview trong lúc dựng danh sách lần đầu.
        ((listReady = false),
          (refreshCostLabel = function () {
            const costText = UI.getShortNumberString(UI._getGameFeatureCosts());
            modalData
              .find(".featureSelectionPanel .cost")
              .text("Cost: {0}".localize().format(costText));
          }),
          (existingFeatureIds = GameManager.company.currentGame.features.map((feature) => {
            return feature.id;
          })),
          (tmpF = UI._updateFeatureListContainer({
            readOnly: false,
            categories: missions.map((mission) => {
              return mission.id;
            }),
            filter: function (feature) {
              return "graphic-type" != feature.group || -1 != existingFeatureIds.indexOf(feature.id);
            },
            onChange: function () {
              refreshCostLabel();
              UI.updateWorkstationProjectWarning(
                modalData,
                GameManager.company.currentGame,
                getCurrentSelectedFeatures(),
                UI.selectedFeatures
              );
              listReady && UI._updateFeatureFocusPreview();
            },
          })));
        refreshCostLabel();
        listReady = true;
        modalData.find(".featureSelectionCategoryHeading").each(function (index, el) {
          const heading = $(el);
          heading.missionId = heading.attr("mission-id");
          categoryHeadings.push(heading);
        });
        0 < tmpF &&
          modalData
            .find(".featureSelectionPanel")
            .delay(200)
            .queue(function () {
              $(this)
                .removeClass("featureSelectionPanelHiddenState")
                .addClass("featureSelectionShowState");
              $(this).dequeue();
            });
        staffResponsibility &&
          (modalData
            .find(".featureStaffAsignPanel")
            .delay(200)
            .queue(function () {
              $(this).removeClass("hidden").addClass("showState");
              $(this).dequeue();
            }),
          modalData.find(".focusSliderStaffName").draggable({
            helper: "clone",
            zIndex: 7e3,
            appendTo: modalData,
            start: function (event, ui) {
              ui.helper.addClass("staffItemBorder");
            },
          }));
        // BUG GỐC: cả 5 lời gọi maxFont dưới đây đảo thứ tự đối số (xem header) — no-op.
        UI.maxFont(modalData.find("bolder", ".featureWindowTitle"), 34);
        UI.maxFont(modalData.find(undefined, ".feature1").find(".focusSliderTitle"), 16);
        UI.maxFont(modalData.find(undefined, ".feature2").find(".focusSliderTitle"), 16);
        UI.maxFont(modalData.find(undefined, ".feature3").find(".focusSliderTitle"), 16);
        UI.maxFont(modalData.find("bolder", ".featureSelectionPanel").find(".windowTitle"), 22);
        UI._updateFeatureFocusPreview();
        UI.updateWorkstationProjectWarning(
          modalData,
          GameManager.company.currentGame,
          getCurrentSelectedFeatures(),
          UI.selectedFeatures
        );
      },
      onClose: options.onClose,
      disableCheckForNotifications: true,
    });
  };
  // Đổi text nhãn có hiệu ứng fade-out/in; text không đổi thì pulsate và trả !1.
  ((swapTextAnimated = function (label, newText) {
    if (label.text() != newText)
      return (
        label.transition({ opacity: 0 }, null, null, function () {
          label.text(newText).transition({ opacity: 1 }, 400);
        }),
        true
      );
    label.effect("pulsate", { times: 1 });
    return false;
  }),
    // Ghi id nhân viên phụ trách mission vào flags.featureResponsibility (không tìm
    // thấy tên → null). tmpC: (1) company → (2) Character tra theo tên.
    (assignResponsibility = function (mission, staffName) {
      let tmpC, game;
      ((tmpC = GameManager.company),
        (game = tmpC.currentGame),
        (tmpC = tmpC.staff.first(function (member) {
          return member.name == staffName;
        })));
      game.flags.featureResponsibility[mission.id] = tmpC ? tmpC.id : null;
    }),
    // Hiện tên người phụ trách đã lưu lên nhãn slider; chưa có → "Drag staff here"
    // kèm pulsate sau 800ms. tmpC: (1) company → (2) Character phụ trách.
    (initStaffNameLabel = function (label, mission) {
      let tmpC = GameManager.company,
        responsibilityMap = tmpC.currentGame.flags.featureResponsibility,
        found = false;
      if (responsibilityMap.hasOwnProperty(mission.id)) {
        const assigneeId = responsibilityMap[mission.id];
        if (
          (tmpC = tmpC.staff.first(function (member) {
            return member.id === assigneeId;
          }))
        )
          (label.text(tmpC.name).css("opacity", 1), (found = true));
      }
      found ||
        label
          .text("Drag staff here".localize())
          .css("opacity", 1)
          .delay(800)
          .queue(function () {
            $(this).effect("pulsate", { times: 1 });
            $(this).dequeue();
          });
    }));
  // Dựng panel danh sách nhân viên kéo-thả: tên + chuyên môn expert (co chữ khi dài),
  // điểm Design/Tech, thanh workload (đổ qua updateWorkloads).
  // tmpA: (1) company → (2) mảng staff.
  // tmpL: (1) alias nhân viên (minifier để lại) → (2) điểm Tech.
  // tmpM: (1) nhãn chuyên môn "({mission})" → (2) điểm Design.
  UI._updateStaffListForFeatures = function () {
    let tmpA, modalData, container, i, tmpM, fontSize, specializationEl;

    ((tmpA = GameManager.company),
      (modalData = $(".simplemodal-data")),
      (container = modalData.find(".staffListContainer")));
    container.empty();
    for (tmpA = tmpA.staff, i = 0; i < tmpA.length; i++) {
      let member = tmpA[i],
        card,
        tmpL = member;
      card = $("#staffListItemTemplate").clone();
      card.removeAttr("id");
      card.find(".staffName").text(tmpL.name);
      if (tmpL.flags.expert) {
        ((tmpM = "({0})".format(Missions.getMissionWithId(tmpL.flags.expert).name)),
          (fontSize = UI._getMaxFontSize(
            "{0}pt {1}",
            UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans",
            11,
            7,
            75,
            50,
            [tmpM]
          )),
          (specializationEl = card.find(".specialization")));
        specializationEl.text(tmpM);
        11 > fontSize && specializationEl.css("font-size", fontSize + "pt");
      }
      tmpM = Math.floor(500 * tmpL.designFactor);
      card.find(".design").html("{0}<span>{1}</span>".format("Design: ".localize(), tmpM));
      tmpL = Math.floor(500 * tmpL.technologyFactor);
      card.find(".technology").html("{0}<span>{1}</span>".format("Tech.: ".localize(), tmpL));
      fontSize = UI._getMaxFontSize(
        "bold {0}pt {1}",
        UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans",
        11,
        7,
        75,
        50,
        ["Design: ".localize(), "Tech.: ".localize()]
      );
      11 > fontSize && card.css("font-size", fontSize + "pt");
      card.draggable({ helper: "clone", zIndex: 7e3, appendTo: modalData });
      staffListItems.push({
        staffName: member.name,
        element: card,
        workLoadElement: card.find(".workload"),
        captionElement: card.find(".responsibility"),
      });
      container.append(card);
    }
  };
  // Hàng đợi ghi DOM: các phần tử gắn .width/.background/.textValue chờ flush — mỗi
  // tick (giờ thực, !1) áp css/text một lượt rồi xả hàng đợi.
  let pendingDomWrites = [];
  GameManager.addTickListener(function () {
    if (0 != pendingDomWrites.length) {
      for (let i = 0; i < pendingDomWrites.length; i++) {
        let item = pendingDomWrites[i],
          cssProps = {};
        item.width && (cssProps.width = item.width);
        item.background && (cssProps.background = item.background);
        item.css(cssProps);
        item.textValue && item.text(item.textValue);
      }
      pendingDomWrites = [];
    }
  }, false);
  // Đẩy bề rộng thanh preview (theo % focus), workload và % hiệu suất heading vào
  // hàng đợi. QUIRK: ghi đè method jQuery .width bằng chuỗi px — xem header.
  UI._updateFeatureFocusPreview = function () {
    let percentages, i;
    for (percentages = UI._getSelectedFeaturePercentages(), i = 0; i < durationPreviews.length; i++) {
      let preview = durationPreviews[i];
      preview.width && (preview.width = (percentages[i] / 100) * previewWrapperWidth + "px");
      pendingDomWrites.push(preview);
    }
    GameManager.company.currentGame.isStaffResponsibilityEnabled() && updateWorkloads(percentages);
    updateCategoryEfficiency(percentages);
    UI.updateWorkstationProjectWarning(
      $(".simplemodal-data"),
      GameManager.company.currentGame,
      getCurrentSelectedFeatures(),
      UI.selectedFeatures
    );
  };
  // Tính workload từng nhân viên = workload sẵn có + tổng % các feature mình phụ trách,
  // scale theo cỡ team tối ưu; tô thanh từ xanh (120) sang đỏ (0) khi quá 100%.
  // commit=!0 (lúc bấm OK): ghi map mới vào flags.workload.
  // BUG GỐC: nhánh `newWorkloads[id] ? workloads[id] : …` tham chiếu biến toàn cục
  // `workloads` không tồn tại — nhánh CHẾT (mỗi nhân viên chỉ duyệt 1 lần) — giữ.
  // tmpP: (1) chỉ số vòng feature → (2) record staff trong panel.
  // tmpQ: (1) id nhân viên phụ trách feature → (2) phần tử thanh workload.
  ((updateWorkloads = function (percentages, commit) {
    let newWorkloads, i, member, workload, tmpP, tmpQ;

    percentages || (percentages = UI._getSelectedFeaturePercentages());
    const company = GameManager.company,
      game = company.currentGame;
    if (game.isStaffResponsibilityEnabled()) {
      for (newWorkloads = {}, i = 0; i < company.staff.length; i++) {
        member = company.staff[i];
        member.flags.workload || (member.flags.workload = 0);
        for (
          workload = newWorkloads[member.id] ? workloads[member.id] : member.flags.workload, tmpP = 0;
          tmpP < UI.selectedFeatures.length;
          tmpP++
        ) {
          tmpQ = game.flags.featureResponsibility[UI.selectedFeatures[tmpP].id];
          undefined !== tmpQ && tmpQ === member.id && (workload += percentages[tmpP]);
        }
        newWorkloads[member.id] = workload;
        workload *= 100 / (300 / General.getOptimalTeamSize(game));
        tmpP = staffListItems.first(function (item) {
          return item.staffName == member.name;
        });
        tmpQ = tmpP.workLoadElement;
        tmpQ.width = workload.clamp(0, 100) + "%";
        let overload = ((workload - 100) / 50).clamp(0, 1);
        tmpQ.background = createjs.Graphics.getHSL(120 - 120 * overload, 100, 60, 0.5);
        -1 == pendingDomWrites.indexOf(tmpQ) && pendingDomWrites.push(tmpQ);
        tmpP.captionElement.textValue = "{0}%".format(Math.round(workload));
        -1 == pendingDomWrites.indexOf(tmpP.captionElement) &&
          pendingDomWrites.push(tmpP.captionElement);
      }
      if (commit)
        for (i = 0; i < company.staff.length; i++)
          ((member = company.staff[i]),
            newWorkloads.hasOwnProperty(member.id) &&
              (member.flags.workload = newWorkloads[member.id]));
    }
  }),
    // Ghi "% hiệu suất" lên heading nhóm feature: hiệu suất từ focus đã chọn so với
    // feature đã tick trong nhóm; 100% thì chỉ hiện tên mission.
    // tmpL: (1) feature đã chọn thuộc mission → (2) heading tương ứng.
    // tmpM: (1) % hiệu suất (số) → (2) text hiển thị trên heading.
    (getCurrentSelectedFeatures = function () {
      return UI._getSelectedFeatures ? UI._getSelectedFeatures() : [];
    }),
    (updateCategoryEfficiency = function (percentages) {
      let mission, missionId, tmpL, tmpM;

      for (let selected = getCurrentSelectedFeatures(), i = 0; i < UI.selectedFeatures.length; i++) {
        ((mission = UI.selectedFeatures[i]),
          (missionId = UI.selectedFeatures[i].id),
          (tmpL = selected.filter((feature) => {
            return feature.category === missionId;
          })),
          (tmpM = General.getFeatureEfficiencyFromMissionFocus(
            GameManager.company.currentGame,
            tmpL,
            percentages[i]
          )),
          (tmpM = Math.round(tmpM)));
        if (
          (tmpL = categoryHeadings.first(function (heading) {
            return heading.missionId === mission.id;
          }))
        )
          ((tmpM = 100 === tmpM ? mission.name : "{0} ({1}%)".format(mission.name, Math.round(tmpM))),
            tmpL.textValue != tmpM &&
              ((tmpL.textValue = tmpM),
              -1 == pendingDomWrites.indexOf(tmpL) && pendingDomWrites.push(tmpL)));
      }
    }));
  // Quy đổi 3 slider thành % focus: tổng 0 → chia đều 100/3; ngược lại chuẩn hoá về
  // thang 70 rồi cộng nền 10 (mỗi mission tối thiểu 10%).
  UI._getSelectedFeaturePercentages = function () {
    const values = UI._getSelectedSliderValues(),
      total = values.sum();
    return 0 == total
      ? [100 / 3, 100 / 3, 100 / 3]
      : values.map((value) => {
          return value / (total / 70) + 10;
        });
  };
  UI._getSelectedSliderValues = function () {
    return sliderWrappers.map((wrapper) => {
      return wrapper.value;
    });
  };
  // Nhặt các nhãn slider còn ghi tên người KHÔNG còn trong công ty (hoặc placeholder
  // "Drag staff here") — chặn OK tới khi gán đủ.
  const findInvalidStaffLabels = function () {
    const modalData = $(".simplemodal-data"),
      invalidLabels = [],
      company = GameManager.company;
    modalData.find(".focusSliderStaffName").each(function (index, el) {
      const label = $(el),
        name = label.text();
      company.staff.first(function (member) {
        return member.name == name;
      }) || invalidLabels.push(label);
    });
    return 0 < invalidLabels.length ? invalidLabels : false;
  };
  // OK: chặn nếu còn slider chưa gán người hợp lệ (pulsate + lắc nút); lưu giá trị
  // slider vào uiSettings theo stage, ghi percentage vào mission, trừ chi phí feature,
  // cộng feature mới vào game (stage 3: lưu danh sách cho mặc định lần sau), đóng
  // modal rồi commit workload + executeFeatures.
  // tmpC: (1) danh sách nhãn sai → (2) số stage hiện tại.
  // tmpD: (1) mảng slider values lưu trong uiSettings → (2) mảng % focus.
  // tmpG: (1) chỉ số vòng → (2) chi phí feature → (3) danh sách feature đã tick.
  UI.featuresSelectedClick = function () {
    let tmpC, tmpD, values, tmpG, existingIds;

    Sound.click();
    const game = GameManager.company.currentGame,
      modalData = $(".simplemodal-data");
    if (game.isStaffResponsibilityEnabled()) {
      tmpC = findInvalidStaffLabels();
      if (tmpC) {
        $(tmpC).each(function (index, label) {
          label.effect("pulsate", { times: 3 });
        });
        modalData.find(".okButton").parent().effect("shake", { times: 2, distance: 5 }, 50);
        return;
      }
    }
    for (
      tmpC = GameManager.getCurrentDevStage(),
        tmpD = UI.getDevStageSliderValues(tmpC),
        values = UI._getSelectedSliderValues(),
        tmpG = 0;
      tmpG < values.length;
      tmpG++
    )
      tmpD[tmpG] = values[tmpG];
    tmpD = UI._getSelectedFeaturePercentages();
    for (tmpG = 0; tmpG < tmpD.length; tmpG++) UI.selectedFeatures[tmpG].percentage = tmpD[tmpG];
    tmpG = UI._getGameFeatureCosts();
    0 != tmpG && GameManager.company.adjustCash(-tmpG, "Dev. stage {0}".localize().format(tmpC));
    ((tmpG = UI._getSelectedFeatures()),
      (existingIds = game.features.map((feature) => {
        return feature.id;
      })));
    game.features.addRange(
      tmpG.filter((feature) => {
        return -1 == existingIds.indexOf(feature.id);
      })
    );
    GameManager.getCurrentDevStage() === General.getMainMissionCountForGame(game) / 3 &&
      (GameManager.uiSettings.selectedGameFeatures = game.features.map((feature) => {
        return feature.id;
      }));
    modalData
      .find(".featureSelectionPanel")
      .removeClass("featureSelectionShowState")
      .addClass("featureSelectionPanelHiddenState");
    modalData.find(".featureStaffAsignPanel").removeClass("showState").addClass("hidden");
    modalData.delay(200).queue(function () {
      UI.closeModal(function () {
        updateWorkloads(null, true);
        GameManager.executeFeatures(UI.selectedFeatures);
      });
      $(this).dequeue();
    });
  };
})();
