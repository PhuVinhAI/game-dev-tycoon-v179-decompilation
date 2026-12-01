/**
 * UI (khởi tạo) — hub tiện ích giao diện: overlay chuyển cảnh, format số,
 * context menu khi click vào canvas (văn phòng / phòng lab / sales card),
 * panel Help / Settings / Mods, lưới bật-tắt loại thông báo (kéo-thả GSAP),
 * credits bản địa hoá, dò font, và patch jQuery.empty để diệt Draggable.
 * Các phần UI còn lại (modals, develop, company...) nằm ở những file ui/ khác
 * và đều gắn thêm vào object UI này.
 */

import { PlatformShim } from "../../core/platform-shim.js";
import { GameManager } from "../../core/game-manager.js";
import { CanvasManager } from "../visuals/canvas-manager.js";
import { Sound } from "../../core/sound.js";
import { Media } from "../../domain/simulation/media.js";
import {
  Notification,
  NotificationType,
  NotificationTypeDisplayString,
} from "../../domain/models/notification.js";
import { CharacterState } from "../../domain/models/character.js";
import { State } from "../../core/state-machine.js";
import { WorkstationService } from "../../domain/workstation/workstation-service.js";
import { General } from "../../domain/simulation/general.js";
import { DataStore } from "../../persistence/data-store.js";
import { SettingsGameplay } from "../../core/settings-gameplay.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let UI = {};
(function () {
  let canProcessClick, buildOfficeMenu, buildLabMenu;

  UI.closeButtonTemplate = PlatformShim.ISWIN8
    ? '<div class="closeDialogButtonWin8 metroCharacterButton">\ue10a</div>'
    : '<div class="closeDialogButton fontCharacterButton icon-remove"></div>';
  UI._resetCallbacks = [];
  UI.reset = function () {
    UI.resetStatusBar();
    for (let i = 0; i < UI._resetCallbacks.length; i++) UI._resetCallbacks[i]();
  };
  UI.isTransitionVisible; // QUIRK gốc: câu lệnh đọc thuộc tính vô tác dụng (chỉ mang tính "khai báo") — GIỮ
  // Overlay đen mờ dần VÀO (800ms) — dùng khi chuyển level/màn; gọi onComplete sau khi xong.
  UI.fadeInTransitionOverlay = function (onComplete) {
    UI.isTransitionVisible = true;
    $("#transitionOverlay")
      .show()
      .css({ opacity: 0 })
      .transition({ opacity: 1 }, 800)
      .delay(800)
      .queue(function () {
        onComplete && onComplete();
        $(this).dequeue();
      });
  };
  UI.fadeOutTransitionOverlay = function (onComplete) {
    UI.isTransitionVisible = false;
    $("#transitionOverlay")
      .transition({ opacity: 0 }, 400)
      .delay(400)
      .queue(function () {
        $(this).hide();
        onComplete && onComplete();
        $(this).dequeue();
      });
  };
  UI.createDefaultUISettings = function () {
    return {
      stage1SliderValues: [50, 50, 50],
      stage2SliderValues: [50, 50, 50],
      stage3SliderValues: [50, 50, 50],
      stage4SliderValues: [50, 50, 50],
      selectedGameFeatures: ["Text Based", "Basic Sound"],
      selectedConsoleFeatures: [],
    };
  };
  // Rút gọn số: 1.2M / 3.4K, dưới 1000 thì làm tròn 1 chữ số thập phân.
  UI.getShortNumberString = function (value) {
    let text;
    1e6 <= Math.abs(value)
      ? (text = "{0}M".localize().format(UI.getLongNumberString(Math.roundToDecimals(value / 1e6, 1))))
      : 1e3 <= Math.abs(value) &&
        (text = "{0}K".localize().format(UI.getLongNumberString(Math.roundToDecimals(value / 1e3, 1))));
    text || (text = Math.roundToDecimals(value, 1));
    return text;
  };
  UI.getPercentNumberString = function (value) {
    return "{0} %".localize().format(Math.roundToDecimals(value, 1));
  };
  // Format số có dấu phân cách nghìn. QUIRK gốc: nhánh số nguyên GIẢ ĐỊNH
  // toLocaleString() trả dạng "1,234.00" rồi CẮT 3 ký tự cuối; nhánh thập phân
  // cắt dần số 0 đuôi. Tham số value bị tái sử dụng làm chuỗi kết quả.
  UI.getLongNumberString = function (value) {
    if (Math.floor(value) == value)
      return ((value = Math.floor(value).toLocaleString()), value.substr(0, value.length - 3));
    for (value = value.toLocaleString(); "0" == value[value.length - 1];)
      value = value.substr(0, value.length - 1);
    return value;
  };
  UI.getHtmlText = function (text) {
    text = text.replace(/\n/g, "<br />");
    return window.PlatformShim.toStaticHtml(text);
  };
  UI._showFeatureList = function (notification, onClose) {
    PlatformShim.execUnsafeLocalFunction(function () {
      $.modal.close();
    });
    UI.showFeatureList(notification.features, {
      onClose: function () {
        GameManager.removeFromActiveNotifications(notification);
        onClose && onClose();
      },
    });
  };
  // Tìm nhân vật dưới con trỏ chuột trên characterStage (hit-box 187×271 theo scale).
  UI.getCharUnderCursor = function () {
    let tmpA, mouseX, i;

    tmpA = CanvasManager.characterStage; // tmpA pha 1: characterStage
    if (tmpA.mouseInBounds)
      for (
        mouseX = tmpA.mouseX, tmpA = tmpA.mouseY, i = 0;
        i < runtimeGlobals.VisualsManager.characterOverlays.length;
        i++
      ) {
        // tmpA pha 2: toạ độ chuột y
        let overlay = runtimeGlobals.VisualsManager.characterOverlays[i],
          left =
            overlay.x +
            runtimeGlobals.VisualsManager.toScreenCoordinates(47, CanvasManager.globalScale),
          top =
            overlay.y +
            runtimeGlobals.VisualsManager.toScreenCoordinates(37, CanvasManager.globalScale),
          width = 187 * CanvasManager.globalScale,
          height = 271 * CanvasManager.globalScale;
        if (mouseX >= left && mouseX <= left + width && tmpA >= top && tmpA <= top + height)
          return overlay.character;
      }
    return null;
  };
  // Click chuột phải/giữ vào sales card: menu "Take off market" cho console custom
  // hoặc game MMO (MMO chỉ gỡ được khi không có expansion pack đang làm cho nó).
  UI.salesContainerClick = function (event, id) {
    if (canProcessClick()) {
      const screenX = event.screenX,
        screenY = event.screenY,
        items = [],
        confirmTakeOff = function (onConfirm) {
          const dialog = $("#takeOffMarketDialog");
          dialog.find(".confirmActionButton").clickExclOnce(function () {
            Sound.click();
            onConfirm();
            dialog.dialog("close");
          });
          dialog.find(".cancelActionButton").clickExclOnce(function () {
            Sound.click();
            dialog.dialog("close");
          });
          dialog.gdDialog({
            close: true,
            popout: true,
            onClose: function () {
              GameManager.resume(true);
            },
          });
        },
        game = GameManager.company.gameLog.first(function (item) {
          return item.id === id;
        });
      if (
        !game ||
        !game.flags.mmo ||
        (GameManager.company.currentGame &&
          false !== GameManager.company.currentGame.flags.isExtensionPack &&
          GameManager.company.currentGame.sequelTo == game.id)
      ) {
        const platform = GameManager.company.licencedPlatforms.first(function (item) {
          return item.id === id;
        });
        platform &&
          items.push({
            label: "Take off market".localize("menu item"),
            action: function () {
              Sound.click();
              confirmTakeOff(function () {
                platform.saleCancelled = true;
                Media.createConsoleEndStory(platform);
              });
            },
          });
      } else
        items.push({
          label: "Take off market".localize("menu item"),
          action: function () {
            Sound.click();
            confirmTakeOff(function () {
              game.flags.saleCancelled = true;
              Media.createMMOEndStory(game);
            });
          },
        });
      1 <= items.length && UI._showContextMenu("salesContainer", items, screenX, screenY);
    }
  };
  UI._showContextMenu = function (type, items, x, y) {
    canProcessClick() &&
      (TechTycoon.fire(this, TechTycoon.eventKeys.ui.contextMenuShowing, { type: type, items: items }),
      0 < items.length &&
        (GameManager.pause(true), Sound.click(), UI.showContextMenu(items, { x: x, y: y })));
  };
  // Guard chung cho click canvas: menu đang mở → đóng menu + resume rồi nuốt click;
  // đang cuộn zone → nuốt click; còn lại cho xử lý.
  canProcessClick = function () {
    return UI.isMenuOpen()
      ? (Sound.click(), GameManager.resume(true), UI.closeContextMenu(), false)
      : runtimeGlobals.VisualsManager.isAnimatingScroll
        ? false
        : true;
  };
  UI.overrideClick; // QUIRK gốc: câu lệnh đọc thuộc tính vô tác dụng — GIỮ
  // Click vào nền canvas: zone 1 (văn phòng) → menu chính; zone lab → menu dự án.
  UI.containerClick = function (tmpD) {
    if (UI.overrideClick)
      UI.overrideClick(tmpD); // tmpD pha 1: vị trí click {x, y}
    else if (canProcessClick()) {
      const x = tmpD.x;
      tmpD = tmpD.y; // tmpD pha 2: toạ độ y
      let company = GameManager.company,
        items = [],
        menuType = "primary";
      undefined === company.flags.currentZone || 1 === company.flags.currentZone
        ? buildOfficeMenu(company, items)
        : (buildLabMenu(company, items), (menuType = "secondary"));
      UI._showContextMenu(menuType, items, x, tmpD);
    }
  };
  // Dựng context menu văn phòng. Click trúng nhân vật → menu nhân vật (research/
  // train/patch/report/vacation/fire); click nền (hoặc level 1) → menu công ty
  // (làm game/sequel/expansion/engine/contract/publisher/staff/history).
  ((buildOfficeMenu = function (company, items) {
    const character = 1 < company.currentLevel ? UI.getCharUnderCursor() : company.staff[0];
    (character && 1 != company.currentLevel) ||
      (GameManager.company.isCurrentlyDevelopingGame() &&
        -1 != GameManager.company.researchCompleted.indexOf(runtimeGlobals.Research.Marketing) &&
        0 < GameManager.getDevFeatureLogCount() &&
        items.push({
          label: "Marketing...".localize("menu item"),
          icon: "./images/context menu icons/icon_marketing.svg",
          action: function () {
            Sound.click();
            runtimeGlobals.Tutorial.marketing();
            GameManager.company.notifications.push(new Notification("{MarketingList}"));
            GameManager.showPendingNotifications();
          },
        }),
      GameManager.isIdle() &&
        !GameManager.currentEngineDev &&
        0 <
          company.staff.filter((member) => {
            return member.state === CharacterState.Idle;
          }).length &&
        (items.push({
          label: "Develop New Game...".localize("menu item"),
          icon: "./images/context menu icons/icon_new_game.svg",
          action: function () {
            Sound.click();
            GameManager.flags.selectGameActive = false;
            GameManager.flags.createPack = false;
            GameManager.transitionToState(State.CreateGame);
          },
        }),
        -1 != company.researchCompleted.indexOf(runtimeGlobals.Research.Sequels) &&
          0 < company.getPossibleGamesForSequel().length &&
          items.push({
            label: "Develop Sequel...".localize("menu item"),
            icon: "./images/context menu icons/icon_sequel.svg",
            action: function () {
              Sound.click();
              GameManager.flags.selectGameActive = true;
              GameManager.flags.createPack = false;
              GameManager.transitionToState(State.CreateGame);
            },
          }),
        -1 != company.researchCompleted.indexOf(runtimeGlobals.Research.expansionPack) &&
          0 < company.getPossibleGamesForPack().length &&
          items.push({
            label: "Develop Expansion Pack...".localize("menu item"),
            icon: "./images/context menu icons/icon_expansion_pack.svg",
            action: function () {
              Sound.click();
              GameManager.flags.selectGameActive = true;
              GameManager.flags.createPack = true;
              GameManager.transitionToState(State.CreateGame);
            },
          }),
        company.canDevelopEngine() &&
          items.push({
            label: "Create Custom Engine...".localize("menu item"),
            icon: "./images/context menu icons/icon_customengine.svg",
            action: function () {
              Sound.click();
              company.notifications.push(new Notification("{CreateEngine}", "", "", 0));
              GameManager.showPendingNotifications();
            },
          }),
        company.flags.contractsEnabled &&
          items.push({
            label: "Find Contract Work...".localize("menu item"),
            icon: "./images/context menu icons/icon_contract.svg",
            action: function () {
              Sound.click();
              runtimeGlobals.Tutorial.contracts();
              GameManager.uiSettings.selectedContractType = "generic";
              company.notifications.push(new Notification("{FindContractWork}"));
              GameManager.showPendingNotifications();
            },
          }),
        company.flags.publishersEnabled &&
          items.push({
            label: "Find Publishing Deal...".localize("menu item"),
            icon: "./images/context menu icons/icon_publishingdeal.svg",
            action: function () {
              Sound.click();
              GameManager.uiSettings.selectedContractType = "gameContract";
              runtimeGlobals.Tutorial.publishers();
              company.notifications.push(new Notification("{FindContractWork}"));
              GameManager.showPendingNotifications();
            },
          })),
      1 < company.currentLevel &&
        items.push({
          label: "Staff List...".localize("menu item"),
          icon: "./images/context menu icons/icon_staff.svg",
          action: function () {
            Sound.click();
            UI.showStaffList();
          },
        }),
      company &&
        company.gameLog &&
        0 < company.gameLog.length &&
        items.push({
          label: "Game History...".localize("menu item"),
          icon: "./images/context menu icons/icon_game_history.svg",
          action: function () {
            Sound.click();
            UI.showGameHistory();
          },
        }));
    character &&
      ("undefined" != typeof WorkstationService &&
        WorkstationService.hasWorkstation(company, character.slot) &&
        items.push({
          label: "Workstation...".localize("menu item"),
          icon: "./images/workstation/icon_workstation.svg",
          action: function () {
            Sound.click();
            UI.showWorkstationWindow(character.slot);
            GameManager.resume(true);
          },
        }),
      character.state != CharacterState.Researching &&
        character.state != CharacterState.Training &&
        character.state != CharacterState.Vacation &&
        (company.flags.patchData &&
          company.flags.patchData.patchAvailableUntil > GameManager.gameTime &&
          items.push({
            label: "Develop patch ({0})"
              .localize("menu item")
              .format(UI.getShortNumberString(company.flags.patchData.patchCost)),
            icon: "./images/context menu icons/icon_patch.svg",
            action: function () {
              GameManager.uiSettings.selectedChar = character.id;
              Sound.click();
              const training = runtimeGlobals.Training.patchGame;
              training.cost = company.flags.patchData.patchCost;
              company.flags.patchData.patchAvailableUntil = 0;
              GameManager.research(training, "training");
              GameManager.resume(true);
            },
          }),
        company.researchEnabled &&
          character.canStartResearch() &&
          items.push({
            label: "Research...".localize("menu item"),
            iconStyleClass: "research",
            icon: "./images/context menu icons/icon_search.svg",
            action: function () {
              Sound.click();
              runtimeGlobals.Tutorial.researchMenu();
              GameManager.uiSettings.selectedChar = character.id;
              GameManager.company.notifications.push(new Notification("{Research}"));
              GameManager.showPendingNotifications();
            },
          }),
        0 < company.gameLog.length &&
          company.gameLog.some((game) => {
            return game.canDoPostMortem();
          }) &&
          items.push({
            label: "Generate game report...".localize("menu item"),
            icon: "./images/context menu icons/icon_game_report.svg",
            action: function () {
              Sound.click();
              GameManager.flags.selectGameActive = true;
              GameManager.flags.createPack = false;
              const gameId = GameManager.gameId;
              // Mở bảng chọn game; callback chỉ chạy nếu vẫn là ván chơi cũ (so gameId).
              UI.showGameHistory(
                function () {
                  if (gameId == GameManager.gameId) {
                    GameManager.flags.selectGameActive = false;
                    let tmpB = GameManager.flags.selectedGameId;
                    if (tmpB) {
                      const game = GameManager.company.getGameById(tmpB); // tmpB pha 1: id game được chọn
                      game &&
                        ((GameManager.uiSettings.selectedChar = character.id),
                        (character.flags.postMortemGameId = tmpB),
                        (tmpB = runtimeGlobals.Training.postMortem),
                        (tmpB.duration =
                          tmpB.baseDuration * General.getGameSizeDurationFactor(game.gameSize)),
                        GameManager.research(tmpB, "training"),
                        GameManager.resume(true));
                    }
                  } // tmpB pha 2: định nghĩa training postMortem
                },
                false,
                true
              );
            },
          }),
        1 < company.currentLevel &&
          (items.push({
            label: "Train...".localize("menu item"),
            icon: "./images/context menu icons/icon_train.svg",
            action: function () {
              Sound.click();
              GameManager.uiSettings.selectedChar = character.id;
              (0 != character.id || 1 < GameManager.company.maxStaff) &&
                (0 === character.id || character.flags.didWelcomeTraining) &&
                runtimeGlobals.Tutorial.training();
              GameManager.company.notifications.push(new Notification("{Training}"));
              GameManager.showPendingNotifications();
            },
          }),
          character.flags.needsVacation &&
            items.push({
              label: "Send on Vacation".localize("menu item"),
              icon: "./images/context menu icons/icon_vacation.svg",
              action: function () {
                Sound.click();
                character.goOnVacation();
                GameManager.resume(true);
              },
            }))),
      0 != character.id &&
        items.push({
          label: "Fire...".localize("menu item"),
          icon: "./images/context menu icons/icon_staff_fire.svg",
          action: function () {
            Sound.click();
            UI.showFireStaffPrompt(character);
            GameManager.resume(true);
          },
        }));
  }),
    // Dựng context menu trong phòng lab: đang có dự án → "Cancel Project";
    // chưa có → "Start Project" (+ "Develop Console" nếu ở HW lab và đủ điều kiện).
    (buildLabMenu = function (company, items) {
      const zone = company.flags.currentZone,
        project = 0 === zone ? GameManager.currentHwProject : GameManager.currentRnDProject;
      null != project
        ? items.push({
            label: "Cancel Project...".localize("menu item"),
            action: function () {
              Sound.click();
              const dialog = $("#cancelProjectDialog");
              dialog.find(".confirmActionButton").clickExclOnce(function () {
                Sound.click();
                GameManager.cancelProject(project);
                dialog.dialog("close");
              });
              dialog.find(".cancelActionButton").clickExclOnce(function () {
                Sound.click();
                dialog.dialog("close");
              });
              dialog.gdDialog({
                close: true,
                popout: true,
                onClose: function () {
                  GameManager.resume(true);
                },
              });
            },
          })
        : (0 < General.getAvailableProjects(company, zone).length &&
            items.push({
              label: "Start Project...".localize("menu item"),
              action: function () {
                Sound.click();
                UI.showGenericProjectWindow(zone);
              },
            }),
          0 === zone &&
            GameManager.canDevelopConsole() &&
            items.push({
              label: "Develop Console...".localize("menu item"),
              action: function () {
                Sound.click();
                runtimeGlobals.Tutorial.devConsole();
                company.notifications.push(new Notification("{DevelopConsole}", "", "", 0));
                GameManager.showPendingNotifications();
              },
            }));
    }));
  UI.setVisible = function (selector) {
    selector = $(selector); // tham số tái sử dụng làm phần tử jQuery
    selector.get(0) && (selector.removeClass("collapsed"), selector.addClass("visible"));
  };
  UI.setInVisible = function (selector) {
    selector = $(selector);
    selector.get(0) && (selector.removeClass("visible"), selector.addClass("collapsed"));
  };
  UI.showSnappedView = function () {
    this.setVisible("#snappedScreen");
  };
  UI.hideSnappedView = function () {
    this.setInVisible("#snappedScreen");
  };
  UI.toggleHelpPanel = function () {
    const panel = $("#helpPanel");
    UI.populateHelpPage(panel);
    GameManager.pause(true, true);
    panel.gdDialog({
      popout: true,
      zIndex: 8e3,
      close: true,
      onClose: function () {
        GameManager.resume(true, true);
      },
    });
  };
  // Plugin slider ảnh (royalSlider) với bộ option mặc định của game.
  $.fn.gdSlider = function (options) {
    const defaults = {
      autoHeight: false,
      autoWidth: false,
      arrowsNav: true,
      fadeinLoadedSlide: false,
      controlNavigationSpacing: 5,
      controlNavigation: "thumbnails",
      imageScaleMode: "none",
      imageAlignCenter: false,
      loop: false,
      loopRewind: false,
      keyboardNavEnabled: true,
      navigateByClick: false,
      addActiveClass: true,
    };
    $.extend(defaults, options);
    this.royalSlider(defaults);
  };
  // Đổ nội dung panel Help: accordion các stage + lịch sử tutorial đã hiện.
  UI.populateHelpPage = function (tmpA) {
    // tmpA pha 1: panel Help
    $(tmpA)
      .find("#devStages")
      .accordion({ icons: false, autoHeight: false, active: false, collapsible: true });
    tmpA = $(tmpA).find("#helpMessagesContainer"); // tmpA pha 2: container danh sách tutorial
    tmpA.empty();
    let tmpB =
      "Previously shown tutorial messages for the active game are shown here. To see tutorial messages here, please continue an existing game or start a new one. You can start a new game via the app bar.".localize(); // tmpB pha 1: text hướng dẫn khi trống
    if (GameManager.company) {
      let accordion = $("<div></div>"),
        messages = runtimeGlobals.Tutorial.getAllShownMessages(GameManager.company);
      if (0 == messages.length) tmpA.append(tmpB);
      else {
        messages = messages.reverse();
        for (tmpB = 0; tmpB < messages.length; tmpB++) {
          let message = messages[tmpB]; // tmpB pha 2: chỉ số lặp
          accordion.append($("<h3></h3>").text(message.heading));
          accordion.append($("<p></p>").html(message.msg.replaceAll("{n}", "<br/>")));
        }
        tmpA.append(accordion);
        accordion.accordion({ icons: false, autoHeight: false, collapsible: true });
      }
    } else tmpA.append($("<span></span>").text(tmpB));
  };
  UI.toggleSettingsPanel = function () {
    let tmpA = $("#settingsPanel"); // tmpA pha 1: panel Settings
    UI.populateSettingsPanel(tmpA);
    GameManager.pause(true, true);
    tmpA.gdDialog({
      popout: true,
      zIndex: 8e3,
      close: true,
      onClose: function () {
        DataStore.commit && DataStore.commit();
        GameManager.resume(true, true);
      },
    });
    tmpA = tmpA.find("#toggleFullscreenButton"); // tmpA pha 2: nút fullscreen (chỉ để chỉnh cỡ chữ)
    UI.maxFont(undefined, tmpA, 34);
    UI.showLocalizationCredits(
      GameManager.getPreferredLanguage(),
      $("#localizationCredits"),
      $(".localizationDiscussion")
    );
  };
  UI.toggleModsPanel = function () {
    if (
      PlatformShim.ISWIN8 ||
      ((!PlatformShim.hasNode || !PlatformShim.hasNode()) && !PlatformShim.IS_MOBILE_WEBVIEW)
    )
      return;
    UI.populateModsPanel();
    GameManager.pause(true, true);
    $("#modsPanel").dialog({
      width: 800,
      draggable: false,
      modal: true,
      resizable: false,
      show: "fade",
      zIndex: 8e3,
      open: function () {
        const closeButton = $(UI.closeButtonTemplate);
        closeButton.zIndex = 8e3; // QUIRK gốc: gán thuộc tính zIndex lên object jQuery (không phải css) — vô tác dụng, GIỮ
        closeButton.clickExclOnce(function () {
          Sound.click();
          $("#modsPanel").dialog("close");
          GameManager.resume(true);
        });
        $(this).parents(".ui-dialog:first").append(closeButton);
        $(this).siblings(".ui-dialog-titlebar").remove();
        $(this).parents(".ui-dialog:first").addClass("tallWindow");
        $(this).parents(".ui-dialog:first").addClass("windowBorder");
        $(this).parents(".ui-dialog:first").removeClass("ui-widget-content");
        UI.maxFont(undefined, $("#modsPanelButtonMods"), 18);
      },
      close: function () {
        $(this).dialog("destroy");
        this.style.cssText = "display:none;";
        DataStore.commit && DataStore.commit();
        GameManager.resume(true, true);
      },
    });
  };
  // Tạo phần tử hiển thị một mod trong panel Mods.
  UI._getElementForMod = function (mod) {
    const element = $("#modsButtonTemplate").clone();
    element.find(".modName").text(mod.name);
    element.find(".author").text(mod.author);
    element.find(".description").addClass("modDescription").text(mod.description);
    mod.active && element.addClass("activeMod");
    mod.unresolvedDependency && element.addClass("dependencyWrong");
    element.find(".modVersion").text("v" + mod.version);
    "" !== mod.image && element.find(".modImage").css({ backgroundImage: "url('" + mod.image + "')" });
    element.enableActiveClassOnClick();
    return element;
  };
  UI.populateModsPanel = function () {
    const container = $("#modsPanelContent");
    container.empty();
    if (
      PlatformShim.ISWIN8 ||
      ((!PlatformShim.hasNode || !PlatformShim.hasNode()) && !PlatformShim.IS_MOBILE_WEBVIEW)
    )
      return;
    if (PlatformShim.IS_MOBILE_WEBVIEW && ModSupport.androidModsNeedPermission) {
      const permissionPanel = $("<div></div>").addClass("modsDisclaimer");
      permissionPanel.append(
        $("<p></p>").text("Android cần quyền quản lý tệp để đọc thư mục mod ngoài app.".localize())
      );
      permissionPanel.append(
        $("<p></p>").text(
          "Thư mục mod: {0}".format(ModSupport.androidModsRoot || "/sdcard/Tech Industry Tycoon/mods")
        )
      );
      const permissionButton = $("<div></div>")
        .addClass("selectorButton orangeButton windowLargeOkButton")
        .text("Cấp quyền đọc thư mục mod".localize());
      permissionButton.clickExcl(function () {
        Sound.click();
        window.AndroidModBridge &&
          window.AndroidModBridge.requestAllFilesAccess &&
          window.AndroidModBridge.requestAllFilesAccess();
      });
      permissionPanel.append(permissionButton);
      container.append(permissionPanel);
      return;
    }
    ModSupport.sortMods();
    for (let i = 0; i < ModSupport.availableMods.length; i++) {
      let mod = ModSupport.availableMods[i],
        tmpF = UI._getElementForMod(mod); // tmpF pha 1: phần tử jQuery
      container.append(tmpF);
      tmpF = tmpF.get(0); // tmpF pha 2: DOM node (để gắn .mod và onclick trực tiếp)
      tmpF.mod = mod;
      tmpF.onclick = function () {
        Sound.click();
        this.mod.active
          ? ModSupport.disableMod(this.mod)
          : this.mod.unresolvedDependency || ModSupport.enableMod(this.mod);
        UI.populateModsPanel();
      };
    }
  };
  // Đổ panel Settings: ngôn ngữ, hints, nhạc/fx, volume, fullscreen, lưới thông báo.
  UI.populateSettingsPanel = function (panel) {
    SettingsGameplay.updateValuesOnPanel(panel);
    panel
      .find(".languageSelection")
      .val(GameManager.getPreferredLanguage())
      .change(function (event, ui) {
        const value = $(this).val();
        GameManager.setPreferredLanguage(value);
      });
    panel
      .find(".hintsToggle")
      .val(GameManager.areHintsEnabled() ? "on" : "off")
      .change(function (event, ui) {
        const value = $(this).val();
        GameManager.setHintsEnabled("on" === value);
      });
    panel
      .find(".musicToggle")
      .val(Sound.getMusicAllowed() ? "on" : "off")
      .change(function (event, ui) {
        const value = $(this).val();
        Sound.allowMusic("on" === value);
      });
    panel
      .find(".fxToggle")
      .val(Sound.getFxAllowed() ? "on" : "off")
      .change(function (event, ui) {
        const value = $(this).val();
        Sound.allowFx("on" === value);
      });
    panel.find(".volumeSlider").slider({
      min: 0,
      max: 100,
      range: "min",
      value: Sound.getMasterVolume(),
      animate: false,
      slide: function (event, ui) {
        const value = ui.value;
        isNaN(value) || Sound.setMasterVolume(value);
      },
    });
    const fullscreenButton = panel.find("#toggleFullscreenButton");
    PlatformShim.ISWIN8
      ? panel.find("#windowSettings").hide()
      : fullscreenButton.clickExclOnce(function () {
          const isFullscreen = PlatformShim.toggleFullscreen();
          DataStore.setValue("windowed", !isFullscreen);
          panel.dialog("close");
        });
    UI._populateMessagesGrid(panel);
    panel.find("#tabs").tabs();
    UI.createDraggable(panel);
  };
  // Lưới bật/tắt từng loại thông báo: mỗi loại là một nút kéo được giữa 2 cột
  // (trái = tắt, phải = hiện ở sidebar) bằng GSAP Draggable; click ô nền cũng toggle.
  UI._populateMessagesGrid = function (panel) {
    let cellWidth, findParentDraggable, toggleParentDraggable, toggleButton;

    const grid = panel.find(".messagesGrid");
    grid.empty();
    Draggable.get(grid) && Draggable.get(grid).kill();
    ((cellWidth = 515), (cellWidth = cellWidth / 2)); // Lưu ý: khai báo 515 rồi chia đôi ngay (bề rộng một cột)
    const h = 46;
    let rowCount = 0,
      typeKeys = [],
      tmpN = [], // tmpN pha 1: danh sách nhãn hiển thị (đo cỡ chữ)
      key;
    for (key in NotificationType)
      if (NotificationType.hasOwnProperty(key)) {
        let type = NotificationType[key];
        if (type != NotificationType.AutoPopup && type != NotificationType.Default) {
          tmpN.push(NotificationTypeDisplayString[key]);
          let button = $(
            PlatformShim.toStaticHtml(
              '<div class="messagesConfigButton orangeButton">{0}</div>'.format(
                NotificationTypeDisplayString[key]
              )
            )
          )
            .attr("gdt-type", key)
            .appendTo(grid);
          Notification.shouldShowInSideBar(type) && TweenMax.set(button, { x: cellWidth }); // đang bật → nút nằm cột phải
          rowCount++;
          typeKeys.push(key);
        }
      }
    $(".messagesConfigButton").css(
      "font-size",
      UI._getMaxFontSize(
        "{0}pt {1}",
        UI.IS_SEGOE_UI_INSTALLED ? "Segoe UI" : "Open Sans",
        16,
        2,
        cellWidth + 60,
        h,
        tmpN
      )
    );
    const saveSideBarSetting = function (button, enabled) {
      if (!(0 >= button.length)) {
        const type = button.attr("gdt-type");
        Notification.setShouldShowInSideBar(type, enabled);
      }
    };
    // tmpN pha 2: chỉ số hàng của ô đang vẽ.
    let i, y, x;
    for (i = 0; i < 2 * rowCount; i++)
      ((tmpN = Math.floor(i / 2)),
        (y = tmpN * h),
        (x = (i * cellWidth) % (2 * cellWidth)),
        (function (rowIndex) {
          let tmpD;

          ((tmpD = { position: "absolute", width: cellWidth - 1, height: h - 1, top: y, left: x }), // tmpD pha 1: object css
            (tmpD = $("<div/>").css(tmpD))); // tmpD pha 2: phần tử ô nền
          tmpD.addClass("cell").addClass(rowIndex % 2 ? "odd" : "even");
          tmpD.prependTo(grid).clickExcl(function () {
            Sound.click();
            toggleButton(grid.find('.messagesConfigButton[gdt-type="{0}"]'.format(typeKeys[rowIndex])));
          });
        })(tmpN));
    TweenMax.set(grid, { height: rowCount * h + 1, width: 2 * cellWidth + 1 });
    // Tìm Draggable cha gần nhất (panel cuộn) để tắt khi đang kéo nút.
    ((findParentDraggable = function (element) {
      element = element.parent();
      if (!element) return null;
      const draggable = Draggable.get(element);
      return draggable ? draggable : findParentDraggable(element);
    }),
      (toggleParentDraggable = function (enabled) {
        const parentDraggable = findParentDraggable(grid.parent());
        parentDraggable && (enabled ? parentDraggable.enable() : parentDraggable.disable());
      }),
      (toggleButton = function (button) {
        if (!(0 >= button.length)) {
          const targetX = 0 < button[0]._gsTransform.x ? 0 : cellWidth;
          TweenMax.to(button, 0.4, { x: targetX, ease: Power2.easeOut });
          saveSideBarSetting(button, 0 < targetX);
        }
      }));
    Draggable.create(panel.find(".messagesConfigButton"), {
      bounds: grid,
      edgeResistance: 0.65,
      type: "x",
      cursor: "pointer",
      throwProps: true,
      autoScroll: true,
      liveSnap: false,
      snap: {
        x: function (value) {
          return Math.round(value / cellWidth) * cellWidth;
        },
        y: function (value) {
          return Math.round(value / h) * h;
        },
      },
      onDragStart: function () {
        toggleParentDraggable(false);
      },
      onDragEnd: function () {
        toggleParentDraggable(true);
      },
      onClick: function () {
        Sound.click();
        toggleButton($(this.target));
      },
      onThrowComplete: function () {
        saveSideBarSetting($(this.target), 0 < this.target._gsTransform.x);
      },
    });
  };
  UI.showAboutBadge = function () {
    const badge = $("#aboutBadge");
    0 < badge.length && (badge.css("opacity", 0).show(), badge.transit({ opacity: 1 }, 400));
  };
  UI.hideAboutBadge = function () {
    const badge = $("#aboutBadge");
    0 < badge.length &&
      badge.transit({ opacity: 0 }, 400, null, function () {
        badge.hide();
      });
  };
  // Hiện credits đội dịch theo ngôn ngữ (moderators / top contributors / QA / link thảo luận).
  // QUIRK gốc: điều kiện `1 != !container.length` là cách viết lắt léo của "container có phần tử".
  UI.showLocalizationCredits = function (language, container, discussionContainer) {
    if (
      container &&
      1 != !container.length &&
      (discussionContainer && 1 == discussionContainer.length && discussionContainer.empty(),
      container.empty(),
      "en" != language)
    ) {
      let hasCredits = false;
      Languages[language + "_moderators"] &&
        (container.append($("<h3></h3>").text("Moderators".localize("localization"))),
        container.append($("<small></small>").text(Languages[language + "_moderators"])),
        (hasCredits = true));
      Languages[language + "_topContributors"] &&
        (container.append($("<h3></h3>").text("Top Contributors".localize("localization"))),
        container.append($("<small></small>").text(Languages[language + "_topContributors"])),
        (hasCredits = true));
      Languages[language + "_qualityAssurance"] &&
        (container.append($("<h3></h3>").text("Quality Assurance".localize("localization"))),
        container.append($("<small></small>").text(Languages[language + "_qualityAssurance"])));
      hasCredits &&
        (container.append($("<br />")),
        container.append(
          $("<small></small>").text(
            "Thanks to the many unnamed contributors who greatly helped translating the game!".localize()
          )
        ),
        container.append($("<br />")));
    }
  };
  UI.Font = {
    // Dò font đã cài: so bề rộng chuỗi mẫu khi fallback sans-serif vs monospace —
    // nếu bằng nhau nghĩa là font X thật sự được dùng.
    isInstalled: function (fontName) {
      fontName = fontName.replace(/['"<>]/g, "");
      let body = document.body,
        probe = document.createElement("div"),
        installed = false;
      fontName &&
        ((probe.innerHTML =
          "<b style=\"display:inline !important; width:auto !important; font:normal 10px/1 'X',sans-serif !important\">mmmmmmmmwwwwwwww</b><b style=\"display:inline !important; width:auto !important; font:normal 10px/1 'X',monospace !important\">mmmmmmmmwwwwwwww</b>".replace(
            /X/g,
            fontName
          )),
        (probe.style.cssText = "position: absolute; visibility: hidden; display: block !important"),
        body.insertBefore(probe, body.firstChild),
        (fontName = probe.getElementsByTagName("b")),
        (installed = fontName[0].offsetWidth === fontName[1].offsetWidth),
        body.removeChild(probe)); // tham số fontName tái sử dụng làm danh sách <b> đo đạc
      return installed;
    },
  };
  $(document).ready(function () {
    UI.IS_SEGOE_UI_INSTALLED = UI.Font.isInstalled("Segoe UI");
  });
  // Patch jQuery.empty: diệt Draggable gắn trên phần tử trước khi xoá con (tránh leak GSAP).
  const originalEmpty = jQuery.fn.empty;
  jQuery.fn.empty = function () {
    const draggable = Draggable.get(this);
    null != draggable && draggable.kill();
    return originalEmpty.apply(this, arguments);
  };
  // Biến một panel thành vùng cuộn kéo được (scrollTop) bằng GSAP Draggable.
  UI.createDraggable = function (element) {
    const draggable = Draggable.get(element);
    null != draggable && draggable.kill();
    element.find(".ui-slider").attr("data-clickable", true);
    Draggable.create(element, {
      type: "scrollTop",
      onPress: function (event) {
        $(event.target).closest(".selectorButton").addClass("active");
      },
      onRelease: function (event) {
        $(event.target).closest(".selectorButton").removeClass("active");
      },
      edgeResistance: 0.75,
      throwProps: true,
      cursor: "auto",
    });
  };
})();

publishRuntime({
  get UI() {
    return UI;
  },
  set UI(value) {
    UI = value;
  },
});

export { UI };
