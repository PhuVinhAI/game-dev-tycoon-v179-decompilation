/**
 * domain/content/training.js — Data + logic các khoá training cho nhân vật.
 * Định nghĩa global: Training. Mỗi item: id, name, cost (tiền), pointsCost (research points),
 *   duration (ms game), canSee/canUse(staffMember, company), tick/complete(staffMember),
 *   các hệ số kỹ năng tF/dF/rF/sF/qF (tech/design/research/speed/quality — KHÔNG đổi tên, API mod)
 *   và maxP (trần điểm kỹ năng nhận được).
 * Gồm cả các "training" đặc biệt: phát triển patch, game report (postMortem), coding contest,
 * specialization theo từng lĩnh vực dev (sinh động từ Missions).
 *
 * Quirk gốc: `category`/`categoryDisplayName` là implicit global (gán không var),
 * được gán lại nhiều lần dọc file làm "biến chạy" cho từng nhóm — giữ nguyên.
 */
var Training = {};
(function() {
  var training = Training;
  // Các training mà nhân vật này được thấy: có canSee thì theo canSee, không có thì theo canUse
  training.getAvailableTraining = function(staffMember) { for (var available = [], allTrainings = training.getAllTrainings(), i = 0; i < allTrainings.length; i++) { var item = allTrainings[i];
      item.canSee && item.canSee(staffMember, GameManager.company) || void 0 === item.canUse ? available.push(item) : !item.canSee && item.canUse(staffMember, GameManager.company) && available.push(item) } return available };
  // Gom mọi training: các specialization sinh động + mọi property của Training có đủ id/pointsCost/duration
  training.getAllTrainings = function() { var items = [];
    items.addRange(buildSpecializationTrainings()); for (var key in training)
      if (training.hasOwnProperty(key)) { var entry = training[key];
        void 0 != entry.id && void 0 != entry.pointsCost && void 0 != entry.duration && (entry.isTraining = !0, items.push(entry)) } return items };
  category = "Management";
  categoryDisplayName =
    "Management".localize();
  // Khoá quản lý đầu tiên — mở khả năng thuê nhân viên (maxStaff 1 -> 5)
  training.managementL1 = {
    id: "Management1",
    name: "Staff Management".localize(),
    cost: 25E3,
    pointsCost: 0,
    duration: 12E3,
    canUse: function(staffMember, company) { return 0 == staffMember.id && 2 <= company.currentLevel && 1 === company.maxStaff },
    complete: function(staffMember) {
      // Tái sử dụng biến (quirk gốc): staffMember -> nội dung thông báo
      staffMember = "Well done!\nYou've successfully completed your management course and you are now able to hire your very first employee!\n To get started close this message and then {0} the 'Fill Position...' button which is visible near the big desk.".localize();
      staffMember = staffMember.format(Tutorial.getClickVerb());
      GameManager.company.maxStaff = 5;
      GameManager.company.notifications.push(new Notification("Training Complete".localize(), staffMember, "OK".localize()));
      VisualsManager.refreshHiringButtons()
    },
    category: category,
    categoryDisplayName: categoryDisplayName
  };
  // Đào tạo nhập môn cho nhân viên mới (trong 30k ms đầu sau khi thuê) — hồi hiệu suất nhanh
  training.WelcomeTraining = {
    id: "WelcomeTraining",
    name: "Staff Welcome Training".localize(),
    pointsCost: 0,
    cost: 1E4,
    duration: 5E3,
    canUse: function(staffMember, company) { return !staffMember.flags.didWelcomeTraining && staffMember.flags.hiredTimestamp && staffMember.flags.hiredTimestamp > GameManager.gameTime - 3E4 },
    tick: function(staffMember, deltaTime) {
      staffMember.adjustEfficiency(deltaTime /
        5E3 * 0.2)
    },
    complete: function(staffMember) { staffMember.flags.didWelcomeTraining = !0 },
    category: "Special",
    categoryDisplayName: "Special".localize()
  };
  // "Training" phát triển patch (kích hoạt từ event patchRequired, không hiện trong menu)
  training.patchGame = {
    id: "PatchGame",
    name: "Develop patch".localize(),
    duration: 8E3,
    pointsCost: 0,
    isTraining: !0,
    canUse: function() { return !1 },
    // Patch kịp lúc (tin "không chịu patch" chưa đăng): sửa nội dung tin thành khen + hoàn fan;
    // trễ: tin chê riêng + chỉ hoàn nửa số fan
    complete: function(staffMember) {
      VisualsManager.getCharacterOverlay(staffMember).saySomething("patch complete".localize(), 1500);
      // Tái sử dụng biến (quirk gốc): staffMember -> company
      staffMember = GameManager.company;
      var fansChange = staffMember.flags.patchData.fansChange,
        gameName = staffMember.flags.patchData.gameName,
        patchNotification = staffMember.notifications.first(function(candidate) { return candidate.flags && candidate.flags.isPatchNotification });
      patchNotification ? (patchNotification.text = "{0} has recently released a much needed patch for {1}.\nOne fan said: 'I love companies like {0}. They don't just milk their customers for more money but also understand our concerns and make sure that we can enjoy our games!'.".localize().format(staffMember.name, gameName), patchNotification.adjustFans(fansChange)) : (staffMember.notifications.push(new Notification("News".localize(), "It seems that {0} has finally released their patch for {1}. One fan said: 'I can't believe it took them so long to release a patch! I surely hope that they are more efficient next time!'".localize().format(staffMember.name,
        gameName), "OK".localize())), staffMember.adjustFans(Math.floor(fansChange / 2)))
    }
  };
  // Game report (mục "postMortem") — sinh research points dần trong lúc phân tích game
  training.postMortem = {
    id: "postMortem",
    name: void 0,
    baseDuration: 7E3,
    duration: 7E3,
    pointsCost: 0,
    isTraining: !0,
    progressColor: "purple",
    canUse: function() { return !1 },
    // Spawn điểm R rải rác theo tiến độ: tổng điểm mục tiêu ~ researchFactor x 10 (+0..25% random)
    tick: function(staffMember, deltaTime) {
      var research = staffMember.currentResearch;
      if (void 0 === research.lastSpawnTick) research.lastSpawnTick = 0, research.targetRPoints = research.duration / training.postMortem.baseDuration * staffMember.researchFactor * 10, research.targetRPoints += 0.25 * research.targetRPoints * GameManager.company.getRandom(), research.currentRPoints = 0, research.nextCheck = 200 + 250 * GameManager.company.getRandom();
      else { var elapsed = research.duration * research.progress; if (elapsed - research.lastSpawnTick >= research.nextCheck) { research.lastSpawnTick = elapsed; var pointsDue = research.targetRPoints * research.progress; if (Math.floor(pointsDue) > Math.floor(research.currentRPoints)) { for (var pointsDue = Math.floor(pointsDue - research.currentRPoints), i = 0; i < pointsDue; i++) staffMember.spawnPoints(1, "r", 50 * i);
            research.currentRPoints += pointsDue } research.nextCheck = Math.min(research.duration - elapsed - 50, 350 + 3E3 * GameManager.company.getRandom()) } }
    },
    complete: function(staffMember) {
      var gameId = staffMember.flags.postMortemGameId,
        game = GameManager.company.getGameById(gameId);
      // "{PostMortemComplete}" là notification đặc biệt — UI render màn hình game report
      game && (game.flags.postMortemCompleted = !0, gameId = new Notification("{PostMortemComplete}",
        gameId), staffMember.flags.postMortemGameId = null, GameManager.company.notifications.push(gameId), Tutorial.gameReportComplete(0.3))
    }
  };
  category = "Specialists";
  categoryDisplayName = "Specialists".localize();
  training.designSpecialist = {
    id: "designSpecialist",
    name: "Design Specialist (Req. 700 D)".localize(),
    category: category,
    categoryDisplayName: categoryDisplayName,
    cost: 5E6,
    pointsCost: 100,
    duration: 2E4,
    canSee: function(staffMember, company) { return 4 == company.currentLevel && company.flags.dTSpecialistTrainingEnabled && !staffMember.flags.designSpecialist && !staffMember.flags.technologySpecialist },
    canUse: function(staffMember, company) { return 700 <= staffMember.getDesignSkillPoints() },
    complete: function(staffMember) { staffMember.flags.designSpecialist = !0;
      Tutorial.additionalSpecialists(10) },
    style: "trainingItemSmall"
  };
  training.techSpecialist = {
    id: "techSpecialist",
    name: "Technology Specialist (Req. 700 T)".localize(),
    category: category,
    categoryDisplayName: categoryDisplayName,
    cost: 5E6,
    pointsCost: 100,
    duration: 2E4,
    canSee: function(staffMember, company) { return 4 == company.currentLevel && company.flags.dTSpecialistTrainingEnabled && !staffMember.flags.designSpecialist && !staffMember.flags.technologySpecialist },
    canUse: function(staffMember,
      company) { return 700 <= staffMember.getTechnologySkillPoints() },
    complete: function(staffMember) { staffMember.flags.technologySpecialist = !0 },
    style: "trainingItemSmall"
  };
  // Mở kỹ năng Boost (level nhân vật >= 5, 500 D hoặc T)
  training.boostL1 = {
    id: "BoostL1",
    name: "Boost (Req. D:500 or T:500)".localize(),
    cost: 1E6,
    pointsCost: 20,
    duration: 15E3,
    canSee: function(staffMember) { return 0 == staffMember.maxBoostLevel && 5 <= staffMember.getLevel() },
    canUse: function(staffMember, company) { return 500 <= staffMember.getDesignSkillPoints() || 500 <= staffMember.getTechnologySkillPoints() },
    complete: function(staffMember) { staffMember.maxBoostLevel = 2;
      staffMember.boostLevel = 0;
      staffMember.boostRechargeProgress = 0;
      UI._resetBoostUI();
      Tutorial.boosts() },
    category: "Special",
    categoryDisplayName: "Special".localize()
  };
  training.boostL2 = { id: "BoostL2", name: "Boost Max. Level 3 (Req. D:700 or T:700)".localize(), cost: 2E6, pointsCost: 50, duration: 15E3, canSee: function(staffMember) { return 2 == staffMember.maxBoostLevel && 6 <= staffMember.getLevel() }, canUse: function(staffMember, company) { return 700 <= staffMember.getDesignSkillPoints() || 700 <= staffMember.getTechnologySkillPoints() }, complete: function(staffMember) { staffMember.maxBoostLevel = 3 }, category: "Special", categoryDisplayName: "Special".localize(), style: "trainingItemSmall" };
  // Sinh training "Specialization" cho từng lĩnh vực dev (Engine, Gameplay, Story…):
  // yêu cầu D/T = 900 x hệ số lĩnh vực, nhân vật level 7+ và chưa là expert
  var buildSpecializationTrainings = function() {
    for (var result = [], devMissions = Missions.getAllMissions().filter(function(mission) {
        return "dev" ===
          mission.missionType
      }), i = 0; i < devMissions.length; i++) {
      var mission = devMissions[i],
        designReq = Math.round(900 * mission.designFactor),
        techReq = Math.round(900 * mission.technologyFactor);
      (function(designReq, techReq, mission) {
        var item = {
          id: "specialization_" + mission.id,
          category: "Specialization",
          categoryDisplayName: "Specialization".localize(),
          name: "{0} [Req. {1}D/{2}T]".localize().format(mission.name, designReq, techReq),
          cost: 5E6,
          pointsCost: 200,
          duration: 2E4,
          canSee: function(staffMember) { return 7 <= staffMember.getLevel() && !staffMember.flags.expert },
          canUse: function(staffMember) { return 500 * staffMember.technologyFactor > techReq && 500 * staffMember.designFactor > designReq },
          complete: function(staffMember) {
            staffMember.flags.expert =
              mission.id;
            VisualsManager.getCharacterOverlay(staffMember).refreshName()
          },
          isTraining: !0,
          style: "trainingItemSmall"
        };
        result.push(item)
      })(designReq, techReq, mission)
    }
    return result
  };
  // Thi lập trình nội bộ (kích hoạt từ event codingContest, không hiện trong menu)
  training.codingContest = {
    id: "codingContest",
    name: "Coding contest".localize(),
    duration: 3E4,
    pointsCost: 0,
    basePoints: 12,
    isTraining: !0,
    isSkillTraining: !0,
    tF: 0.2,
    dF: 0.2,
    rF: 1,
    sF: 0.3,
    qF: 0,
    maxP: 900,
    canUse: function() { return !1 },
    complete: function(staffMember) {
      VisualsManager.getCharacterOverlay(staffMember).saySomething("done".localize("word appears on top of staff when they finish a coding contest"), 1500);
      staffMember.flags.codingContestDone =
        GameManager.gameTime;
      DecisionNotifications.codingContestParticipationFinished()
    },
    category: "Skills"
  };
  category = "Teach and learn";
  categoryDisplayName = "Teach and learn".localize();
  training.designTraining3 = { id: "designTraining3", name: "Game Design Course".localize(), cost: 14E4, pointsCost: 30, duration: 2E4, basePoints: 13, tF: 0.2, dF: 1, rF: 0.1, sF: 0, qF: 0, maxP: 900, canUse: function(staffMember, company) { return company.flags.trainingV3Enabled }, category: category, categoryDisplayName: categoryDisplayName, isSkillTraining: !0 };
  training.techTraining3 = {
    id: "techTraining3",
    name: "Programming Course".localize(),
    cost: 14E4,
    pointsCost: 30,
    duration: 2E4,
    basePoints: 13,
    tF: 1,
    dF: 0.2,
    rF: 0.1,
    sF: 0,
    qF: 0,
    maxP: 900,
    canUse: function(staffMember, company) { return company.flags.trainingV3Enabled },
    category: category,
    categoryDisplayName: categoryDisplayName,
    isSkillTraining: !0
  };
  training.speedTraining3 = {
    id: "speedTraining3",
    name: "Product Management Course".localize(),
    cost: 14E4,
    pointsCost: 30,
    duration: 2E4,
    basePoints: 13,
    tF: 0.1,
    dF: 0.1,
    rF: 0.2,
    sF: 1,
    qF: 0,
    maxP: 900,
    canUse: function(staffMember, company) { return company.flags.trainingV3Enabled },
    category: category,
    categoryDisplayName: categoryDisplayName,
    isSkillTraining: !0
  };
  training.researchTraining3 = { id: "researchTraining3", name: "R&D Course".localize(), cost: 14E4, pointsCost: 30, duration: 2E4, basePoints: 13, tF: 0.1, dF: 0.1, rF: 1, sF: 0.1, qF: 0, maxP: 900, canUse: function(staffMember, company) { return company.flags.trainingV3Enabled }, category: category, categoryDisplayName: categoryDisplayName, isSkillTraining: !0 };
  category = "Practice, Practice, Practice";
  categoryDisplayName = "Practice, Practice, Practice".localize();
  training.designTraining2 = {
    id: "designTraining2",
    name: "G3 Pixel Cup".localize(),
    cost: 7E4,
    pointsCost: 10,
    duration: 2E4,
    basePoints: 12,
    tF: 0.2,
    dF: 1,
    rF: 0.1,
    sF: 0,
    qF: 0,
    maxP: 700,
    canUse: function(staffMember, company) { return company.flags.trainingV2Enabled },
    category: category,
    categoryDisplayName: categoryDisplayName,
    isSkillTraining: !0
  };
  training.techTraining2 = { id: "techTraining2", name: "G3 Code Jam".localize(), cost: 7E4, pointsCost: 10, duration: 2E4, basePoints: 12, tF: 1, dF: 0.2, rF: 0.1, sF: 0, qF: 0, maxP: 700, canUse: function(staffMember, company) { return company.flags.trainingV2Enabled }, category: category, categoryDisplayName: categoryDisplayName, isSkillTraining: !0 };
  training.holisticTraining2 = { id: "holisticTraining2", name: "G3 Game Jam".localize(), cost: 7E4, pointsCost: 10, duration: 2E4, basePoints: 12, tF: 0.5, dF: 0.5, rF: 0.1, sF: 0, qF: 0, maxP: 700, canUse: function(staffMember, company) { return company.flags.trainingV2Enabled }, category: category, categoryDisplayName: categoryDisplayName, isSkillTraining: !0 };
  training.speedTraining2 = {
    id: "speedTraining2",
    name: "G3 Time Trials".localize(),
    cost: 7E4,
    pointsCost: 10,
    duration: 2E4,
    basePoints: 12,
    tF: 0.1,
    dF: 0.1,
    rF: 0.2,
    sF: 1,
    qF: 0,
    maxP: 700,
    canUse: function(staffMember, company) { return company.flags.trainingV2Enabled },
    category: category,
    categoryDisplayName: categoryDisplayName,
    isSkillTraining: !0
  };
  training.researchTraining2 = { id: "researchTraining2", name: "G3 Innovation Challenge".localize(), cost: 7E4, pointsCost: 10, duration: 2E4, basePoints: 12, tF: 0.1, dF: 0.1, rF: 1, sF: 0.1, qF: 0, maxP: 700, canUse: function(staffMember, company) { return company.flags.trainingV2Enabled }, category: category, categoryDisplayName: categoryDisplayName, isSkillTraining: !0 };
  category = "Book studies";
  categoryDisplayName = "Book studies".localize();
  training.holisticTraining = {
    id: "holisticTraining",
    name: "Game dev gems".localize(),
    cost: 15E3,
    pointsCost: 5,
    duration: 2E4,
    basePoints: 8,
    tF: 0.5,
    dF: 0.5,
    rF: 0.1,
    sF: 0.1,
    qF: 0,
    maxP: 500,
    canUse: function(staffMember, company) { return !0 },
    category: category,
    categoryDisplayName: categoryDisplayName,
    isSkillTraining: !0
  };
  training.researchTraining = { id: "researchTraining", name: "Make me think!".localize(), cost: 15E3, pointsCost: 5, duration: 2E4, basePoints: 8, tF: 0.1, dF: 0.1, rF: 1, sF: 0.1, qF: 0, maxP: 500, canUse: function(staffMember, company) { return !0 }, category: category, categoryDisplayName: categoryDisplayName, isSkillTraining: !0 };
  training.designTraining = {
    id: "designTraining",
    name: "Game design for pirates".localize(),
    cost: 15E3,
    pointsCost: 5,
    duration: 2E4,
    basePoints: 8,
    tF: 0.2,
    dF: 1,
    rF: 0.1,
    sF: 0,
    qF: 0,
    maxP: 500,
    canUse: function(staffMember, company) { return !0 },
    category: category,
    categoryDisplayName: categoryDisplayName,
    isSkillTraining: !0
  };
  training.speedTraining = { id: "speedTraining", name: "Don't repeat yourself".localize(), cost: 15E3, pointsCost: 5, duration: 2E4, basePoints: 8, tF: 0.1, dF: 0.1, rF: 0.2, sF: 1, qF: 0, maxP: 500, canUse: function(staffMember, company) { return !0 }, category: category, categoryDisplayName: categoryDisplayName, isSkillTraining: !0 };
  training.techTraining = { id: "techTraining", name: "Code incomplete".localize(), cost: 15E3, pointsCost: 5, duration: 2E4, basePoints: 8, tF: 1, dF: 0.2, rF: 0.1, sF: 0, qF: 0, maxP: 500, canUse: function(staffMember, company) { return !0 }, category: category, categoryDisplayName: categoryDisplayName, isSkillTraining: !0 }
})();
