var CheatModKristof1104 = {};
(function () {
  let setPerfectScoreEnabled,
    setNoBugsModeEnabled,
    setFastResearchEnabled,
    generateNewTrend,
    generateTechLevelScreen,
    setShowAllHintsEnabled;

  let new_date = 0;
  let perfectScores = false;
  let noBugsMode = false;
  let fastResearch = false;
  let showAllHints = false;

  const oldSetupNewGame = GameManager._setupNewGame;
  const newSetupNewGame = function () {
    oldSetupNewGame();
    GameManager.company.researchCompleted.push(Research.Sequels);
  };
  GameManager._setupNewGame = newSetupNewGame;

  function removeNeedForVacationForStaff() {
    for (let i = 0; i < GameManager.company.staff.length; i++) {
      let character = GameManager.company.staff[i];
      character.flags.nextVacation = 2700 * (GameManager.SECONDS_PER_WEEK * 1e3); // more then 40 years :)
      character.flags.needsVacation = false;
    }
  }

  function addDreamTeam() {
    if (GameManager.company.currentLevel == 4) GameManager.company.maxStaff = 7;

    for (let i = 1; i < GameManager.company.maxStaff; i++) {
      let skipCharacter = false;
      for (let j = 0; j < GameManager.company.staff.length; j++) {
        if (GameManager.company.staff[j].slot == i) {
          skipCharacter = true;
          break;
        }
      }

      if (skipCharacter) {
        continue;
      }

      let character = new Character({
        id: GameManager.getGUID(),
        name: "Cheater" + i,
        dF: 2,
        tF: 2,
        speedF: 2,
        qualityF: 1,
        experience: LevelCalculator.getXpForLevel(10),
        researchF: 2,
        salary: 1,
        efficiency: 1,
        slot: i,
        sex: ["male", "female"].pickRandom(),
      });

      GameManager.setBodyAndHead(character);
      character.flags.hiredTimestamp = GameManager.gameTime;
      character.flags.nextVacation = GameManager.gameTime + 48e3 * GameManager.SECONDS_PER_WEEK;
      character.flags.workload = 0;
      character.maxBoostLevel = 3;
      character.boostLevel = 0;
      character.boostRechargeProgress = 1;
      UI._resetBoostUI();
      GameManager.company.staff.push(character);
      GameManager.uiSettings.findStaffData = null;
      VisualsManager.reloadAllCharacters();
      GameManager.company.staff[GameManager.company.staff.length - 1].startAnimations();
      VisualsManager.addComputer(character);
      VisualsManager.refreshHiringButtons();
      VisualsManager.refreshTrainingOverlays();
    }

    2 < GameManager.company.staff.length && GameManager.enableMediumContracts();
    UI.reset();
  }

  function addBTeam() {
    if (GameManager.company.currentLevel == 4) GameManager.company.maxStaff = 7;

    for (let i = 1; i < GameManager.company.maxStaff; i++) {
      let skipCharacter = false;
      for (let j = 0; j < GameManager.company.staff.length; j++) {
        if (GameManager.company.staff[j].slot == i) {
          skipCharacter = true;
          break;
        }
      }

      if (skipCharacter) {
        continue;
      }

      let character = new Character({
        id: GameManager.getGUID(),
        name: "B Cheater" + i,
        dF: 1.4,
        tF: 1.4,
        speedF: 1.4,
        qualityF: 1.4,
        experience: 700,
        researchF: 1.4,
        salary: 1,
        efficiency: 1,
        slot: i,
        sex: ["male", "female"].pickRandom(),
      });

      GameManager.setBodyAndHead(character);
      character.flags.hiredTimestamp = GameManager.gameTime;
      character.flags.nextVacation = GameManager.gameTime + 48e3 * GameManager.SECONDS_PER_WEEK;
      character.flags.workload = 0;
      GameManager.company.staff.push(character);
      GameManager.uiSettings.findStaffData = null;
      VisualsManager.reloadAllCharacters();
      GameManager.company.staff[GameManager.company.staff.length - 1].startAnimations();
      VisualsManager.addComputer(character);
      VisualsManager.refreshHiringButtons();
      VisualsManager.refreshTrainingOverlays();
    }

    2 < GameManager.company.staff.length && GameManager.enableMediumContracts();
    UI.reset();
  }

  function createProDeveloper() {
    const character = GameManager.company.staff[0];
    character.designFactor = 2;
    character.technologyFactor = 2;
    character.speedFactor = 2;
    character.qualityFactor = 1;
    character.experience = 10000;
    character.researchFactor = 2;
    character.efficiency = 1;
  }

  function moveToLevel4() {
    if (GameManager.company.gameLog.length == 0) {
      GameManager.company.notifications.push(
        new Notification("CheatMod", "Để chuyển đến cấp cuối, bạn cần phát hành ít nhất 1 game.")
      );
      return;
    }

    if (GameManager.company.currentLevel != 4) {
      //add at least 1 staff member & at least 1 game
      if (GameManager.company.staff.length < 2) {
        GameManager.company.maxStaff = 7;

        const character = new Character({
          id: GameManager.getGUID(),
          name: "Cheater1",
          dF: 2,
          tF: 2,
          speedF: 2,
          qualityF: 1,
          experience: 10000,
          researchF: 2,
          salary: 1,
          efficiency: 1,
          slot: 2,
          sex: 1,
        });

        GameManager.setBodyAndHead(character);
        character.flags.hiredTimestamp = GameManager.gameTime;
        character.flags.nextVacation = GameManager.gameTime + 48e3 * GameManager.SECONDS_PER_WEEK;
        character.flags.workload = 0;
        GameManager.company.staff.push(character);
        GameManager.uiSettings.findStaffData = null;
        VisualsManager.reloadAllCharacters();
        GameManager.company.staff[GameManager.company.staff.length - 1].startAnimations();
        VisualsManager.addComputer(character);
        VisualsManager.refreshHiringButtons();
        VisualsManager.refreshTrainingOverlays();
      }
      ((GameManager.company.currentLevel = 4), VisualsManager.nextLevel());
      Media.createLevel4Notifications();
      GameManager.save(GameManager.company.slot + "L4");
      GameManager.resume(true);
    }
    unlockRnDLab();
    unlockHwLab();
  }

  function ensureConsoleDevelopmentResearch() {
    if (
      !GameManager.company ||
      !GameManager.company.researchCompleted ||
      typeof Research == "undefined" ||
      !Research.CustomEngine
    ) {
      return;
    }

    if (GameManager.company.researchCompleted.indexOf(Research.CustomEngine) == -1) {
      GameManager.company.researchCompleted.push(Research.CustomEngine);
    }

    if (GameManager.company.availableResearch) {
      const index = GameManager.company.availableResearch.indexOf(Research.CustomEngine);
      if (index != -1) {
        GameManager.company.availableResearch.splice(index, 1);
      }
    }
  }

  const oldShowDevelopConsoleMenu = UI.showDevelopConsoleMenu;
  if (oldShowDevelopConsoleMenu) {
    UI.showDevelopConsoleMenu = function () {
      ensureConsoleDevelopmentResearch();
      return oldShowDevelopConsoleMenu.apply(this, arguments);
    };
  }

  function unlockHwLab() {
    ensureConsoleDevelopmentResearch();
    if (!GameManager.company.flags.hwLabUnlocked) {
      GameManager.company.flags.hwLabUnlocked = true;
      GameManager.company.flags.hwBudget = 0;
      GameManager.company.flags.fractionalHwLabCosts = 0;
      GameManager.company.notifications.push(
        new Notification("Hardware lab".localize(), "Our hardware lab is ready.".localize())
      );
      Tutorial.hwLabReady();
      GameManager.pause(true);

      UI.fadeInTransitionOverlay(function () {
        VisualsManager.loadStage(true);
        VisualsManager.refreshLabCrew();
        VisualsManager.updateProjectStatusCards();
        UI.fadeOutTransitionOverlay(function () {
          GameManager.resume(true);
        });
      });
      GameManager.resume(true);
    }
  }

  function unlockRnDLab() {
    if (!GameManager.company.flags.rndLabUnlocked) {
      GameManager.company.flags.rndLabUnlocked = true;
      GameManager.company.flags.rndBudget = 0;
      GameManager.company.flags.fractionalRndLabCosts = 0;
      GameManager.company.notifications.push(
        new Notification("R&D lab".localize(), "Our R&D  lab is ready.".localize())
      );
      Tutorial.rndLabReady();
      GameManager.pause(true);
      UI.fadeInTransitionOverlay(function () {
        VisualsManager.loadStage(true);
        VisualsManager.refreshLabCrew();
        VisualsManager.updateProjectStatusCards();
        UI.fadeOutTransitionOverlay(function () {
          GameManager.resume(true);
        });
      });
      GameManager.resume(true);
    }
  }
  function addMoney(money) {
    GameManager.company.adjustCash(money, "cheat mode " + money / 1000000 + "M");
  }

  function setMoney() {
    let money = $("#moneyField").val();
    money = money.replace(/\./g, "");

    if (isNaN(money)) return;

    GameManager.company.cash = parseInt(money);
  }

  function setFans() {
    let fans = $("#fansField").val();
    fans = fans.replace(/\./g, "");

    if (isNaN(fans)) return;

    GameManager.company.fans = parseInt(fans);
  }

  function addResearchPoints() {
    GameManager.company.researchPoints += 100;
    VisualsManager.researchPoints.updatePoints(GameManager.company.researchPoints);
  }

  function addFans(fans) {
    GameManager.company.fans += fans;
  }

  function addHype(hype) {
    GameManager.company.adjustHype(hype);
  }

  function addAAAResearch() {
    if (GameManager.company.researchCompleted.indexOf(Research.MediumSizeGames) == -1) {
      GameManager.company.notifications.push(
        new Notification("CheatMod", "Để mở khóa game AAA, bạn cần nghiên cứu game cỡ vừa trước.")
      );
      return;
    }

    if (-1 == GameManager.company.researchCompleted.indexOf(Research.AAA)) {
      GameManager.company.researchCompleted.push(Research.AAA);
    }
  }

  function addAllTopics() {
    GameManager.company.topics = [];
    GameManager.company.topics = GameManager.company.topics.concat([], Topics.topics);
  }

  let div = $("body");
  div.append(
    '<div id="CheatContainer" class="windowBorder tallWindow" style="z-index: 5400;overflow:auto;display:none;"> <div id="cheatmodtop" class="windowTitle smallerWindowTitle">CheatMod</div>'
  );
  div = $("#CheatContainer");
  div.append('<div id="moneylbl" style="margin-left:50px;width: 450px;" >Thêm tiền</div>');
  div.append(
    '<div id="money1M" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="display:inline-block;position: relative;margin-left:50px;width: 104px;" >Thêm 1M</div>'
  );
  div.append(
    '<div id="money10M" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="display:inline-block;position: relative;margin-left:0px;width: 103px;" >Thêm 10M</div>'
  );
  div.append(
    '<div id="money100M" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="display:inline-block;position: relative;margin-left:0px;width: 103px;" >Thêm 100M</div>'
  );
  div.append(
    '<div id="money1B" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="display:inline-block;position: relative;margin-left:0px;width: 104px;" >Thêm 1B</div>'
  );

  div.append('<div id="fanslbl" style="margin-left:50px;width: 450px;" >Thêm người hâm mộ</div>');
  div.append(
    '<div id="fans1M" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="display:inline-block;position: relative;margin-left:50px;width: 142px;" >Thêm 1M</div>'
  );
  div.append(
    '<div id="fans10M" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="display:inline-block;position: relative;margin-left:0px;width: 142px;" >Thêm 10M</div>'
  );
  div.append(
    '<div id="fans100M" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="display:inline-block;position: relative;margin-left:0px;width: 142px;" >Thêm 100M</div>'
  );

  div.append('<div id="hypelbl" style="margin-left:50px;width: 450px;" >Thêm độ hào hứng</div>');
  div.append(
    '<div id="hype10" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="display:inline-block;position: relative;margin-left:50px;width: 142px;" >Thêm 10</div>'
  );
  div.append(
    '<div id="hype50" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="display:inline-block;position: relative;margin-left:0px;width: 142px;" >Thêm 50</div>'
  );
  div.append(
    '<div id="hype100" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="display:inline-block;position: relative;margin-left:0px;width: 142px;" >Thêm 100</div>'
  );

  div.append(
    '<div id="research" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="margin-left:50px;width: 450px;">Thêm điểm nghiên cứu (100 điểm)</div>'
  );
  div.append(
    '<div id="dreamteam" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="margin-left:50px;height: 100px;width: 450px">Lấp vị trí trống bằng đội hình 1337</div>'
  );
  div.append(
    '<div id="bteam" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="margin-left:50px;height: 100px;width: 450px">Lấp vị trí trống bằng đội hình B</div>'
  );
  div.append(
    '<div id="proDeveloper" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="margin-left:50px;width: 450px">Biến nhân vật chính thành lập trình viên 1337</div>'
  );
  div.append(
    '<div id="generateNewTrend" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="margin-left:50px;width: 450px">Tạo xu hướng ngẫu nhiên</div>'
  );
  div.append(
    '<div id="moveToLvl4" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="margin-left:50px;width: 450px">Chuyển đến cấp cuối</div>'
  );
  div.append(
    '<div id="AAAResearch" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="display:inline-block;position: relative;margin-left:50px;width: 219px">Mở khóa game AAA</div>'
  );
  div.append(
    '<div id="addAllTopics" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="margin-left:50px;width: 450px">Mở khóa toàn bộ chủ đề</div>'
  );
  div.append(
    '<div id="removeNeedForVacationForStaff" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="margin-left:50px;width: 450px">Tắt nhu cầu nghỉ phép của nhân viên</div>'
  );
  div.append(
    '<div id="setPerfectScoreEnabled" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="margin-left:50px;width: 450px">Bật luôn đạt điểm hoàn hảo</div>'
  );
  div.append(
    '<div id="setNoBugsModeEnabled" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="margin-left:50px;width: 450px">Bật chế độ không lỗi</div>'
  );
  div.append(
    '<div id="setFastResearchModeEnabled" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="margin-left:50px;width: 450px">Bật chế độ nghiên cứu nhanh</div>'
  );
  div.append(
    '<div id="showAllHintsEnabled" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="margin-left:50px;width: 450px">Bật chế độ hiện toàn bộ gợi ý</div>'
  );

  div.append('<div id="cheatmodLbl" class="windowTitle smallerWindowTitle">Cấp công nghệ</div>');
  div.append('<div id="cheatmodTechLevels"></div>');

  div.append('<div id="cheatmodLbl" class="windowTitle smallerWindowTitle">Chỉnh giá trị</div><br>');
  div.append(
    'Đặt tiền thành: <input id="moneyField" type="text" maxlength="35" style="width:170px;font-size: 22pt"/> '
  );
  div.append(
    '<div id="setMoney" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="display:inline-block;position: relative;margin-left:50px;width: 104px;" >Đặt</div>'
  );
  div.append("<br>");
  div.append(
    'Đặt người hâm mộ thành: <input id="fansField" type="text" maxlength="35" style="width:170px;font-size: 22pt"/> '
  );
  div.append(
    '<div id="setFans" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="display:inline-block;position: relative;margin-left:50px;width: 104px;" >Đặt</div>'
  );
  div.append("<br>");

  div.append('<div id="cheatmodLbl" class="windowTitle smallerWindowTitle">Thử nghiệm!</div><br>');
  div.append(
    '<div style="margin-left:50px;width: 450px">Di chuyển thời gian, chỉ dùng cho phát triển/kiểm thử mod! Quay về quá khứ có thể tạo trùng nền tảng, đi tới tương lai thường hoạt động ổn.</div>'
  );
  div.append('<div id="cheatmod_date" style="text-align:center;margin-left:50px;width: 450px"></div>');
  div.append('<div class="volumeSlider"></div>');
  div.append(
    '<div id="moveToDate" class="selectorButton whiteButton" onclick="UI.pickCheatClick(this)" style="margin-left:50px;width: 450px">Chuyển đến ngày</div>'
  );

  UI.pickCheatClick = function (a) {
    Sound.click();
    switch (a.id) {
      case "money1M":
        addMoney(1000000);
        break;
      case "money10M":
        addMoney(10000000);
        break;
      case "money100M":
        addMoney(100000000);
        break;
      case "money1B":
        addMoney(1000000000);
        break;
      case "research":
        addResearchPoints();
        break;
      case "fans1M":
        addFans(1000000);
        break;
      case "fans10M":
        addFans(10000000);
        break;
      case "fans100M":
        addFans(100000000);
        break;
      case "dreamteam":
        addDreamTeam();
        break;
      case "bteam":
        addBTeam();
        break;
      case "proDeveloper":
        createProDeveloper();
        break;
      case "moveToLvl4":
        moveToLevel4();
        break;
      case "AAAResearch":
        addAAAResearch();
        break;
      case "SequelResearch":
        addSequelResearch();
        break;
      case "moveToDate":
        moveToDate();
        break;
      case "removeNeedForVacationForStaff":
        removeNeedForVacationForStaff();
        break;
      case "hype10":
        addHype(10);
        break;
      case "hype50":
        addHype(50);
        break;
      case "hype100":
        addHype(100);
        break;
      case "setPerfectScoreEnabled":
        setPerfectScoreEnabled();
        break;
      case "setNoBugsModeEnabled":
        setNoBugsModeEnabled();
        break;
      case "addAllTopics":
        addAllTopics();
        break;
      case "setFastResearchModeEnabled":
        setFastResearchEnabled();
        break;
      case "showAllHintsEnabled":
        setShowAllHintsEnabled();
        break;
      case "generateNewTrend":
        generateNewTrend();
        break;
      case "setMoney":
        setMoney();
        break;
      case "setFans":
        setFans();
        break;
      default:
        return;
    }
  };

  function moveToDate() {
    GameManager.gameTime = new_date * (GameManager.SECONDS_PER_WEEK * 1e3);
    //GameManager.company.currentWeek = GameManager.gameTime;
    General.proceedOneWeek(GameManager.company, new_date);
  }

  function setDate(d) {
    new_date = d;

    const a = (Math.floor(d) % 4) + 1;
    const c = Math.floor(d) / 4;
    const b = c / 12 + 1;
    const year = Math.floor(b);
    const month = Math.floor((c % 12) + 1);
    const week = Math.floor(a);

    const div = $("#CheatContainer");
    div.find("#cheatmod_date").html("Y" + year + " M" + month + " W" + week);
  }

  const original_showContextMenu = UI._showContextMenu;
  const new_showContextMenu = function (b, c, d, h) {
    if (b == "competitorMod") {
    } else {
      c.push({
        label: "Chế độ gian lận...",
        action: function () {
          Sound.click();
          GameManager.resume(true);

          generateTechLevelScreen();
          const div = $("#CheatContainer");
          div.scrollTop();
          $("#CheatContainer").css("z-index", "5400");
          div.gdDialog({
            popout: true,
            close: true,
            onClose: function () {
              const div = $("#cheatmodTechLevels");
              div.empty();
            },
          });
        },
      });

      div.animate(
        {
          scrollTop: $("#cheatmodtop").offset().top,
        },
        2000
      );

      //set current cash & fans textFields
      div.find("#moneyField").val(UI.getLongNumberString(GameManager.company.cash));
      div.find("#fansField").val(UI.getLongNumberString(GameManager.company.fans));

      //test slider
      div.find(".volumeSlider").slider({
        min: 0,
        max: 2160,
        range: "min",
        value: Math.floor(GameManager.company.currentWeek),
        animate: false,
        slide: function (a, b) {
          const c = b.value;
          setDate(c);
        },
      });
      setDate(GameManager.company.currentWeek);
    }
    original_showContextMenu(b, c, d, h);
  };
  UI._showContextMenu = new_showContextMenu;

  //always perfect scores easy way
  const getPerfectScoreComment = function (hasPerfectScore) {
    if (hasPerfectScore == false) {
      return [
        "A masterpiece.".localize(),
        "Best of its kind.".localize(),
        "Truly great.".localize(),
        "Everyone loves it!".localize(),
        "Must have!".localize(),
        "Outstanding achievement.".localize(),
        "Awesome!".localize(),
        "My new favorite!".localize(),
      ].pickRandom();
    } else {
      return [
        "11 out of 10. Game of the year, any year!".localize(),
        "11 out of 10. Nuff said.".localize(),
        "11 out of 10. A exceptional score for an exceptional game.".localize(),
        "11 out of 10. Rules don't apply to this outstanding game.".localize(),
      ].pickRandom();
    }
  };

  const setPerfectScores = function (e) {
    e.reviews[0].score = 10;
    e.reviews[0].message = getPerfectScoreComment(false);
    e.reviews[1].score = 10;
    e.reviews[1].message = getPerfectScoreComment(false);
    e.reviews[2].score = 10;
    e.reviews[2].message = getPerfectScoreComment(false);

    const r = GameManager.company.getRandom();
    if (r >= 0.7) {
      e.reviews[3].score = 11;
      e.reviews[3].message = getPerfectScoreComment(true);
    } else {
      e.reviews[3].score = 10;
      e.reviews[3].message = getPerfectScoreComment(false);
    }

    e.game.score = 10;
  };

  setPerfectScoreEnabled = function () {
    let div;

    if (perfectScores) {
      TechTycoon.off(TechTycoon.eventKeys.gameplay.afterGameReview, setPerfectScores);
      div = $("#CheatContainer");
      div.find("#setPerfectScoreEnabled").html("Bật luôn đạt điểm hoàn hảo");
      perfectScores = false;
    } else {
      TechTycoon.on(TechTycoon.eventKeys.gameplay.afterGameReview, setPerfectScores);
      div = $("#CheatContainer");
      div.find("#setPerfectScoreEnabled").html("Tắt luôn đạt điểm hoàn hảo");
      perfectScores = true;
    }
  };

  //remove bugs
  const old_updateCharacters = GameManager.updateCharacters;
  const new_updateCharacters = function () {
    if (
      noBugsMode &&
      typeof GameManager.company.currentGame != "undefined" &&
      GameManager.company.currentGame != null
    ) {
      GameManager.company.currentGame.bugs = 0;
    }
    old_updateCharacters();
    if (
      noBugsMode &&
      typeof GameManager.company.currentGame != "undefined" &&
      GameManager.company.currentGame != null
    ) {
      GameManager.company.currentGame.bugs = 0;
    }
  };
  GameManager.updateCharacters = new_updateCharacters;

  setNoBugsModeEnabled = function () {
    let div;

    if (noBugsMode) {
      div = $("#CheatContainer");
      div.find("#setNoBugsModeEnabled").html("Bật chế độ không lỗi");
      noBugsMode = false;
    } else {
      div = $("#CheatContainer");
      div.find("#setNoBugsModeEnabled").html("Tắt chế độ không lỗi");
      noBugsMode = true;
    }
  };

  //instant research
  const old_increaseResearchProgress = GameManager.increaseResearchProgress;
  const new_increaseResearchProgress = function (researcher, progress) {
    if (
      typeof researcher.currentResearch != "undefined" &&
      researcher.currentResearch != null &&
      researcher.currentResearch.type == "training"
    ) {
      old_increaseResearchProgress(researcher, progress);
    } else {
      if (fastResearch) {
        const researchTemp = GameManager.currentResearches.first(function (c) {
          return c.staffId === researcher.id;
        });
        if (GameManager.currentFeature || GameManager.currentEngineDev)
          GameManager.finishResearch(researcher, researchTemp);
        else researcher.endWorking();
      } else {
        old_increaseResearchProgress(researcher, progress);
      }
    }
  };
  GameManager.increaseResearchProgress = new_increaseResearchProgress;

  setFastResearchEnabled = function () {
    let div;

    if (fastResearch) {
      div = $("#CheatContainer");
      div.find("#setFastResearchModeEnabled").html("Bật chế độ nghiên cứu nhanh");
      fastResearch = false;
    } else {
      div = $("#CheatContainer");
      div.find("#setFastResearchModeEnabled").html("Tắt chế độ nghiên cứu nhanh");
      fastResearch = true;
    }
  };

  //generate trend
  generateNewTrend = function () {
    if (GameManager.company.currentLevel == 1) {
      GameManager.company.notifications.push(
        new Notification(
          "CheatMod",
          "Không thể tạo xu hướng ở cấp đầu tiên (ga-ra). Vui lòng chuyển sang cấp tiếp theo."
        )
      );
      return;
    }

    if (
      typeof GameManager.company.flags.trends != "undefined" &&
      GameManager.company.flags.trends != null
    ) {
      GameManager.company.flags.trends = {};
    }
    GameManager.company.flags.trends.currentTrend = null;

    do {
      GameManager.company.flags.trends.expireBy = GameManager.gameTime - 1;
      GameTrends.updateTrends(GameManager.company);
    } while (GameManager.company.flags.trends.currentTrend == null);
  };

  //techlevels
  let xpItems = [];
  generateTechLevelScreen = function () {
    let div, i, feature, gain, item;

    xpItems = [];
    const game = GameManager.company.gameLog.last();

    if (typeof game == "undefined" || game == null) {
      div = $("#cheatmodTechLevels");
      div.append("Yêu cầu: Cần ít nhất 1 game đã phát hành");
      return;
    }

    const selectedGameFeatures = game.features;
    for (i = 0; i < game.featureLog.length; i++) {
      let mission = game.featureLog[i];
      if (mission.missionType != "mission") continue;

      feature = General.getMission(mission.id);

      gain = 0;
      item = {
        originalItem: feature,
        name: feature.name,
        level: LevelCalculator.getLevel(feature.experience),
        progress: LevelCalculator.getProgressToNextLevel(feature.experience),
        xpGain: gain,
        progressColor: "orange",
        progressGainColor: "#FFC456",
      };
      xpItems.push(item);
    }

    const allFeatures = GameManager.company.features;
    for (i = 0; i < allFeatures.length; i++) {
      feature = allFeatures[i];
      if (!feature.showXPGain) continue;

      gain = 0;
      item = {
        originalItem: feature,
        name: feature.name,
        level: LevelCalculator.getLevel(feature.experience),
        progress: LevelCalculator.getProgressToNextLevel(feature.experience),
        xpGain: gain,
        progressColor: "orange",
        progressGainColor: "#FFC456",
      };
      xpItems.push(item);
    }

    div = $("#cheatmodTechLevels");
    div.empty();
    const featureElementTemplate = $(".releaseGameFeatureTemplate");
    for (i = 0; i < xpItems.length; i++) {
      let element = featureElementTemplate.clone();

      div.append(element);
      element.append(
        '<div id="featureTechLvl" class="selectorButton whiteButton" onclick="CheatModKristof1104.addTechLevel({0})" style="display:inline-block;position: relative;margin: 0px;top:3px;line-height: 20px;height:22px;width: 22px;" >+</div>'.format(
          i
        )
      );

      element.css("font-size", 12 + "pt");

      item = xpItems[i];
      (function (element, item) {
        element.find(".featureName").text(item.name);
        element.find(".featureLevel").text("Lvl. ".localize() + item.level);
        const featureLevelUp = element.find(".featureLevelUp");
        featureLevelUp.hide();
        element
          .find(".featureProgress")
          .css({
            width: item.progress - 1 + "%",
          })
          .css({
            "background-color": item.progressColor,
          });
        const featureGain = element.find(".featureProgressGain").css({
          "background-color": item.progressGainColor,
        });
        featureGain["css_width_percent"] = 0;
        const featureGainCaption = element.find(".featureGainCaption");
        featureGainCaption["klug_number_int_text"] = 0;
      })(element, item);
    }
  };

  CheatModKristof1104.addTechLevel = function (i) {
    const feature = xpItems[i];
    let xpNeeded = LevelCalculator.getXpToNextLevel(feature.originalItem.experience);
    const lvl = LevelCalculator.getLevel(feature.originalItem.experience);
    const baseXp = LevelCalculator.getXpForLevel(lvl);
    xpNeeded -= baseXp;
    feature.originalItem.experience += xpNeeded;
    generateTechLevelScreen();
  };

  //Add Tech and design points during game dev
  CheatModKristof1104.addTechAndDesignPointsButtons = function () {
    const div = $("#canvasContainer");
    const designButton = $(
      '<div id="cheatModDesignPoints" class="selectorButton " style="background-color: orange;position:absolute;line-height: 25px;height:30px;width: 30px; opacity=0;-webkit-border-radius: 999px;-moz-border-radius: 999px;border-radius: 999px;behavior: url(PIE.htc);">' +
        "+" +
        "</div>"
    );
    const techButton = $(
      '<div id="cheatModTechPoints" class="selectorButton " style="background-color: deepskyblue;position:absolute;line-height: 25px;height:30px;width: 30px; opacity=0;-webkit-border-radius: 999px;-moz-border-radius: 999px;border-radius: 999px;behavior: url(PIE.htc);">' +
        "+" +
        "</div>"
    );
    const designButton100 = $(
      '<div id="cheatModDesignPoints100" class="selectorButton " style="background-color: orange;position:absolute;line-height: 35px;height:40px;width: 40px; opacity=0;-webkit-border-radius: 999px;-moz-border-radius: 999px;border-radius: 999px;behavior: url(PIE.htc);">' +
        "+" +
        "</div>"
    );
    const techButton100 = $(
      '<div id="cheatModTechPoints100" class="selectorButton " style="background-color: deepskyblue;position:absolute;line-height: 35px;height:40px;width: 40px; opacity=0;-webkit-border-radius: 999px;-moz-border-radius: 999px;border-radius: 999px;behavior: url(PIE.htc);">' +
        "+" +
        "</div>"
    );
    const research = $(
      '<div id="cheatModAddResearch" class="selectorButton " style="background-color: #006AFF;color:white;position:absolute;line-height: 25px;height:30px;width: 30px; opacity=0;-webkit-border-radius: 999px;-moz-border-radius: 999px;border-radius: 999px;behavior: url(PIE.htc);">' +
        "+" +
        "</div>"
    );
    div.append(designButton);
    div.append(techButton);
    div.append(designButton100);
    div.append(techButton100);
    div.append(research);
    $("#cheatModDesignPoints").css(
      "left",
      VisualsManager.gameStatusBar.x + VisualsManager.gameStatusBar.designPoints.x - 14
    );
    $("#cheatModDesignPoints").css(
      "top",
      VisualsManager.gameStatusBar.y + VisualsManager.gameStatusBar.designPoints.y + 82
    );
    $("#cheatModDesignPoints").click(function () {
      CheatModKristof1104.addTechAndDesignPoints(true);
      return false;
    });
    $("#cheatModTechPoints").css(
      "left",
      VisualsManager.gameStatusBar.x + VisualsManager.gameStatusBar.technologyPoints.x - 14
    );
    $("#cheatModTechPoints").css(
      "top",
      VisualsManager.gameStatusBar.y + VisualsManager.gameStatusBar.technologyPoints.y + 82
    );
    $("#cheatModTechPoints").click(function () {
      CheatModKristof1104.addTechAndDesignPoints(false);
      return false;
    });
    $("#cheatModDesignPoints100").css(
      "left",
      VisualsManager.gameStatusBar.x + VisualsManager.gameStatusBar.designPoints.x + 16
    );
    $("#cheatModDesignPoints100").css(
      "top",
      VisualsManager.gameStatusBar.y + VisualsManager.gameStatusBar.designPoints.y + 82
    );
    $("#cheatModDesignPoints100").click(function () {
      CheatModKristof1104.addTechAndDesignPoints(true, true);
      return false;
    });
    $("#cheatModTechPoints100").css(
      "left",
      VisualsManager.gameStatusBar.x + VisualsManager.gameStatusBar.technologyPoints.x + 16
    );
    $("#cheatModTechPoints100").css(
      "top",
      VisualsManager.gameStatusBar.y + VisualsManager.gameStatusBar.technologyPoints.y + 82
    );
    $("#cheatModTechPoints100").click(function () {
      CheatModKristof1104.addTechAndDesignPoints(false, true);
      return false;
    });
    $("#cheatModAddResearch").css("left", VisualsManager.researchPoints.x);
    $("#cheatModAddResearch").css("top", VisualsManager.researchPoints.y + 72);
    $("#cheatModAddResearch").click(function () {
      addResearchPoints();
      return false;
    });
  };

  CheatModKristof1104.addTechAndDesignPoints = function (design, addBy100) {
    if (!GameManager.company.isCurrentlyDevelopingGame()) return;

    const game = GameManager.company.currentGame;

    if (typeof addBy100 != "undefined" && addBy100 != null) {
      if (design) {
        game.designPoints += 100;
      } else {
        game.technologyPoints += 100;
      }
    } else {
      if (design) {
        game.designPoints += 10;
      } else {
        game.technologyPoints += 10;
      }
    }
    VisualsManager.updatePoints();
  };

  let designAndTechAdded = false;
  const initTechAndDesignButtons = function (data) {
    if (designAndTechAdded == false) {
      CheatModKristof1104.addTechAndDesignPointsButtons();
      designAndTechAdded = true;
    }
  };
  TechTycoon.on(TechTycoon.eventKeys.gameplay.weekProceeded, initTechAndDesignButtons);

  //knowledge
  const old_hasComboKnowledge = Knowledge.hasComboKnowledge;
  const new_hasComboKnowledge = function (company, game, source) {
    if (showAllHints) {
      return true;
    } else {
      return old_hasComboKnowledge(company, game, source);
    }
  };
  Knowledge.hasComboKnowledge = new_hasComboKnowledge;

  const old_hasTrainingKnowledge = Knowledge.hasTrainingKnowledge;
  const new_hasTrainingKnowledge = function (training) {
    if (showAllHints) {
      return true;
    } else {
      return old_hasTrainingKnowledge(training);
    }
  };
  Knowledge.hasTrainingKnowledge = new_hasTrainingKnowledge;

  const old_hasMissionWeightingKnowledge = Knowledge.hasMissionWeightingKnowledge;
  const new_hasMissionWeightingKnowledge = function (company, mission, game, ignoreTopic, source) {
    if (showAllHints) {
      return true;
    } else {
      return old_hasMissionWeightingKnowledge(company, mission, game, ignoreTopic, source);
    }
  };
  Knowledge.hasMissionWeightingKnowledge = new_hasMissionWeightingKnowledge;

  const old_getPlatformGenreWeightingKnowledge = Knowledge.getPlatformGenreWeightingKnowledge;
  const new_getPlatformGenreWeightingKnowledge = function (company, platform) {
    if (showAllHints) {
      const match = { id: platform.id };
      match["genreWeightings"] =
        "undefined" != typeof GameGenre && GameGenre.getAll
          ? GameGenre.getAll().map(() => {
              return 0;
            })
          : [0, 0, 0, 0, 0, 0];
      match["genreWeightings"] = platform.genreWeightings;
      return match["genreWeightings"];
    } else {
      return old_getPlatformGenreWeightingKnowledge(company, platform);
    }
  };
  Knowledge.getPlatformGenreWeightingKnowledge = new_getPlatformGenreWeightingKnowledge;

  const old_getPlatformAudienceWeightingKnowledge = Knowledge.getPlatformAudienceWeightingKnowledge;
  const new_getPlatformAudienceWeightingKnowledge = function (company, platform) {
    if (showAllHints) {
      const match = { id: platform.id };
      match["audienceWeightings"] = [0, 0, 0];
      const weighting1 = Platforms.getAudienceWeighting([platform], "young", true);
      const weighting2 = Platforms.getAudienceWeighting([platform], "everyone", true);
      const weighting3 = Platforms.getAudienceWeighting([platform], "mature", true);

      match["audienceWeightings"][0] = weighting1;
      match["audienceWeightings"][1] = weighting2;
      match["audienceWeightings"][2] = weighting3;

      return match["audienceWeightings"];
    } else {
      return old_getPlatformAudienceWeightingKnowledge(company, platform);
    }
  };
  Knowledge.getPlatformAudienceWeightingKnowledge = new_getPlatformAudienceWeightingKnowledge;

  const old_getTopicAudienceWeightingKnowledge = Knowledge.getTopicAudienceWeightingKnowledge;
  const new_getTopicAudienceWeightingKnowledge = function (company, topic, audience, target) {
    if (showAllHints) {
      const match = { id: topic.id };
      match["audienceWeightings"] = [0, 0, 0];
      const weighting1 = General.getAudienceWeighting(topic.audienceWeightings, "young");
      const weighting2 = General.getAudienceWeighting(topic.audienceWeightings, "everyone");
      const weighting3 = General.getAudienceWeighting(topic.audienceWeightings, "mature");

      match["audienceWeightings"][0] = weighting1;
      match["audienceWeightings"][1] = weighting2;
      match["audienceWeightings"][2] = weighting3;

      return match["audienceWeightings"];
    } else {
      return old_getTopicAudienceWeightingKnowledge(company, topic, audience, target);
    }
  };
  Knowledge.getTopicAudienceWeightingKnowledge = new_getTopicAudienceWeightingKnowledge;

  setShowAllHintsEnabled = function () {
    let div;

    if (showAllHints) {
      div = $("#CheatContainer");
      div.find("#showAllHintsEnabled").html("Bật chế độ hiện toàn bộ gợi ý");
      showAllHints = false;
    } else {
      div = $("#CheatContainer");
      div.find("#showAllHintsEnabled").html("Tắt chế độ hiện toàn bộ gợi ý");
      showAllHints = true;
    }
  };
})();
