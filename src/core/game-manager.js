/**
 * GameManager — "bộ não" điều phối toàn game: vòng lặp thời gian (draw loop +
 * tick listeners), máy trạng thái phát triển game (CreateGame → GameDefinition
 * → PickWorkItems → ExecuteWorkItems → ReleaseGame → Idle), save/load slot,
 * research/training/engine/contract, pause/resume, tốc độ game, game over.
 *
 * Global: `GameManager` (VERSION 10 = version format save hiện tại).
 *
 * CẢNH BÁO FORMAT SAVE: object ghi trong save() (gameTime, timeModifier, state,
 * currentResearches, missionXP, featureXP…) + header slot là format save game.
 * Các tên ghg0–ghg7 là tên nội bộ TechTycoon (chống crack/analytics) — KHÔNG đổi.
 *
 * Phụ thuộc chính: Company/Game/Character, General (tick tuần), Missions,
 * Research, Training, DataStore, SavegameMigrator, UI, VisualsManager,
 * CanvasManager, createjs, TechTycoon (mod API events).
 */

import { Logger } from "./logger.js";
import { GameFlags } from "../boot/game-flags.js";
import { State } from "./state-machine.js";
import { publishRuntime, runtimeGlobals } from "../runtime/compatibility.js";

let GameManager = { VERSION: 10 };
(function () {
  let manager,
    beginNewGame,
    payResearchCost,
    applyWorkstationResearchOutput,
    completeTraining,
    triggerGameOver;

  // Khởi tạo trạng thái runtime từ object save đã parse (sau khi migrate version).
  // onSuccess/onError: callback cho flow load. QUIRK gốc: tham số data bị gán đè
  // khi cần migrate (data = SavegameMigrator.migrate(data)).
  function initializeLoadedGame(data, onSuccess, onError) {
    let i, allMissions;

    try {
      $("#splashScreen").remove();
      TechTycoon.fire(manager, TechTycoon.eventKeys.saves.loading, { data: data });
      runtimeGlobals.Missions.getAllMissions().forEach((item) => {
        item.experience = 0;
      });
      runtimeGlobals.Research.getAllItems().forEach((item) => {
        item.experience = 0;
      });
      data.version != manager.VERSION && (data = runtimeGlobals.SavegameMigrator.migrate(data));
      manager.loadInProgress = true;
      manager.gameTime = data.gameTime;
      manager.playerPause = data.playerPause;
      manager.systemPause = false;
      manager._timeModifier = data.timeModifier;
      manager._oldTimeModifier = data.oldTimeModifier;
      manager.company = runtimeGlobals.Company.load(data.company);
      manager.company.slot ? $("#mainBackground").fadeIn() : $("#mainBackground").fadeOut();
      manager.state = data.state;
      manager.currentMission = data.currentMission;
      manager.currentResearches = data.currentResearches;
      manager.currentResearches || (manager.currentResearches = []);
      // Nối lại research đang dở với đúng nhân viên (research được closure giữ tham chiếu).
      for (i = 0; i < manager.currentResearches.length; i++) {
        let research = manager.currentResearches[i];
        manager.company.staff
          .filter((staffMember) => {
            return staffMember.id === research.staffId;
          })
          .forEach((staffMember) => {
            staffMember.currentResearch = research;
          });
      }
      manager.currentEngineDev = data.currentEngineDev;
      manager.currentHwProject = data.currentHwProject;
      manager.currentRnDProject = data.currentRnDProject;
      manager.currentContract = data.currentContract;
      manager.uiSettings = data.uiSettings;
      manager.flags = data.flags;
      manager.flags || (manager.flags = {});
      manager.spawnedPoints = data.spawnedPoints;
      // Trả XP đã tích luỹ về cho mission definitions (XP nằm ngoài object company).
      const missionXP = data.missionXP;
      if (missionXP)
        for (allMissions = runtimeGlobals.Missions.getAllMissions(), i = 0; i < missionXP.length; i++) {
          let xpEntry = missionXP[i],
            mission = allMissions.first(function (item) {
              return item.id === xpEntry.id;
            });
          mission && ((mission.experience = xpEntry.xp), (mission.percentage = xpEntry.percentage));
        }
      const featureXP = data.featureXP;
      featureXP &&
        featureXP.forEach((item) => {
          runtimeGlobals.FeatureSerializer.load(item);
        });
      manager.currentFeature = data.currentFeature;
      manager.plannedFeatures = null;
      data.plannedFeatures &&
        (manager.plannedFeatures = data.plannedFeatures.map((item) => {
          return runtimeGlobals.CompanyFeatureSerializer.load(item);
        }));
      manager.gameId = Math.random();
      TechTycoon.fire(manager, TechTycoon.eventKeys.saves.loaded);
      onSuccess && onSuccess();
    } catch (error) {
      (Logger.LogError(
        "Could not initialize loaded game! ",
        error,
        "Could not initialize loaded game".localize()
      ),
        onError && onError(error));
    }
  }
  manager = GameManager;
  manager.gameId = Math.random(); // đổi mỗi lần load/new game — chặn callback của ván cũ
  manager.company = undefined;
  manager.init = function () {
    manager._initKeyboardShortcuts();
  };
  // ghg* giữ tên public cũ, nhưng bản local luôn là bản đầy đủ và không gọi Store/remote.
  manager.ghg3 = function () {
    return null;
  };
  manager.ghg0 = function () {
    return false;
  };
  manager.ghg1 = function () {
    return false;
  };
  manager.isSupporter = function () {
    return !manager.ghg2();
  };
  manager.ghg2 = function () {
    return false;
  };
  // Phím tắt chính: ←/→ cuộn zone; `(192) pause; 1/2/3/4 đổi tốc độ game.
  // Phím debug còn lại: 5 tốc độ 100x, R test save/load, S save, L load.
  manager._initKeyboardShortcuts = function () {
    window.onkeyup = function (event) {
      if (!event.srcElement || "INPUT" !== event.srcElement.nodeName) {
        if (!runtimeGlobals.UI.isModalContentOpen())
          switch (event.which) {
            case 37:
              runtimeGlobals.VisualsManager.scrollToNextZone(-1);
              break;
            case 39:
              runtimeGlobals.VisualsManager.scrollToNextZone(1);
          }
        const isDebug = GameFlags.ghg6;
        switch (event.which) {
          case 192:
            GameManager.togglePause(true);
            break;
          case 49:
            GameManager.setGameSpeed("slow");
            break;
          case 50:
            GameManager.setGameSpeed("normal");
            break;
          case 51:
            GameManager.setGameSpeed("fast");
            break;
          case 52:
            GameManager.setGameSpeed("super-fast");
            break;
          case 53:
            isDebug && GameManager.setGameSpeed("extra-fast");
            break;
          case 82:
            isDebug && GameManager.testSaveLoad();
            break;
          case 83:
            isDebug && manager.save("auto");
            break;
          case 76:
            isDebug && manager.reload("auto");
        }
      }
    };
  };
  manager.testSaveLoad = function () {
    manager.save("auto");
    manager.reload("auto");
  };
  manager._hasDialogNotification = function (header) {
    const company = manager.company;
    const hasHeader = function (items) {
      if (!items) return false;
      for (let i = 0; i < items.length; i++) if (items[i] && header === items[i].header) return true;
      return false;
    };
    return !!(company && (hasHeader(company.notifications) || hasHeader(company.activeNotifications)));
  };
  // Các dialog phát triển game là trạng thái chuyển tiếp, không phải dữ liệu gameplay
  // riêng. Nếu người chơi lưu/thoát khi dialog đang mở, save có thể chỉ còn state
  // GameDefinition/ReleaseGame + currentGame; khi load lại phải dựng lại notification
  // sentinel để UI tự mở đúng dialog thay vì rơi mất về màn hình chính.
  manager._restoreTransientDialogNotifications = function () {
    const company = manager.company;
    if (!company || !company.currentGame) return;
    manager.state === State.GameDefinition &&
      !manager._hasDialogNotification("{GameDefinition}") &&
      company.activeNotifications.push(new runtimeGlobals.Notification("{GameDefinition}", "", "", 0));
    if (manager.state === State.ReleaseGame) {
      const releaseHeader =
        company.currentGame.flags && "releasePlanning" === company.currentGame.flags.releaseDialogStage
          ? "{ReleasePlanning}"
          : "{ReleaseGame}";
      !manager._hasDialogNotification(releaseHeader) &&
        company.activeNotifications.push(new runtimeGlobals.Notification(releaseHeader, "", "", 0));
    }
  };
  // Load lại slot: đóng dialog, load data, nạp resource đúng level văn phòng,
  // dựng lại visual (dev bar, research, engine, contract) rồi resume/pause như cũ.
  // immediate = bỏ transition + không delay 800ms (dùng khi continue từ menu).
  manager.reload = function (slot, onSuccess, onError, immediate) {
    immediate || runtimeGlobals.UI.fadeInTransitionOverlay();
    runtimeGlobals.UI.closeAllDialogs();
    runtimeGlobals.UI.currentCloseCallback = null;
    manager.pause(true, false);
    const doReload = function () {
      manager.load(
        slot,
        function () {
          const level = manager.company.currentLevel,
            unusedResources = runtimeGlobals.ResourceKeys.getLevelResources.apply(
              runtimeGlobals.ResourceKeys,
              [1, 2, 3, 4].except([level])
            );
          runtimeGlobals.FlippingCounter.init();
          runtimeGlobals.GameDev.ResourceManager.removeResources(unusedResources);
          runtimeGlobals.GameDev.ResourceManager.ensureResources(
            runtimeGlobals.ResourceKeys.getLevelResources(level),
            function () {
              runtimeGlobals.SplashScreen.removeSplashScreen() &&
                runtimeGlobals.Sound.playBackgroundMusic();
              runtimeGlobals.VisualsManager.reset();
              if (
                manager.state === State.ExecuteWorkItems ||
                manager.state === State.PickWorkItems ||
                manager.state === State.ReleaseGame ||
                0 < manager.spawnedPoints
              )
                (manager.state != State.ReleaseGame &&
                  (runtimeGlobals.VisualsManager.gameStatusBar.startDevelopment(),
                  manager.updateCurrentHypePoints()),
                  manager.currentFeature &&
                    ("preparation" === manager.currentFeature.missionType
                      ? runtimeGlobals.VisualsManager.gameStatusBar.updateStatusMessage(
                          "Starting ...".localize()
                        )
                      : "BugFixing" === manager.currentFeature.missionType
                        ? runtimeGlobals.VisualsManager.gameStatusBar.updateStatusMessage(
                            "Finishing ...".localize()
                          )
                        : runtimeGlobals.VisualsManager.gameStatusBar.updateStatusMessage(
                            manager.currentFeature.id
                          )));
              if (0 < manager.currentResearches.length)
                for (let i = 0; i < manager.company.staff.length; i++)
                  manager.company.staff[i].state === runtimeGlobals.CharacterState.Researching &&
                    runtimeGlobals.VisualsManager.getCharacterOverlay(
                      manager.company.staff[i]
                    ).startResearching();
              manager.currentEngineDev && runtimeGlobals.VisualsManager.startCreateEngine();
              manager.currentContract &&
                "gameContract" != manager.currentContract.type &&
                runtimeGlobals.VisualsManager.startContract();
              const finishReload = function () {
                manager.systemPause ? manager.pause(true) : manager.resume(true);
                manager.playerPause ? manager.pause(false) : manager.resume(false);
                manager._restoreTransientDialogNotifications();
                manager.state == State.ReleaseGame &&
                  manager.company &&
                  !manager.company.currentGame &&
                  !manager._hasDialogNotification("{ReleaseGame}") &&
                  manager.notifyIdleState();
                manager.state == State.ReleaseGame ||
                (manager.state == State.PickWorkItems &&
                  manager.company &&
                  manager.company.activeNotifications &&
                  manager.company.activeNotifications.first(function (item) {
                    return "{FeatureList}" === item.header;
                  }))
                  ? manager.showPendingNotifications()
                  : manager.transitionToState(manager.state);
                onSuccess && onSuccess();
                manager.loadInProgress = false;
              };
              runtimeGlobals.UI.isTransitionVisible
                ? runtimeGlobals.UI.fadeOutTransitionOverlay(function () {
                    finishReload();
                  })
                : finishReload();
            }
          );
        },
        onError
      );
    };
    immediate ? doReload() : setTimeout(doReload, 800);
  };
  // Save mới nhất (theo saveTime) trong các slot — dùng cho nút Continue.
  manager.getGameToContinue = function () {
    let saves, newest, i;
    for (saves = GameManager.getSaveGames(), newest = null, i = 0; i < saves.length; i++)
      saves[i] && (!newest || newest.saveTime < saves[i].saveTime) && (newest = saves[i]);
    return newest;
  };
  manager.continueGame = function () {
    const saveGame = GameManager.getGameToContinue();
    saveGame &&
      runtimeGlobals.UI.fadeInTransitionOverlay(function () {
        runtimeGlobals.SplashScreen.removeSplashScreen();
        GameManager.reload(
          saveGame.slot,
          function () {
            runtimeGlobals.Sound.playBackgroundMusic();
            GameManager.resume(true);
          },
          function () {
            GameManager.startNewGame();
          },
          true
        );
      });
  };
  manager.startNewGame = function () {
    runtimeGlobals.GameDev.ResourceManager.removeResources(
      runtimeGlobals.ResourceKeys.getLevelResources(2, 3, 4)
    );
    runtimeGlobals.GameDev.ResourceManager.ensureResources(
      runtimeGlobals.ResourceKeys.getLevelResources(1),
      function () {
        runtimeGlobals.SplashScreen.removeSplashScreen();
        runtimeGlobals.Sound.playBackgroundMusic();
        beginNewGame();
      }
    );
  };
  // Khởi động ván mới sau khi resource level 1 sẵn sàng: setup company + chuỗi
  // notification chào mừng + tutorial; tên company đặc biệt thì mở achievement.
  beginNewGame = function () {
    runtimeGlobals.UI.closeAllDialogs();
    runtimeGlobals.UI.currentCloseCallback = null;
    manager.useKnowledgeAnswered = undefined;
    $("#mainBackground").fadeOut();
    $("foregroundCanvas").hide();
    manager._setupNewGame();
    runtimeGlobals.Media.createWelcomeNotifications();
    manager.showPendingNotifications(function () {
      runtimeGlobals.Tutorial.AppbarAndHelp();
      manager.showPendingNotifications(function () {
        runtimeGlobals.Tutorial.createdCompany();
        manager.showPendingNotifications(function () {
          "Tech Industry Labs" == manager.company.name
            ? runtimeGlobals.Achievements.activate(runtimeGlobals.Achievements.admirer)
            : runtimeGlobals.Achievements.hasAchieved(runtimeGlobals.Achievements.fanBoy) ||
              -1 == runtimeGlobals.RealCompanyNames.indexOf(manager.company.name) ||
              runtimeGlobals.Achievements.activate(runtimeGlobals.Achievements.fanBoy);
        });
      });
    });
  };
  // Dựng company mới tinh: seed RNG, 70k tiền, 4 topic đầu, feature miễn phí
  // (research duration 0), reset trạng thái manager rồi chạy tuần 0.
  manager._setupNewGame = function () {
    const company = new runtimeGlobals.Company(manager.companyName);
    company.uid = manager.getGUID();
    company.seed = Math.floor(65535 * Math.random());
    company._mersenneTwister = new MersenneTwister(company.seed);
    company.slot = manager.slot;
    company.cash = 7e4;
    manager.flags = { gameLengthModifier: 1.16667 }; // ~35 năm chơi (nhân thời lượng chuẩn 30 năm)
    company.topics = runtimeGlobals.General.getTopicOrder(company).slice(0, 4);
    for (let allResearch = runtimeGlobals.Research.getAllItems(), i = 0; i < allResearch.length; i++)
      allResearch[i].duration || company.features.push(allResearch[i]);
    manager.currentEngineDev = null;
    manager.currentHwProject = null;
    manager.currentRnDProject = null;
    manager.currentContract = null;
    manager.currentFeature = null;
    manager.currentResearches = [];
    manager.plannedFeatures = null;
    manager.company = company;
    manager.gameTime = 0;
    manager.playerPause = false;
    manager.systemPause = false;
    manager._timeModifier = 1;
    manager.uiSettings = runtimeGlobals.UI.createDefaultUISettings();
    runtimeGlobals.Missions.getAllMissions().forEach((item) => {
      item.experience = 0;
    });
    runtimeGlobals.Research.getAllItems().forEach((item) => {
      item.experience = 0;
    });
    manager.spawnedPoints = 0;
    runtimeGlobals.General.proceedOneWeek(manager.company);
    manager.gameId = manager.company.getRandom();
    runtimeGlobals.VisualsManager.reset();
    GameManager.state = State.GameStarting;
    TechTycoon.fire(manager, TechTycoon.eventKeys.saves.newGame);
  };
  manager.decreaseSpawnedPoints = function () {
    0 < manager.spawnedPoints && manager.spawnedPoints--;
  };
  manager.increaseSpawnedPoints = function () {
    manager.spawnedPoints++;
  };
  // Hết việc ở state hiện tại -> tự chuyển state kế trong pipeline dev.
  // QUIRK gốc: hàm không nhận tham số nhưng có chỗ gọi notifyIdleState(State.PickWorkItems) — đối số bị bỏ qua.
  manager.notifyIdleState = function () {
    switch (manager.state) {
      case State.CreateGame:
      case State.GameDefinition:
        manager.transitionToState(State.PickWorkItems);
        break;
      case State.PickWorkItems:
        manager.transitionToState(State.ExecuteWorkItems);
        break;
      case State.ExecuteWorkItems:
        manager.transitionToState(State.PickWorkItems);
        break;
      case State.ReleaseGame:
        manager.transitionToState(State.Idle);
        break;
      case State.Idle:
        break;
      default:
        throw "unexpected state: " + manager.state;
    }
  };
  manager.state = undefined;
  manager.isIdle = function () {
    return manager.state === State.Idle;
  };
  // Máy trạng thái pipeline dev. Trước khi chuyển: nếu còn notification chờ thì
  // hiện hết rồi mới chuyển (trừ khi đang ReleaseGame). Theo featureLog count:
  // 0 = mission chuẩn bị; <= mainMissionCount = các stage dev; < mainMissionCount+2 = pha sửa bug;
  // >= mainMissionCount+2 = dev xong -> ReleaseGame. mainMissionCount = 9 (Small/Medium) hoặc 12 (Large/AAA/MMO).
  // tmpG là thanh ghi: chi phí game -> danh sách staff idle -> featureLog count.
  manager.transitionToState = function (newState) {
    let tmpG, i;

    if (
      GameManager.state != State.ReleaseGame &&
      (manager.company.calculateCurrentNofitications(), 0 < manager.company.activeNotifications.length)
    ) {
      manager.showPendingNotifications(function () {
        manager.transitionToState(newState);
      });
      return;
    }
    newState === State.CreateGame &&
      ((manager.state = newState),
      manager.flags.sequel
        ? runtimeGlobals.Tutorial.createSequel()
        : runtimeGlobals.Tutorial.createGame(),
      -1 != manager.company.researchCompleted.indexOf(runtimeGlobals.Research.TargetAudience) &&
        runtimeGlobals.Tutorial.targetAudience(),
      manager.company.createNewGame(),
      manager.currentContract && manager._setContractRequirements(manager.company.currentGame),
      (manager.state = State.GameDefinition),
      manager.transitionToState(State.GameDefinition));
    if (newState === State.GameDefinition)
      (manager.company.activeNotifications.push(
        new runtimeGlobals.Notification("{GameDefinition}", "", "", 0)
      ),
        manager.showPendingNotifications());
    else {
      if (newState === State.PickWorkItems) {
        if (manager.state === State.GameDefinition) {
          tmpG = manager.company.currentGame.costs;
          manager.company.cash -= tmpG; // trừ thẳng cash (không qua adjustCash)
          manager.company.cashLog.push({ amount: -tmpG, label: manager.company.currentGame.title });
          for (
            tmpG = manager.company.staff.filter((item) => {
              return item.state === runtimeGlobals.CharacterState.Idle;
            }),
              i = 0;
            i < tmpG.length;
            i++
          )
            tmpG[i].startWorking();
        }
        manager.state = newState;
        tmpG = manager.getDevFeatureLogCount();
        const mainMissionCount = manager.company.currentGame
          ? runtimeGlobals.General.getMainMissionCountForGame(manager.company.currentGame)
          : 9;
        0 == tmpG
          ? (runtimeGlobals.VisualsManager.gameStatusBar.updateStatusMessage(""),
            runtimeGlobals.VisualsManager.gameStatusBar.startDevelopment(),
            runtimeGlobals.VisualsManager.putConsoleToPedestal(),
            manager.executeFeatures([], runtimeGlobals.Missions.PreparationMission))
          : mainMissionCount >= tmpG
            ? manager.showFeatureList()
            : mainMissionCount + 2 > tmpG
              ? (manager.executeFeatures([], runtimeGlobals.Missions.BugFixingMission),
                (manager.company.currentGame.flags.releaseReady = true),
                runtimeGlobals.Tutorial.finishingPhase(0.2),
                runtimeGlobals.VisualsManager.updateReleaseReadyButton())
              : ((manager.company.currentGame.flags.devCompleted = true),
                manager.transitionToState(State.ReleaseGame));
      }
      newState === State.ExecuteWorkItems && ((manager.state = newState), manager.executeWorkItems());
      if (newState === State.ReleaseGame) {
        tmpG = manager.company.staff.filter((item) => {
          return (
            item.state === runtimeGlobals.CharacterState.Idle ||
            item.state === runtimeGlobals.CharacterState.Working
          );
        });
        for (i = 0; i < tmpG.length; i++) tmpG[i].endWorking();
        manager.state = State.ReleaseGame;
      }
      newState === State.Idle && (manager.state = newState);
    }
  };
  manager.gameDefinitionCancelled = function () {
    TechTycoon.fire(manager, TechTycoon.eventKeys.gameplay.gameDefinitionCanceled, {
      company: manager.company,
    });
    manager.company.currentGame = null;
    manager.currentContract && manager.contractCancelled();
    manager.transitionToState(State.Idle);
  };
  // 1 nhân viên báo hết việc: khi KHÔNG còn ai working (ngoài research) thì
  // ReleaseGame -> phát hành game; đang làm engine -> finishEngine.
  manager.workEnded = function (staffMember) {
    if (
      0 ===
      manager.company.staff.filter((item) => {
        return true === item.working && !item.currentResearch;
      }).length
    )
      if (manager.state === State.ReleaseGame) {
        if (
          manager.company.currentGame &&
          0 ===
            manager.company.notifications.count(function (item) {
              return "{ReleaseGame}" === item.header;
            }) &&
          (manager.releaseGame(),
          manager.company.calculateCurrentNofitications(),
          0 < manager.company.activeNotifications.length)
        ) {
          manager.showPendingNotifications(function () {
            manager.transitionToState(State.ReleaseGame);
          });
          return;
        }
      } else manager.currentEngineDev && manager.finishEngine();
    staffMember.currentResearch &&
      ((staffMember.currentResearch = null), manager.finishResearch(staffMember));
  };
  // Bắt đầu chạy hàng đợi plannedFeatures: reset progress + tính duration từng
  // feature, lấy feature đầu làm currentFeature (nếu chưa có cái đang dở).
  manager.executeWorkItems = function () {
    if (manager.plannedFeatures && 0 < manager.plannedFeatures.length) {
      manager.plannedFeatures.forEach((feature) => {
        feature.progress = 0;
        feature.duration = runtimeGlobals.General.getDuration(manager.company.currentGame, feature);
      });
      const game = manager.company.currentGame;
      game.featureLog || (game.featureLog = []);
      (manager.currentFeature && 1 > manager.currentFeature.progress) ||
        ((manager.currentFeature = manager.plannedFeatures.shift()),
        (manager.currentFeature.startTime = manager.gameTime));
    } else manager.currentFeature || manager.notifyIdleState(State.PickWorkItems);
  };
  manager.currentFeature = null;
  manager.plannedFeatures = null;
  // Stage dev hiện tại (1/2/3/4) theo số mission đã xong; >= mainMissionCount trả undefined.
  manager.getCurrentDevStage = function () {
    const count = manager.getDevFeatureLogCount(),
      mainMissionCount = manager.company.currentGame
        ? runtimeGlobals.General.getMainMissionCountForGame(manager.company.currentGame)
        : 9;
    if (3 > count) return 1;
    if (6 > count) return 2;
    if (9 > count) return 3;
    if (mainMissionCount > count) return 4;
  };
  // Lên lịch các mission của stage hiện tại (missionSettings = % phân bổ từ
  // slider UI) + extraMission (Preparation/BugFixing). Đặt lại staff Working -> Idle.
  // Thanh ghi: tmpL = staff đang Working -> mảng mission stage; tmpD = chỉ số
  // vòng lặp -> số stage -> chỉ số vòng lặp.
  manager.executeFeatures = function (missionSettings, extraMission) {
    let tmpL, tmpD;

    for (
      tmpL = manager.company.staff.filter((item) => {
        return item.state === runtimeGlobals.CharacterState.Working;
      }),
        tmpD = 0;
      tmpD < tmpL.length;
      tmpD++
    )
      ((tmpL[tmpD].state = runtimeGlobals.CharacterState.Idle), (tmpL[tmpD].currentFeature = null));
    tmpL = [];
    manager.plannedFeatures = [];
    manager.company.currentGame.featureLog &&
      ((tmpD = manager.getCurrentDevStage()),
      1 == tmpD
        ? (tmpL = runtimeGlobals.Missions.Stage1Missions)
        : 2 == tmpD
          ? (tmpL = runtimeGlobals.Missions.Stage2Missions)
          : 3 == tmpD
            ? (tmpL = runtimeGlobals.Missions.Stage3Missions)
            : 4 == tmpD && (tmpL = runtimeGlobals.Missions.Stage4Missions));
    if (0 != missionSettings.length)
      for (tmpD = 0; tmpD < tmpL.length; tmpD++)
        ((tmpL[tmpD].percentage = missionSettings[tmpD].percentage),
          manager.plannedFeatures.push({
            type: "focus",
            id: tmpL[tmpD].id,
            missionType: "mission",
          }));
    extraMission &&
      manager.plannedFeatures.push({
        type: "focus",
        id: extraMission.id,
        missionType: extraMission.missionType,
      });
    manager.transitionToState(State.ExecuteWorkItems);
  };
  // Cuộc thi lập trình (decision piracy-legal). QUIRK gốc: tham số researchItem
  // bị tái sử dụng làm instance; tham số thứ 3 (staff) KHÔNG được dùng —
  // startResearch luôn lấy nhân viên đang chọn trong UI.
  manager.codingContest = function (researchItem, researchType, unusedStaff) {
    researchItem = {
      id: researchItem.id,
      type: researchType,
      progress: 0,
      duration: researchItem.duration,
      isTraining: researchItem.isTraining,
    };
    manager.currentResearches.push(researchItem);
    manager.startResearch(researchItem);
  };
  // Bắt đầu 1 research/training: trừ chi phí, tạo instance tiến độ, gán cho nhân viên đang chọn.
  manager.research = function (researchItem, researchType) {
    payResearchCost(researchItem);
    const research = {
      id: researchItem.id,
      type: researchType,
      progress: 0,
      duration: runtimeGlobals.Research.getDuration(researchItem),
      isTraining: researchItem.isTraining,
      progressColor: researchItem.progressColor,
    };
    manager.currentResearches.push(research);
    manager.startResearch(research);
    TechTycoon.fire(manager, TechTycoon.eventKeys.gameplay.researchStarted, {
      company: manager.company,
      researchItem: research,
    });
  };
  let preferredLanguage;
  manager.getPreferredLanguage = function () {
    undefined == preferredLanguage &&
      ((preferredLanguage = runtimeGlobals.DataStore.getValue("language")),
      undefined == preferredLanguage && manager.setPreferredLanguage("en"));
    return preferredLanguage;
  };
  manager.setPreferredLanguage = function (language) {
    runtimeGlobals.DataStore.setValue("language", language);
    try {
      runtimeGlobals.UI &&
        (runtimeGlobals.UI.showLocalizationCredits(
          language,
          $("#localizationCredits"),
          $(".localizationDiscussion")
        ),
        runtimeGlobals.UI.showLocalizationCredits(
          language,
          $("#localizationCreditsAudioHtml"),
          $(".localizationDiscussionAudioHtml")
        ));
    } catch (error) {}
    preferredLanguage = language;
  };
  let hintsEnabled;
  // DataStore có thể trả boolean hoặc chuỗi "true" — chuẩn hoá về boolean.
  manager.areHintsEnabled = function () {
    undefined == hintsEnabled &&
      ((hintsEnabled = runtimeGlobals.DataStore.getValue("hintsEnabled")),
      undefined == hintsEnabled
        ? (manager.setHintsEnabled(true), (hintsEnabled = true))
        : (hintsEnabled = true == hintsEnabled || "true" == hintsEnabled));
    return hintsEnabled;
  };
  manager.setHintsEnabled = function (enabled) {
    runtimeGlobals.DataStore.setValue("hintsEnabled", enabled);
    hintsEnabled = enabled;
  };
  // Nghiên cứu topic mới. QUIRK gốc: tham số topic bị tái sử dụng làm instance research.
  manager.researchTopic = function (topic) {
    const topicResearch = runtimeGlobals.Research.ResearchTopicItem;
    payResearchCost(topicResearch);
    topic = {
      id: topicResearch.id,
      type: "research",
      topicId: topic.id,
      progress: 0,
      duration: runtimeGlobals.Research.ResearchTopicItem.duration,
    };
    manager.currentResearches.push(topic);
    manager.startResearch(topic);
    TechTycoon.fire(manager, TechTycoon.eventKeys.gameplay.researchStarted, {
      company: manager.company,
      researchItem: topic,
    });
  };
  // Trừ research points (luôn) + tiền (nếu research có giá tiền).
  payResearchCost = function (researchItem) {
    manager.company.researchPoints -= runtimeGlobals.Research.getPointsCost(researchItem);
    runtimeGlobals.VisualsManager.updatePoints();
    const cashCost = runtimeGlobals.Research.getResearchCost(researchItem);
    cashCost && manager.company.adjustCash(-cashCost, researchItem.name);
  };
  manager.startResearch = function (research) {
    const staffMember = manager.company.staff.first(function (item) {
      return item.id === GameManager.uiSettings.selectedChar;
    });
    if (!staffMember) throw "no worker selected for research";
    staffMember.startWorking();
    staffMember.state = runtimeGlobals.CharacterState.Researching;
    research.staffId = staffMember.id;
    staffMember.currentResearch = research;
    staffMember.currentFeature = null;
    staffMember.resetLeftOverPoints();
    runtimeGlobals.VisualsManager.getCharacterOverlay(staffMember).startResearching();
  };
  manager.decreaseBugs = function (amount) {
    manager.company.currentGame &&
      ((manager.company.currentGame.bugs -= amount),
      runtimeGlobals.VisualsManager.gameStatusBar.updatePoints());
  };
  manager.increaseResearchProgress = function (staffMember, delta) {
    const research = GameManager.currentResearches.first(function (item) {
      return item.staffId === staffMember.id;
    });
    research.progress = (research.progress + delta).clamp(0, 1);
    1 === research.progress &&
      (manager.currentFeature || manager.currentEngineDev
        ? manager.finishResearch(staffMember, research)
        : staffMember.endWorking());
  };
  // Hoàn tất research của 1 nhân viên: training -> completeTraining; "New Topic"
  // -> thêm topic; còn lại -> chuyển từ availableResearch sang researchCompleted,
  // thông báo/say + chạy complete() của item.
  // QUIRK gốc: biến research (instance tiến độ) bị GÁN ĐÈ bằng definition ở nhánh
  // else (research = tmpL = ...) — event researchCompleted nhận definition.
  // tmpL: topic tìm được (nhánh New Topic) HOẶC research definition (nhánh else).
  manager.finishResearch = function (staffMember) {
    let tmpL, iconUrl, notification;

    runtimeGlobals.VisualsManager.levelOverlay.startWaterCooler();
    let research = manager.currentResearches.first(function (item) {
      return item.staffId === staffMember.id;
    });
    runtimeGlobals.VisualsManager.getCharacterOverlay(staffMember).finishResearching();
    staffMember.state = runtimeGlobals.CharacterState.Idle;
    manager.currentResearches.remove(research);
    staffMember.currentResearch = null;
    if ("training" === research.type || "specialTraining" === research.type)
      completeTraining(staffMember, research);
    else {
      if ("New Topic" === research.id) {
        tmpL = runtimeGlobals.Topics.topics.first(function (item) {
          return item.id === research.topicId;
        });
        if (1 < manager.company.currentLevel)
          (runtimeGlobals.VisualsManager.getCharacterOverlay(staffMember).saySomething(
            "Completed: ".localize("research is completed, research name is added") + tmpL.name
          ),
            1 == GameManager.company.flags.currentZone &&
              runtimeGlobals.Sound.playSoundOnce("research", 0.3));
        else {
          ((iconUrl = tmpL.iconUrl
            ? tmpL.iconUrl
            : "./images/topic icons/icon_topic_{0}.png".format(tmpL.id.toLowerCase())),
            (notification = new runtimeGlobals.Notification(
              "Research complete".localize("heading"),
              "You have successfully researched a new topic: '{0}'.".localize().format(tmpL.name)
            )));
          notification.sound = "research";
          notification.volume = 0.3;
          notification.previewImage = iconUrl;
          notification.type = runtimeGlobals.NotificationType.Others;
          manager.company.notifications.push(notification);
        }
        manager.company.topics.push(tmpL);
      } else
        ((research = tmpL =
          manager.company.availableResearch.first(function (item) {
            return item.id === research.id;
          })),
          manager.company.availableResearch.remove(tmpL),
          manager.company.researchCompleted.push(tmpL),
          1 < manager.company.currentLevel
            ? (runtimeGlobals.VisualsManager.getCharacterOverlay(staffMember).saySomething(
                "Completed: ".localize("research is completed, research name is added") + tmpL.name
              ),
              1 == GameManager.company.flags.currentZone &&
                runtimeGlobals.Sound.playSoundOnce("research", 0.3))
            : ((notification = new runtimeGlobals.Notification(
                "Research complete".localize("heading"),
                "You have successfully researched '{0}'.".localize().format(tmpL.name)
              )),
              (notification.sound = "research"),
              (notification.volume = 0.3),
              (notification.type = runtimeGlobals.NotificationType.Others),
              (notification.previewImage = "./images/notificationIcons/icon_notification_research.png"),
              manager.company.notifications.push(notification)),
          tmpL === runtimeGlobals.Research.CustomEngine
            ? runtimeGlobals.Tutorial.researchedCustomEngine()
            : 0 != runtimeGlobals.Research.getEnginePoints(tmpL) &&
              runtimeGlobals.Tutorial.researchedEnginePart(),
          tmpL.complete && tmpL.complete());
      applyWorkstationResearchOutput(staffMember, research);
      TechTycoon.fire(manager, TechTycoon.eventKeys.gameplay.researchCompleted, {
        company: manager.company,
        researchItem: research,
      });
      runtimeGlobals.Research.checkForNewResearch();
      manager.autoSave();
    }
  };
  applyWorkstationResearchOutput = function (staffMember, research) {
    if (!research || "training" === research.type || "specialTraining" === research.type) return;
    const outputFactor =
        undefined !== research.workstationOutputFactor
          ? research.workstationOutputFactor
          : runtimeGlobals.WorkstationService.getStaffResearchHardwareStatus(
              manager.company,
              staffMember,
              research
            ).modifiers.outputFactor,
      outputPoints = Math.floor(10 * outputFactor),
      definition =
        manager.company.researchCompleted && manager.company.researchCompleted.first
          ? manager.company.researchCompleted.first(function (item) {
              return item.id === research.id;
            })
          : null;
    if (definition && definition.showXPGain) {
      definition.experience || (definition.experience = 0);
      definition.experience += outputPoints;
    }
    research.workstationOutputPoints = outputPoints;
    research.workstationOutputFactor = outputFactor;
  };
  // Hoàn tất training: cập nhật cờ lịch sử training của nhân viên, chạy complete(),
  // ghi knowledge nếu là skill training.
  completeTraining = function (staffMember, research) {
    const training = runtimeGlobals.Training.getAllTrainings().first(function (item) {
      return item.id === research.id;
    });
    staffMember.finishTraining(training);
    training && training.complete && training.complete(staffMember);
    training.isSkillTraining && runtimeGlobals.Knowledge.setTrainingKnowledge(training);
    TechTycoon.fire(manager, TechTycoon.eventKeys.gameplay.trainingFinished, {
      staff: staffMember,
      training: training,
    });
    runtimeGlobals.Research.checkForNewResearch();
    manager.autoSave();
    manager.showPendingNotifications();
  };
  manager.currentEngineDev = null;
  // Bắt đầu làm engine mới từ các part đã chọn. Thanh ghi: tmpL = tổng chi phí
  // -> staff idle; tmpD = tổng điểm tech -> chỉ số vòng lặp.
  manager.createEngine = function (engineName, parts) {
    if (!manager.currentEngineDev) {
      let tmpL = parts.sum(function (part) {
          return runtimeGlobals.Research.getEngineCost(part);
        }),
        tmpD = parts.sum(function (part) {
          return runtimeGlobals.Research.getEnginePoints(part);
        });
      runtimeGlobals.Tutorial.creatingEngine();
      manager.company.adjustCash(-tmpL, engineName);
      manager.currentEngineDev = {
        name: engineName,
        progress: 0,
        cost: tmpL,
        technologyPoints: tmpD,
        remainingPoints: tmpD,
        remainingPointsDisplay: tmpD,
        parts: parts,
        currentPart: parts[0],
      };
      runtimeGlobals.VisualsManager.startCreateEngine();
      tmpL = manager.company.staff.filter((item) => {
        return item.state === runtimeGlobals.CharacterState.Idle;
      });
      for (tmpD = 0; tmpD < tmpL.length; tmpD++) tmpL[tmpD].startWorking();
      TechTycoon.fire(manager, TechTycoon.eventKeys.gameplay.engineStarted, {
        company: manager.company,
      });
    }
  };
  manager.increaseEnginePoints = function () {
    manager.currentEngineDev && manager.currentEngineDev.remainingPoints--;
  };
  // Điểm engine "hiển thị" giảm dần khi điểm bay tới đích: cập nhật progress,
  // xác định part đang làm, ghi efficiencyPoints cho part (theo level/techLevel
  // của nhân viên); hết điểm hiển thị -> finishEngine hoặc cho staff nghỉ.
  // Thanh ghi: tmpL = tổng điểm tech -> part hiện tại; tmpD = số điểm đã làm
  // -> đóng góp efficiency -> danh sách staff CreateEngine.
  manager.increaseDisplayEnginePoints = function (staffMember, amount) {
    let tmpL, tmpD, pointsSum, i;

    if (manager.currentEngineDev) {
      manager.currentEngineDev.remainingPointsDisplay -= amount;
      0 > manager.currentEngineDev.remainingPointsDisplay &&
        (manager.currentEngineDev.remainingPointsDisplay = 0);
      ((tmpL = manager.currentEngineDev.technologyPoints),
        (tmpD = Math.abs(
          manager.currentEngineDev.remainingPointsDisplay - manager.currentEngineDev.technologyPoints
        )));
      manager.currentEngineDev.progress = tmpD / tmpL;
      // Tìm part hiện tại: part đầu tiên mà tổng điểm cộng dồn >= số điểm đã làm.
      for (
        pointsSum = 0, tmpL = null, i = 0;
        i < manager.currentEngineDev.parts.length &&
        !(
          (tmpL = manager.currentEngineDev.parts[i]),
          (pointsSum += runtimeGlobals.Research.getEnginePoints(tmpL)),
          tmpD <= pointsSum
        );
        i++
      );
      tmpL.techLevel &&
        staffMember &&
        (tmpL.efficiencyPoints || (tmpL.efficiencyPoints = []),
        (tmpD = staffMember.getLevelF() / tmpL.techLevel),
        (tmpD *= (staffMember.efficiency + 0.2).clamp(0.5, 1)),
        (tmpD *= runtimeGlobals.WorkstationService.getStaffEngineHardwareStatus(
          manager.company,
          staffMember,
          manager.currentEngineDev
        ).modifiers.outputFactor),
        staffMember.onFire && (tmpD += 0.1 + 0.2 * manager.company.getRandom()),
        tmpL.efficiencyPoints.push(tmpD));
      manager.currentEngineDev.currentPart = tmpL;
      runtimeGlobals.VisualsManager.updateEngineStatus();
      if (0 >= manager.currentEngineDev.remainingPointsDisplay)
        if (manager.currentFeature) manager.finishEngine();
        else
          for (
            tmpD = GameManager.company.staff.filter((item) => {
              return item.state === runtimeGlobals.CharacterState.CreateEngine;
            }),
              i = 0;
            i < tmpD.length;
            i++
          )
            tmpD[i].endWorking();
    }
  };
  // Chốt engine: tính efficiency trung bình từng part, tạo object engine mới
  // (id tăng dần), thêm part mới vào kho engineParts của company.
  // Thanh ghi: tmpA = currentEngineDev -> object engine hoàn chỉnh;
  // tmpL = part -> staff CreateEngine -> chỉ số vòng lặp -> part.
  manager.finishEngine = function () {
    let i, tmpL;

    let tmpA = manager.currentEngineDev;
    if (!(1 > tmpA.progress)) {
      for (i = 0; i < tmpA.parts.length; i++) {
        tmpL = tmpA.parts[i];
        tmpL.efficiencyPoints &&
          ((tmpL.efficiency = tmpL.efficiencyPoints.average()), (tmpL.efficiencyPoints = undefined));
      }
      tmpA = {
        id: manager.company.engines.length + 1,
        name: tmpA.name,
        parts: tmpA.parts,
        techLevel: tmpA.parts
          .filter((item) => {
            return undefined != item.techLevel;
          })
          .average(function (item) {
            return item.techLevel;
          }),
        costs: manager.currentEngineDev.cost,
        releaseWeek: manager.company.currentWeek,
      };
      manager.currentEngineDev = null;
      tmpL = manager.company.staff.filter((item) => {
        return item.state === runtimeGlobals.CharacterState.CreateEngine;
      });
      for (i = 0; i < tmpL.length; i++) tmpL[i].state = runtimeGlobals.CharacterState.Idle;
      manager.company.engines.push(tmpA);
      for (i = 0; i < tmpA.parts.length; i++) {
        for (
          tmpL = 0;
          tmpL < manager.company.engineParts.length &&
          tmpA.parts[i].id !== manager.company.engineParts[tmpL].id;
          tmpL++
        );
        tmpL === manager.company.engineParts.length &&
          ((tmpL = tmpA.parts[i]),
          tmpL.experience || (tmpL.experience = 0),
          manager.company.engineParts.push(tmpL));
      }
      manager.company.notifications.push(
        new runtimeGlobals.Notification(
          "Engine complete!".localize("heading"),
          "Your new game engine '{0}' is now complete!".localize().format(tmpA.name),
          { type: runtimeGlobals.NotificationType.AutoPopup }
        )
      );
      runtimeGlobals.Tutorial.firstEngine();
      runtimeGlobals.VisualsManager.finishEngine();
      TechTycoon.fire(manager, TechTycoon.eventKeys.gameplay.engineFinished, {
        company: manager.company,
        engine: tmpA,
      });
      manager.autoSave();
    }
  };
  // Feature khả dụng khi dev game = part khởi điểm + part của engine đã chọn +
  // research không tốn engine points đã hoàn thành + special items.
  // QUIRK gốc: tham số engine bị tái sử dụng làm danh sách research lọc được.
  manager.getAvailableGameFeatures = function (engine) {
    const features = [];
    features.addRange(runtimeGlobals.Research.StartEngineParts);
    engine &&
      features.addRange(
        engine.parts
          .map((part) => {
            return runtimeGlobals.General.getFeature(part.id);
          })
          .except(features)
      );
    engine = runtimeGlobals.Research.getAllItems().filter((item) => {
      return 0 === item.enginePoints && -1 != GameManager.company.researchCompleted.indexOf(item);
    });
    features.addRange(engine);
    features.addRange(GameManager.company.specialItems);
    return features;
  };
  // Chốt mission/feature hiện tại khi đã đạt 100% (hoặc game đã finished):
  // ghi vào featureLog (+ missionLog nếu là mission), lấy feature kế từ hàng đợi.
  manager.finishCurrentMission = function () {
    let i;

    const game = manager.company.currentGame,
      feature = manager.currentFeature;
    if (
      (1 === feature.progress || manager.company.currentGame.flags.finished) &&
      !feature.finished &&
      ("BugFixing" === feature.missionType ||
        0 === manager.spawnedPoints ||
        0 < manager.plannedFeatures.length)
    ) {
      for (i = 0; i < manager.company.staff.length; i++)
        manager.company.staff[i].currentFeature &&
          manager.currentFeature.id === manager.company.staff[i].currentFeature.id &&
          ((manager.company.staff[i].currentFeature = null),
          (manager.company.staff[i].state = runtimeGlobals.CharacterState.Idle));
      feature.finished = true;
      game.featureLog.push(manager.currentFeature);
      "feature" !== feature.type &&
        ((i = runtimeGlobals.General.getMission(feature.id)), game.missionLog.push(i));
      0 < manager.plannedFeatures.length
        ? (manager.currentFeature = manager.plannedFeatures.shift())
        : ((manager.currentFeature = null), manager.notifyIdleState());
    }
    TechTycoon.fire(manager, TechTycoon.eventKeys.gameplay.featureFinished, {
      company: manager.company,
      feature: feature,
    });
  };
  // Hiện hết notification đang chờ rồi gọi callback. Callback được bọc guard
  // gameId: nếu người chơi đã load/new game khác thì callback cũ bị bỏ qua.
  manager.showPendingNotifications = function (callback) {
    const company = manager.company;
    if (company) {
      const gameId = manager.gameId;
      if (callback) {
        const originalCallback = callback;
        callback = function () {
          gameId == manager.gameId && originalCallback && originalCallback();
        };
      }
      company.calculateCurrentNofitications();
      0 === company.activeNotifications.length
        ? callback && callback()
        : runtimeGlobals.UI.showNotifications(callback);
    }
  };
  manager.removeFromActiveNotifications = function (notification) {
    manager.company &&
      0 < manager.company.activeNotifications.length &&
      manager.company.activeNotifications.remove(notification);
  };
  manager.showBoothList = function (notification, callback) {
    runtimeGlobals.UI.showConferenceBoothList(notification, callback);
  };
  // Đẩy notification "{ReleaseGame}" (mở dialog phát hành) sau 0.5-0.8 tuần.
  manager.releaseGame = function () {
    if (
      0 ===
      manager.company.notifications.count(function (item) {
        return "{ReleaseGame}" === item.header;
      })
    ) {
      const delayWeeks = (0.5 + 0.3 * GameManager.company.getRandom()) / GameManager.SECONDS_PER_WEEK;
      runtimeGlobals.Tutorial.gameDevCompleted(delayWeeks);
      manager.company.notifications.push(
        new runtimeGlobals.Notification("{ReleaseGame}", "", "", delayWeeks)
      );
    }
  };
  // Đẩy notification "{FeatureList}" (chọn mission stage hiện tại) sau 0.5-0.8 tuần.
  // tmpA là thanh ghi: số tuần trễ -> object Notification.
  manager.showFeatureList = function () {
    manager.company.currentGame.state = runtimeGlobals.GameState.development;
    if (
      0 ===
      manager.company.notifications.count(function (item) {
        return "{FeatureList}" === item.header;
      })
    ) {
      let tmpA = (0.5 + 0.3 * GameManager.company.getRandom()) / GameManager.SECONDS_PER_WEEK;
      runtimeGlobals.Tutorial.devPhases(tmpA);
      manager.company.currentGame.isStaffResponsibilityEnabled() &&
        runtimeGlobals.Tutorial.staffResponsibility(tmpA);
      let stage = manager.getCurrentDevStage(),
        stageMissions;
      1 == stage
        ? (stageMissions = runtimeGlobals.Missions.Stage1Missions)
        : 2 == stage
          ? (stageMissions = runtimeGlobals.Missions.Stage2Missions)
          : 3 == stage
            ? ((stageMissions = runtimeGlobals.Missions.Stage3Missions),
              runtimeGlobals.Tutorial.additionalFeatures(tmpA))
            : 4 == stage && (stageMissions = runtimeGlobals.Missions.Stage4Missions);
      !manager.company.flags.missionHintsShown &&
        stageMissions.some((item) => {
          return runtimeGlobals.Knowledge.getMissionWeightingHint(
            runtimeGlobals.Missions.getMissionWithId(item.id),
            manager.company.currentGame
          );
        }) &&
        ((manager.company.flags.missionHintsShown = true), runtimeGlobals.Tutorial.missionHints(tmpA));
      tmpA = new runtimeGlobals.Notification("{FeatureList}", "", "", tmpA);
      tmpA.features = stageMissions;
      manager.company.notifications.push(tmpA);
      manager.showPendingNotifications();
    }
  };
  // Số mission "chính" đã hoàn thành của game hiện tại (mission/preparation/BugFixing).
  manager.getDevFeatureLogCount = function () {
    return manager.company.currentGame.featureLog
      ? manager.company.currentGame.featureLog.count(function (item) {
          return (
            "mission" === item.missionType ||
            "preparation" === item.missionType ||
            "BugFixing" === item.missionType
          );
        })
      : 0;
  };
  manager.isPaused = function (system) {
    return system ? manager.systemPause : manager.playerPause;
  };
  manager.isGamePaused = function () {
    return 0 === manager._timeModifier;
  };
  manager.togglePause = function (system) {
    (runtimeGlobals.UI.isModalContentOpen() && system) ||
      (manager.isPaused(system) ? manager.resume(system) : manager.pause(system));
  };
  manager.getGameSpeedName = function () {
    const modifier = 0 === manager._timeModifier ? manager._oldTimeModifier : manager._timeModifier;
    if (0.5 === modifier) return "slow";
    if (1 === modifier) return "normal";
    if (2.5 === modifier) return "fast";
    if (10 === modifier) return "super-fast";
    if (100 === modifier) return "extra-fast";
    return "custom";
  };
  manager.getGameSpeedLabel = function () {
    const speedName = manager.getGameSpeedName();
    if ("slow" === speedName) return "0.5x";
    if ("normal" === speedName) return "1x";
    if ("fast" === speedName) return "2.5x";
    if ("super-fast" === speedName) return "10x";
    if ("extra-fast" === speedName) return "100x";
    return "{0}x".format(manager._timeModifier);
  };
  // Tốc độ game: slow 0.5x, normal 1x, fast 2.5x, super 10x; extra 100x giữ cho debug.
  manager.setGameSpeed = function (speedName) {
    let modifier;
    if ("slow" === speedName) modifier = 0.5;
    else if ("normal" === speedName) modifier = 1;
    else if ("fast" === speedName) modifier = 2.5;
    else if ("super-fast" === speedName) modifier = 10;
    else if ("extra-fast" === speedName) {
      if (!GameFlags.ghg6) return;
      modifier = 100;
    }
    if (manager.isPaused(true)) {
      if (runtimeGlobals.UI.isModalContentOpen()) {
        manager._oldTimeModifier = modifier;
        runtimeGlobals.UI.updateGameSpeedIndicator && runtimeGlobals.UI.updateGameSpeedIndicator();
        return;
      }
      manager.resume(true);
    }
    manager._timeModifier = modifier;
    runtimeGlobals.UI.updateGameSpeedIndicator && runtimeGlobals.UI.updateGameSpeedIndicator();
  };
  // Pause: system (modal/hệ thống) hay player (người chơi bấm); showOverlay = hiện chữ "paused".
  manager.pause = function (system, showOverlay) {
    system &&
      showOverlay &&
      ($(document)
        .find("#gamePausedOverlay")
        .css("top", runtimeGlobals.CanvasManager.backgroundCanvas.height / 2 - 150),
      $(document).find("#gamePausedOverlay").css("opacity", 0).show().transit({ opacity: 1 }));
    system ? (manager.systemPause = true) : (manager.playerPause = true);
    0 < manager._timeModifier &&
      ((manager._oldTimeModifier = manager._timeModifier), (manager._timeModifier = 0));
    runtimeGlobals.UI.updateGameSpeedIndicator && runtimeGlobals.UI.updateGameSpeedIndicator();
  };
  // Resume: chỉ chạy lại thời gian khi không còn modal + cả 2 loại pause đều tắt.
  manager.resume = function (system, hideOverlay) {
    const panelOpen = runtimeGlobals.UI.isPanelOpen();
    !manager.playerPause &&
      system &&
      hideOverlay &&
      !panelOpen &&
      $(document)
        .find("#gamePausedOverlay")
        .transit({ opacity: 0 }, function () {
          $("#gamePausedOverlay").hide();
        });
    system && !panelOpen ? (manager.systemPause = false) : (manager.playerPause = false);
    runtimeGlobals.UI.isModalContentOpen() ||
      manager.systemPause ||
      manager.playerPause ||
      (manager._timeModifier = manager._oldTimeModifier);
    runtimeGlobals.UI.updateGameSpeedIndicator && runtimeGlobals.UI.updateGameSpeedIndicator();
  };
  // Save vào slot hiện tại của company, kèm overlay "game saved" mờ dần.
  manager.saveActualGame = function () {
    manager.company &&
      ($("#gameSavedOverlay").css("top", runtimeGlobals.CanvasManager.backgroundCanvas.height / 2 - 50),
      $("#gameSavedOverlay").css("opacity", 0).show().transit({ opacity: 1 }),
      manager.save(manager.company.slot, function () {
        $("#gameSavedOverlay").transit({ opacity: 0 }, 600, function () {
          $("#gameSavedOverlay").hide();
        });
      }));
  };
  // Serialize toàn bộ trạng thái vào slot: body save (JSON) + header save (key =
  // tên slot, chứa name/cash/fans/tuần/mods/date để vẽ danh sách save).
  // QUIRK: data bị tái sử dụng — object save -> chuỗi JSON; xpList = missionXP -> featureXP.
  manager.save = function (slot, onSuccess, onError) {
    let xpList, allMissions, i;

    const company = GameManager.company;
    if (!company || $("#splashScreen").is(":visible")) onSuccess && onSuccess();
    else {
      let data = {};
      data.version = manager.VERSION;
      data.slot = company.slot;
      data.gameTime = manager.gameTime;
      data.playerPause = manager.playerPause;
      data.systemPause = manager.systemPause;
      data.timeModifier = manager._timeModifier;
      data.oldTimeModifier = manager._oldTimeModifier;
      data.state = manager.state;
      data.currentMission = manager.currentMission;
      data.currentResearches = manager.currentResearches;
      data.currentEngineDev = manager.currentEngineDev;
      data.currentHwProject = manager.currentHwProject;
      data.currentRnDProject = manager.currentRnDProject;
      data.currentContract = manager.currentContract;
      data.uiSettings = manager.uiSettings;
      data.flags = manager.flags;
      data.spawnedPoints = manager.spawnedPoints;
      data.company = company.save();
      for (
        xpList = [], allMissions = runtimeGlobals.Missions.getAllMissions(), i = 0;
        i < allMissions.length;
        i++
      ) {
        let mission = allMissions[i];
        xpList.push({ id: mission.id, xp: mission.experience, percentage: mission.percentage });
      }
      data.missionXP = xpList;
      xpList = runtimeGlobals.Research.getAllItems()
        .filter((item) => {
          return 0 < item.experience;
        })
        .map((item) => {
          return runtimeGlobals.FeatureSerializer.save(item);
        });
      data.featureXP = xpList;
      manager.currentFeature && (data.currentFeature = manager.currentFeature);
      manager.plannedFeatures &&
        (data.plannedFeatures = manager.plannedFeatures.map((item) => {
          return runtimeGlobals.CompanyFeatureSerializer.save(item);
        }));
      runtimeGlobals.Knowledge.savePlayerKnowledge();
      TechTycoon.fire(manager, TechTycoon.eventKeys.saves.saving, {
        company: manager.company,
        data: data,
      });
      data = JSON.stringify(data);
      runtimeGlobals.DataStore.saveToSlotAsync(
        slot,
        data,
        function () {
          const header = {};
          header.name = company.name;
          header.cash = company.cash;
          header.fans = company.fans;
          header.currentWeek = company.currentWeek;
          header.mods = company.mods;
          header.date = new Date();
          header.pirateMode = company.flags.pirateMode;
          runtimeGlobals.DataStore.setValue(slot, JSON.stringify(header));
          runtimeGlobals.DataStore.commit && runtimeGlobals.DataStore.commit();
          onSuccess && onSuccess();
        },
        function (error) {
          onError
            ? onError()
            : (Logger.LogError("Could not save game", error, "Could not save game".localize()),
              onSuccess && onSuccess());
        }
      );
    }
  };
  // Load slot: parse JSON (báo lỗi corrupt theo platform), kiểm tra mod lệch
  // (ngoài Win8) rồi giao cho initializeLoadedGame.
  // QUIRK: tham số callback của loadSlotAsync tái sử dụng biến raw (chuỗi JSON -> mảng mods trong save).
  manager.load = function (slot, onSuccess, onError) {
    runtimeGlobals.DataStore.loadSlotAsync(
      slot,
      function (raw) {
        let data;

        try {
          data = JSON.parse(raw);
        } catch (error) {
          Logger.LogError(
            "This save slot is corrupt, please try restarting your game.",
            error,
            "This save slot is corrupt, please try restarting your game.".localize()
          );
          runtimeGlobals.SplashScreen.reshow();
          return;
        }
        raw = data.company.mods;
        const currentMods = ModSupport.currentMods;
        raw && currentMods
          ? runtimeGlobals.UI.showModMismatchDialog(
              function () {
                initializeLoadedGame(data, onSuccess, onError);
              },
              ModSupport.checkMissingMods(raw, currentMods),
              ModSupport.checkAdditionalMods(raw, currentMods)
            )
          : initializeLoadedGame(data, onSuccess, onError);
      },
      function (error) {
        Logger.LogError("Could not load game", error, "Could not load game".localize());
        onError && onError(error);
      }
    );
  };
  manager.staffCountWorkingOnFeature = function (feature) {
    let count, i;
    for (count = 0, i = 0; i < manager.company.staff.length; i++)
      manager.company.staff[i].currentFeature &&
        manager.company.staff[i].currentFeature.id === feature.id &&
        (count += 1);
    return count;
  };
  // Cho phép đổi animation khi tiến độ trung bình các việc đang chạy <= 0.8
  // (gần xong thì giữ nguyên animation để kịp kết thúc).
  // QUIRK gốc: tham số staffMember bị tái sử dụng làm SỐ LƯỢNG mục tiến độ.
  manager.IsAnimationSwitchAllowed = function (staffMember) {
    let sum, i;

    if (manager.company) {
      const progressList = [];
      manager.currentEngineDev && progressList.push(manager.currentEngineDev.progress);
      staffMember.currentResearch && progressList.push(staffMember.currentResearch.progress);
      manager.currentFeature && progressList.push(manager.getCurrentGameProgress());
      staffMember = progressList.length;
      if (0 === staffMember) return true;
      for (sum = 0, i = 0; i < staffMember; i++) sum += progressList[i];
      if (0.8 < sum / staffMember) return false;
    }
    return true;
  };
  // Autosave vào slot "auto". Cờ G782: từ năm 11 trở đi KHÔNG autosave nữa (chế độ thử thách).
  manager.autoSave = function (callback) {
    GameFlags.G782 && 11 <= (undefined == manager.company ? 0 : manager.company.getCurrentDate().year)
      ? callback && callback()
      : manager.save("auto", callback);
  };
  // Đọc header các slot: "auto" + slot 1..5 (slot trống = null); cắt bớt null
  // thừa ở cuối, giữ lại 1 ô trống. Thanh ghi: tmpB = header "auto" -> chỉ số
  // slot -> phần tử null cuối; tmpG = SaveGameData -> chuỗi header -> SaveGameData.
  manager.getSaveGames = function () {
    let tmpG;

    let saves = [],
      tmpB = runtimeGlobals.DataStore.getValue("auto");
    tmpB && ((tmpG = runtimeGlobals.SaveGameData.parseFromHeaderData("auto", tmpB)), saves.push(tmpG));
    for (tmpB = 1; 5 >= tmpB; tmpB++) {
      tmpG = runtimeGlobals.DataStore.getValue(tmpB.toString());
      tmpG
        ? ((tmpG = runtimeGlobals.SaveGameData.parseFromHeaderData(tmpB.toString(), tmpG)),
          saves.push(tmpG))
        : saves.push(null);
    }
    for (
      ;
      1 <
      saves.count(function (item) {
        return null == item;
      });
    )
      ((tmpB = saves.last(function (item) {
        return null == item;
      })),
        saves.remove(tmpB));
    return saves;
  };
  manager.openSaveView = function () {
    manager.pause(true);
    runtimeGlobals.UI.showSaveView(manager.getSaveGames());
  };
  manager.openLoadView = function () {
    manager.pause(true);
    runtimeGlobals.UI.showLoadView(manager.getSaveGames());
  };
  // Kiểm tra phá sản khi cash <= -5000: mỗi level có 1 lần cảnh báo (hạn mức
  // thấu chi 50K/200K/2M theo level) rồi mới game over khi vượt hạn mức.
  manager.checkGameOver = function () {
    if (!(-5e3 < manager.company.cash)) {
      const warningText =
        "Your bank account is in the red.\nThankfully your bank has enabled you to overdraw your account up to {0} but be careful, if your account balance is below -{0} you will go bankrupt.".localize();
      1 === manager.company.currentLevel && -5e3 >= manager.company.cash
        ? undefined === manager.company.flags.lvl1BankruptWarning
          ? (manager.company.notifications.push(
              new runtimeGlobals.Notification(
                "Warning".localize("heading"),
                warningText.format("{0}K".localize().format(50)),
                { type: runtimeGlobals.NotificationType.AutoPopup }
              )
            ),
            (manager.company.flags.lvl1BankruptWarning = 1))
          : -5e4 > manager.company.cash && triggerGameOver()
        : 3 >= manager.company.currentLevel && 4e4 >= manager.company.cash
          ? undefined === manager.company.flags.lvl2BankruptWarning
            ? (manager.company.notifications.push(
                new runtimeGlobals.Notification(
                  "Warning".localize("heading"),
                  warningText.format("{0}K".localize().format(200)),
                  { type: runtimeGlobals.NotificationType.AutoPopup }
                )
              ),
              (manager.company.flags.lvl2BankruptWarning = 1))
            : -2e5 > manager.company.cash && triggerGameOver()
          : 15e4 >= manager.company.cash &&
            (undefined === manager.company.flags.lvl3BankruptWarning
              ? (manager.company.notifications.push(
                  new runtimeGlobals.Notification(
                    "Warning".localize("heading"),
                    warningText.format("{0}M".localize().format(2)),
                    { type: runtimeGlobals.NotificationType.AutoPopup }
                  )
                ),
                (manager.company.flags.lvl3BankruptWarning = 1))
              : -2e6 > manager.company.cash && triggerGameOver());
    }
  };
  // Phá sản: ưu tiên các gói cứu trợ (miniBailout nếu vừa ra game, bailout,
  // inDevBailout nếu game đang dev > 60%); hết cửa thì Game Over + tin công ty
  // bị mua lại (EMP trước năm 15, Stynga từ năm 15). Cờ ghgnogfc = tắt game over (cheat).
  // Thanh ghi: tmpA = company -> ngày hiện tại -> tên công ty mua lại;
  // tmpG = notification cứu trợ -> chuỗi tin tức.
  triggerGameOver = function () {
    let tmpG;

    if (!GameFlags.GAME_OVER_DISABLED) {
      let tmpA = manager.company;
      if (!tmpA.flags.ghgnogfc) {
        if (
          0 < tmpA.gameLog.length &&
          tmpA.gameLog.last().releaseWeek > tmpA.currentWeek - 2 &&
          runtimeGlobals.DecisionNotifications.miniBailout.canUse(tmpA)
        ) {
          tmpG = runtimeGlobals.DecisionNotifications.miniBailout.getNotification(tmpA);
          tmpA.notifications.push(tmpG);
        } else if (runtimeGlobals.DecisionNotifications.bailout.canUse(tmpA))
          ((tmpG = runtimeGlobals.DecisionNotifications.bailout.getNotification(tmpA)),
            tmpA.notifications.push(tmpG));
        else {
          if (
            tmpA.currentGame &&
            0.6 < manager.getCurrentGameProgress() &&
            runtimeGlobals.DecisionNotifications.inDevBailout.canUse(tmpA)
          ) {
            tmpG = runtimeGlobals.DecisionNotifications.inDevBailout.getNotification(tmpA);
            tmpA.notifications.push(tmpG);
            manager.showPendingNotifications();
            return;
          }
          tmpA = manager.company.getCurrentDate();
          manager.company.notifications.push(
            new runtimeGlobals.Notification(
              "Game Over".localize("heading"),
              "Unfortunately you are bankrupt.".localize(),
              ":-(",
              { type: runtimeGlobals.NotificationType.AutoPopup }
            )
          );
          tmpA = 15 > tmpA.year ? "Electronic Mass Productions" : "Stynga";
          tmpG =
            "We have just got confirmation that {0}, which has been in financial trouble lately, has gone bankrupt.\nIt appears that {1}, a behemoth in the gaming industry, has purchased the remains of the company."
              .localize()
              .format(manager.company.name, tmpA);
          0 < manager.company.gameLog.length &&
            (tmpG +=
              "{n}" +
              "A spokesperson of {0} said, 'We are very excited to have acquired the rights to all of {1} previously released titles.'\n\nHearing this news, many fans of {1} have expressed their disappointment."
                .localize()
                .format(tmpA, manager.company.name));
          manager.company.notifications.push(
            new runtimeGlobals.Notification("Breaking News".localize("heading"), tmpG, {
              type: runtimeGlobals.NotificationType.AutoPopup,
            })
          );
          manager.company.notifications.push(
            runtimeGlobals.DecisionNotifications.gameOver.getNotification(manager.company)
          );
        }
        manager.showPendingNotifications();
      }
    }
  };
  // Polyfill requestAnimationFrame (fallback setTimeout 60fps).
  window.requestAnimFrame ||
    (window.requestAnimFrame = (function () {
      return (
        window.requestAnimationFrame ||
        window.webkitRequestAnimationFrame ||
        window.mozRequestAnimationFrame ||
        window.oRequestAnimationFrame ||
        window.msRequestAnimationFrame ||
        function (callback) {
          window.setTimeout(callback, 1e3 / 60);
        }
      );
    })());
  createjs.Ticker.setPaused(true);
  manager._timeModifier = 1; // hệ số tốc độ thời gian (0 = pause)
  manager.gameTime = 0; // ms thời gian game (đã nhân timeModifier)
  manager.SECONDS_PER_WEEK = 4; // 1 tuần game = 4 giây thực (ở tốc độ 1x)
  manager.getCurrentWeekFractional = function () {
    return manager.gameTime / (1e3 * manager.SECONDS_PER_WEEK);
  };
  // Cập nhật tiến độ feature hiện tại theo các nhân viên đang làm nó:
  // progress = TRUNG BÌNH progress cá nhân; ghi devTime + staffContribution
  // (phục vụ getRatioWorked). Easter egg: làm "Graphic" cho game tên "pong" ở
  // level 1 thì nhân vật chơi pong. BUG GỐC GIỮ NGUYÊN: so sánh "Bugfixing" ==
  // id nhưng id thật là "BugFixing" (hoa F) — nhánh chờ điểm bay xong không bao
  // giờ chạy, BugFixing luôn finishCurrentMission() thẳng.
  // QUIRK: tmpA = map staffContribution -> mission definition.
  manager.updateFeatures = function () {
    let progressSum, workerCount, anyWorking, i;

    if (manager.currentFeature) {
      manager.currentFeature.lastUpdate || (manager.currentFeature.lastUpdate = manager.gameTime);
      manager.company.currentGame.flags.staffContribution ||
        (manager.company.currentGame.flags.staffContribution = {});
      let tmpA = manager.company.currentGame.flags.staffContribution;
      manager.company.currentGame.flags.devTime || (manager.company.currentGame.flags.devTime = 0);
      const elapsed = manager.gameTime - manager.currentFeature.lastUpdate;
      manager.currentFeature.lastUpdate = manager.gameTime;
      if (!(0 >= elapsed)) {
        for (
          progressSum = 0, workerCount = 0, anyWorking = false, i = 0;
          i < manager.company.staff.length;
          i++
        ) {
          let staffMember = manager.company.staff[i];
          staffMember.isWorking() && (anyWorking = true);
          staffMember.currentFeature &&
            manager.currentFeature.id === staffMember.currentFeature.id &&
            ((workerCount += 1),
            tmpA[staffMember.id] || (tmpA[staffMember.id] = 0),
            (tmpA[staffMember.id] += elapsed * staffMember.efficiency),
            (progressSum += staffMember.currentFeature.progress));
        }
        anyWorking &&
          ((manager.company.currentGame.flags.devTime += elapsed),
          0 < workerCount && (progressSum /= workerCount),
          0 === manager.currentFeature.progress &&
            ("focus" === manager.currentFeature.type
              ? ((tmpA = runtimeGlobals.General.getMission(manager.currentFeature.id)),
                "preparation" === tmpA.missionType
                  ? runtimeGlobals.VisualsManager.gameStatusBar.updateStatusMessage(
                      "Starting ...".localize()
                    )
                  : "BugFixing" === tmpA.missionType
                    ? 0 < manager.company.currentGame.bugs &&
                      runtimeGlobals.VisualsManager.gameStatusBar.updateStatusMessage(
                        "Finishing ...".localize()
                      )
                    : runtimeGlobals.VisualsManager.gameStatusBar.updateStatusMessage(tmpA.name))
              : runtimeGlobals.VisualsManager.gameStatusBar.updateStatusMessage(
                  manager.currentFeature.name
                )),
          "Graphic" == manager.currentFeature.id &&
            1 === manager.company.currentLevel &&
            manager.company.currentGame.title.toLocaleLowerCase() == "pong".toLocaleLowerCase() &&
            runtimeGlobals.VisualsManager.getCharacterOverlay(manager.company.staff.first()).playPong(),
          (manager.currentFeature.progress = progressSum),
          1 == manager.currentFeature.progress &&
            ("Bugfixing" == manager.currentFeature.id
              ? 0 >= manager.spawnedPoints && manager.finishCurrentMission()
              : manager.finishCurrentMission()),
          manager.currentFeature && manager.updateGameProgress());
      }
    }
  };
  // Cập nhật thanh tiến độ dev tổng (chỉ hiện khi đã có mission + chưa vượt số mission chính).
  manager.updateGameProgress = function () {
    const missionCount = manager.company.currentGame.missionLog.length;
    1 > missionCount ||
    missionCount > runtimeGlobals.General.getMainMissionCountForGame(manager.company.currentGame)
      ? runtimeGlobals.VisualsManager.gameStatusBar.updateProgress(false)
      : (runtimeGlobals.VisualsManager.gameStatusBar.updateProgress(manager.getCurrentGameProgress()),
        manager.updateCurrentHypePoints());
  };
  // Tiến độ dev game = tổng (duration*progress) các feature / tổng duration chuẩn.
  // LƯU Ý: vòng lặp bắt đầu từ 1 — bỏ qua entry đầu (mission chuẩn bị).
  // Thanh ghi: tmpA = 0 -> tổng duration chuẩn -> tỉ lệ tiến độ trả về.
  manager.getCurrentGameProgress = function () {
    let tmpA, game, doneDuration, i;

    ((tmpA = 0), (game = manager.company.currentGame));
    if (game.featureLog) {
      for (
        tmpA =
          runtimeGlobals.Missions.BASE_DURATION *
          runtimeGlobals.General.getMainMissionCountForGame(game) *
          runtimeGlobals.General.getGameSizeDurationFactor(game.gameSize) *
          runtimeGlobals.General.getMultiPlatformDurationFactor(game),
          doneDuration = 0,
          i = 1;
        i < game.featureLog.length;
        i++
      )
        game.featureLog[i].duration &&
          (doneDuration += game.featureLog[i].duration * game.featureLog[i].progress);
      manager.currentFeature &&
        (doneDuration += manager.currentFeature.duration * manager.currentFeature.progress);
      tmpA = doneDuration / tmpA;
    }
    return tmpA;
  };
  // Hype "hiệu dụng" = hype * tiến độ dev — hiện trên status bar từ khi >= 1.
  manager.updateCurrentHypePoints = function () {
    if (!manager.company.currentGame || !manager.company.currentGame.hypePoints) return 0;
    const hype = Math.floor(manager.company.currentGame.hypePoints * manager.getCurrentGameProgress());
    1 <= hype &&
      (runtimeGlobals.Tutorial.hypePoints(),
      runtimeGlobals.VisualsManager.gameStatusBar.updateHypePoints(hype));
  };
  manager.updateCharacters = function () {
    let i, count;
    if (manager.company && manager.company.staff) {
      for (i = 0; i < manager.company.staff.length; i++) manager.company.staff[i].tick();
      if (manager.company.hwCrew)
        for (i = 0, count = manager.company.hwCrew.length; i < count; i++)
          manager.company.hwCrew[i].tick();
      if (manager.company.rndCrew)
        for (i = 0, count = manager.company.rndCrew.length; i < count; i++)
          manager.company.rndCrew[i].tick();
    }
  };
  // Mua licence platform (property "licencePrize" là tên gốc — giữ).
  manager.buyPlatform = function (platform) {
    manager.company.adjustCash(
      -platform.licencePrize,
      platform.name + " " + "dev. license".localize(" used as {platformname} dev. license")
    );
    manager.company.licencedPlatforms.push(platform);
    manager.company.availablePlatforms.remove(platform);
    runtimeGlobals.UI.updateStatusBar(manager.company);
  };
  // Chọn body/head ngẫu nhiên không trùng với nhân viên cùng hướng ngồi
  // (đệ quy chọn lại khi trùng). Nam: 1-8, nữ: 9-12.
  manager.getNewBody = function (sex, orientation) {
    let bodyId = [1, 2, 3, 4, 5, 6, 7, 8].pickRandom();
    "female" === sex && (bodyId = [9, 10, 11, 12].pickRandom());
    for (let i = 0; i < manager.company.staff.length; i++)
      if (
        manager.company.staff[i].flags.body === bodyId &&
        manager.company.staff[i].getOrientation() === orientation
      )
        return manager.getNewBody(sex, orientation);
    return bodyId;
  };
  manager.getNewHead = function (sex, orientation) {
    let headId = [1, 2, 3, 4, 5, 6, 7, 8].pickRandom();
    "female" === sex && (headId = [9, 10, 11, 12].pickRandom());
    for (let i = 0; i < manager.company.staff.length; i++)
      if (
        manager.company.staff[i].flags.head === headId &&
        manager.company.staff[i].getOrientation() === orientation
      )
        return manager.getNewHead(sex, orientation);
    return headId;
  };
  manager.setBodyAndHead = function (staffMember) {
    staffMember.flags.body = manager.getNewBody(staffMember.sex, staffMember.getOrientation());
    staffMember.flags.head = manager.getNewHead(staffMember.sex, staffMember.getOrientation());
  };
  // Rank doanh số duy nhất: tăng dần đến khi không đụng game khác đang bán (chỉ áp dụng rank <= 100).
  manager.getUniqueSalesRank = function (rank, game) {
    if (100 < rank) return rank;
    let activeGames = manager.company.gameLog.filter((item) => {
        return item.currentSalesCash != item.totalSalesCash;
      }),
      conflict = null;
    do
      (conflict = activeGames.first(function (item) {
        return item.nextSalesRank == rank && item.id != game.id;
      })) && rank++;
    while (conflict);
    return rank;
  };
  // Ngân sách R&D/Hw tối đa giảm dần theo số chuyên gia (mỗi chuyên gia sau
  // người đầu giảm 1 nấc, tối đa 7), sàn 500K.
  manager.getMaxRndBudget = function () {
    const specialists = manager.company.staff
      .filter((item) => {
        return item.flags.designSpecialist;
      })
      .count();
    return Math.max(
      5e5,
      manager.MAX_RND_COST - (specialists - 1).clamp(0, 7) * manager.RND_DECREASE_PER_SPECIALIST
    );
  };
  manager.getMaxHwBudget = function () {
    const specialists = manager.company.staff
      .filter((item) => {
        return item.flags.technologySpecialist;
      })
      .count();
    return Math.max(
      5e5,
      manager.MAX_HW_COST - (specialists - 1).clamp(0, 7) * manager.HW_DECREASE_PER_SPECIALIST
    );
  };
  manager.checkAchievements = function () {
    const newAchievements = runtimeGlobals.Achievements.checkForNew(manager.company);
    0 < newAchievements.length && runtimeGlobals.UI.showAchievements(newAchievements);
  };
  manager.pauseAppBarShown = function (area) {
    manager.pause(true, true);
  };
  manager.resumeAppBarShown = function () {
    GameManager.loadScreenOpened
      ? ((GameManager.loadScreenOpened = false), manager.resume(false, true))
      : manager.resume(true, true);
  };
  // Danh sách tick listener: isGameTime=true nhận delta đã nhân tốc độ game,
  // false nhận delta thời gian thực.
  const tickListeners = [];
  manager.addTickListener = function (listener, isGameTime) {
    tickListeners.push({ f: listener, isGameTime: isGameTime });
  };
  // TICK LÕI GAME: tăng gameTime, cập nhật currentWeek; mỗi tuần nguyên trôi qua
  // -> General.proceedOneWeek (có thể nhiều tuần nếu lag); cash âm -> checkGameOver;
  // mỗi 0.1 tuần -> cập nhật status bar/research mới/achievement/notification.
  // QUIRK: tham số elapsed bị tái sử dụng làm số tuần (fractional) mới.
  manager.addTickListener(function (elapsed) {
    if (manager.company && true != manager.loadInProgress) {
      manager.gameTime += elapsed;
      elapsed = manager.getCurrentWeekFractional();
      const prevWeek = manager.company.currentWeek;
      manager.company.currentWeek = elapsed;
      if (Math.floor(elapsed) > Math.floor(prevWeek)) {
        for (let weeksPassed = Math.floor(elapsed) - Math.floor(prevWeek), i = 1; i <= weeksPassed; i++)
          runtimeGlobals.General.proceedOneWeek(manager.company, prevWeek + i);
        0 > manager.company.cash && manager.checkGameOver();
      }
      Math.floor(10 * elapsed) > Math.floor(10 * prevWeek) &&
        (runtimeGlobals.UI.updateStatusBar(manager.company),
        runtimeGlobals.Research.checkForNewResearch(),
        manager.checkAchievements(),
        manager.checkEnterpriseContractsUnlock(),
        0 != manager._timeModifier &&
          (runtimeGlobals.General.updateNotifications(manager.company),
          manager.showPendingNotifications()));
      manager.updateFeatures();
      manager.updateCharacters();
      manager.currentContract && manager.updateContractProgress();
    }
  }, true);
  manager._gsapAnimations = [];
  manager.addGsapAnimationToGameTime = function (animation) {
    manager._gsapAnimations.push(animation);
  };
  // Đồng bộ các tween GSAP với tốc độ game: dọn tween đã bị GC, pause khi
  // timeModifier = 0, còn lại set timeScale. Thanh ghi: tmpG = danh sách tween
  // bị GC -> tween đang xét.
  manager._updateAllGsapAnimations = function (elapsed) {
    let tmpG, i;

    elapsed *= manager._timeModifier;
    for (
      tmpG = manager._gsapAnimations.filter((item) => {
        return item._gc;
      }),
        i = 0;
      i < tmpG.length;
      i++
    )
      manager._gsapAnimations.remove(tmpG[i]);
    for (i = 0; i < manager._gsapAnimations.length; i++)
      ((tmpG = manager._gsapAnimations[i]),
        0 == elapsed
          ? tmpG.pause()
          : (tmpG.timeScale(manager._timeModifier), tmpG.paused() && tmpG.resume()));
  };
  manager.addTickListener(manager._updateAllGsapAnimations, false);
  let lastUpdateTime;
  // Bơm tick cho mọi listener: delta thực clamp 0..500ms (chống nhảy vọt khi
  // treo tab), nhân thêm modifier khi đang hiện achievement; cộng timePlayed.
  // Thanh ghi: tmpA = timestamp hiện tại -> delta theo giờ game.
  manager.update = function () {
    let tmpA, realDelta, i;

    if (lastUpdateTime) {
      ((tmpA = Date.now()), (realDelta = (tmpA - lastUpdateTime).clamp(0, 500)));
      lastUpdateTime = tmpA;
      runtimeGlobals.UI &&
        1 != runtimeGlobals.UI._achievementsActiveTimeModifier &&
        (realDelta *= runtimeGlobals.UI._achievementsActiveTimeModifier);
      if (!((runtimeGlobals.UI && runtimeGlobals.UI.isTransitionVisible) || 0 === realDelta)) {
        manager.company && (manager.company.timePlayed += realDelta);
        for (tmpA = realDelta * manager._timeModifier, i = 0; i < tickListeners.length; i++) {
          let listener = tickListeners[i];
          listener.isGameTime ? 0 != tmpA && listener.f(tmpA) : listener.f(realDelta);
        }
      }
    } else lastUpdateTime = Date.now();
  };
  let fpsAverage = 0,
    lastFpsTime = 1 * new Date() - 1;
  manager._skipFrameCount = 0;
  // VÒNG LẶP VẼ (requestAnimationFrame): tick tween createjs, gọi update() logic
  // (có frame-skip: bỏ 1 frame logic mỗi 2 frame nếu bật), vẽ canvas, đo FPS.
  // Thanh ghi: tmpA = timestamp -> new Date (đo FPS); tmpG = delta -> delta đã
  // nhân tốc độ -> giá trị FPS tức thời.
  let lastDrawTime,
    drawLoop = function () {
      if (lastDrawTime) {
        let tmpA = Date.now(),
          tmpG = (tmpA - lastDrawTime).clamp(0, 500);
        lastDrawTime = tmpA;
        0 >= tmpG ||
          ((tmpG *= manager._timeModifier),
          createjs.Tween.tick(tmpG, false),
          manager._skipFrameCount++,
          (0 != manager._timeModifier &&
            runtimeGlobals.SettingsGameplay.isFrameSkipEnabled() &&
            1 != manager._skipFrameCount) ||
            manager.update(),
          0 !== manager._timeModifier &&
            runtimeGlobals.CanvasManager &&
            runtimeGlobals.CanvasManager.update(),
          2 == manager._skipFrameCount && (manager._skipFrameCount = 0),
          GameFlags.SHOW_FPS &&
            ((tmpG = 1e3 / ((tmpA = new Date()) - lastFpsTime)),
            isNaN(fpsAverage) && (fpsAverage = 0),
            (fpsAverage += (tmpG - fpsAverage) / 1),
            (lastFpsTime = tmpA)),
          2 == manager._skipFrameCount && (manager._skipFrameCount = 0));
      } else lastDrawTime = Date.now();
      requestAnimFrame(drawLoop);
    };
  if (GameFlags.SHOW_FPS) {
    let fpsElement = null;
    setInterval(function () {
      if (fpsElement) fpsElement.innerHTML = fpsAverage.toFixed(1) + "fps";
      else if ((fpsElement = document.getElementById("fps"))) fpsElement.style.display = "";
    }, 1e3);
  }
  manager.startDrawLoop = function () {
    drawLoop();
  };
  // GUID v4 chuẩn (xxxxxxxx-xxxx-4xxx-yxxx-…).
  manager.getGUID = function () {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (char) {
      const digit = (16 * Math.random()) | 0;
      return ("x" == char ? digit : (digit & 3) | 8).toString(16);
    });
  };
  manager.areModsEnabled = function () {
    return "undefined" != typeof ModSupport
      ? ModSupport.currentMods && 0 < ModSupport.currentMods.length
      : false;
  };
})();

publishRuntime({
  get GameManager() {
    return GameManager;
  },
  set GameManager(value) {
    GameManager = value;
  },
});

export { GameManager };
