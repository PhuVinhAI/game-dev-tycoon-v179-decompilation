/**
 * Character — model nhân vật (người chơi id 0 + nhân viên thuê).
 *
 * Global (1 câu `var` chung): SPAWN_POINTS_DURATION (ms bay của điểm spawn),
 * ON_FIRE_DURATION (ms mỗi nấc boost khi "bốc cháy"), BOOST_RECHARGE_DURATION
 * (ms hồi 1 nấc boost), EFFICIENCY_RECHARGE_DURATION (ms hồi/giảm hiệu suất),
 * CharacterState, CharacterOrientation, Character.
 *
 * CẢNH BÁO FORMAT SAVE: constructor nhận thẳng object save (Character.load chỉ
 * `new Character(data)`), các key viết tắt dF/tF/speedF/qualityF/researchF/
 * dLeft/tLeft/rLeft… — KHÔNG đổi tên property.
 *
 * Nhân vật là 1 máy trạng thái (CharacterState): Idle → Working/Researching/
 * CreateEngine/WorkOnContract/Training/Vacation; tick() chạy mỗi frame logic.
 * Phụ thuộc chính: GameManager, VisualsManager (overlay hình), LevelCalculator,
 * Missions, General, Training, Tutorial, SpawnedPointsSerializer.
 */
var SPAWN_POINTS_DURATION = 1200,
  ON_FIRE_DURATION = 5E3,
  BOOST_RECHARGE_DURATION = 45E3,
  EFFICIENCY_RECHARGE_DURATION = 9E4,
  CharacterState = { Idle: "Idle", Working: "Working", Researching: "Researching", CreateEngine: "CreateEngine", WorkOnContract: "WorkOnContract", Training: "Training", Vacation: "Vacation" },
  CharacterOrientation = { NW: "NW", NE: "NE", SW: "SW", SE: "SE" },
  Character = function(data) {
    this.state = data.state ? data.state : CharacterState.Idle;
    this.id = data.id; // id 0 = chính người chơi
    this.slot = data.slot; // vị trí bàn làm việc trong văn phòng
    this.slot || (this.slot = 0);
    this.name = data.name;
    this.designFactor =
      data.dF;
    this.technologyFactor = data.tF;
    this.workAnimations = ["typing", "thinking", "drawNotepad"];
    this.idleAnimations = ["sitBack"];
    this.working = data.working;
    void 0 === this.working && (this.working = !1);
    this.speedFactor = data.speedF;
    this.qualityFactor = data.qualityF;
    this.researchFactor = data.researchF;
    this.salary = data.salary;
    this.engineProgress = data.engineProgress;
    this.contractProgress = data.contractProgress;
    this.bugFixingDelta = data.bugFixingDelta;
    this.relaxDelta = 0;
    data.relaxDelta && (this.relaxDelta = data.relaxDelta);
    this.currentFeature = this.currentResearch =
      null;
    // Save cũ không có experience: suy từ qualityFactor (level = 5 * qualityF).
    this.experience = data.experience ? data.experience : LevelCalculator.getXpForLevel(5 * this.qualityFactor);
    this.onFire = !1; // đang kích hoạt boost ("bốc cháy")
    this.boostRechargeProgress = this.maxBoostLevel = 0;
    void 0 != data.onFire && (this.onFire = data.onFire);
    void 0 != data.maxBoostLevel && (this.maxBoostLevel = data.maxBoostLevel);
    data.boostRechargeProgress && (this.boostRechargeProgress = data.boostRechargeProgress);
    void 0 != data.boostLevel && (this.boostLevel = data.boostLevel);
    this.efficiency = 1; // hiệu suất 0.001..1, giảm khi cần nghỉ phép
    void 0 != data.efficiency && (this.efficiency = data.efficiency);
    this.flags = {};
    data.flags && (this.flags =
      data.flags);
    this.currentAnimation = data.currentAnimation ? data.currentAnimation : null;
    this.nextAnimation = data.nextAnimation ? data.nextAnimation : null;
    data.currentFeature && (this.currentFeature = data.currentFeature);
    this.spawnedPoints = []; // các điểm D/T/R/bug đang bay tới thanh điểm
    data.spawnedPoints && (this.spawnedPoints = data.spawnedPoints.map(function(item) { return SpawnedPointsSerializer.load(item) }));
    this.visualData = data.visual;
    this.sex = data.sex;
    // *Left: phần điểm lẻ còn "nợ" từ feature trước (chuyển sang feature sau).
    this.dLeft = data.dLeft ? data.dLeft : 0;
    this.tLeft = data.tLeft ? data.tLeft : 0;
    this.rLeft = data.rLeft ? data.rLeft : 0
  };
(function() {
  Character.BASE_SALARY_PER_LEVEL = 1E4;
  Character.load = function(data) { return new Character(data) };
  var proto = Character.prototype;
  proto.getLevelF = function() { return LevelCalculator.getLevelFractional(this.experience) };
  proto.getLevel = function() { return LevelCalculator.getLevel(this.experience) };
  // Các stat hiển thị dạng điểm: factor (0..1+) * 500.
  proto.getResearchSkillPoints = function() { return Math.floor(500 * this.researchFactor) };
  proto.getDesignSkillPoints = function() { return Math.floor(500 * this.designFactor) };
  proto.getTechnologySkillPoints = function() { return Math.floor(500 * this.technologyFactor) };
  proto.getSpeedSkillPoints = function() { return Math.floor(500 * this.speedFactor) };
  // Hướng ngồi theo level văn phòng + slot bàn (level 1: tất cả NW; level 2-4:
  // slot 0/1/3/5 quay NW, còn lại SE). QUIRK gốc: level ngoài 1..4 trả undefined.
  proto.getOrientation = function() { var level = GameManager.company.currentLevel; if (1 === level) return CharacterOrientation.NW; if (2 === level || 3 === level || 4 == level) return 0 === this.slot || 1 === this.slot || 3 === this.slot || 5 === this.slot ? CharacterOrientation.NW : CharacterOrientation.SE };
  // Dựng lại các điểm đang bay sau khi load save: spawn lại rồi setPosition theo
  // thời gian đã trôi để điểm tiếp tục bay đúng chỗ.
  proto.refreshPoints = function() {
    for (var overlay = VisualsManager.getCharacterOverlay(this), i = 0; i < this.spawnedPoints.length; i++) {
      var point = this.spawnedPoints[i],
        visuals = void 0;
      if (visuals = "br" === point.type ? overlay.spawnBugRemovePoint(point.id,
          point.type, point.duration) : overlay.spawnPoint(point.id, point.type, point.duration))
        for (var j = 0; j < visuals.length; j++) visuals[j].setPosition(GameManager.gameTime - point.gameTime)
    }
  };
  proto.isIdle = function() { return this.state === CharacterState.Idle };
  proto.canStartResearch = function() { return this.isIdle() };
  // Serialize thành object thuần (format save, key viết tắt — xem header).
  proto.save = function() {
    var data = {};
    data.id = this.id;
    data.state = this.state;
    data.name = this.name;
    data.dF = this.designFactor;
    data.tF = this.technologyFactor;
    data.speedF = this.speedFactor;
    data.qualityF = this.qualityFactor;
    data.experience = this.experience;
    data.researchF = this.researchFactor;
    data.salary = this.salary;
    data.engineProgress = this.engineProgress;
    data.contractProgress = this.contractProgress;
    data.bugFixingDelta = this.bugFixingDelta;
    data.relaxDelta = this.relaxDelta;
    data.slot = this.slot;
    data.working = this.working;
    data.currentAnimation = this.currentAnimation;
    data.nextAnimation = this.nextAnimation;
    data.onFire = this.onFire;
    data.maxBoostLevel = this.maxBoostLevel;
    data.boostRechargeProgress = this.boostRechargeProgress;
    data.boostLevel = this.boostLevel;
    data.efficiency = this.efficiency;
    data.flags = this.flags;
    this.currentFeature && (data.currentFeature = this.currentFeature);
    this.spawnedPoints && (data.spawnedPoints = this.spawnedPoints.map(function(item) { return SpawnedPointsSerializer.save(item) }));
    // Trạng thái hình ảnh đọc từ overlay của VisualsManager (không lưu trong model).
    data.visual = VisualsManager.getCharacterOverlay(this).saveState();
    data.sex = this.sex;
    data.dLeft = this.dLeft;
    data.tLeft = this.tLeft;
    data.rLeft = this.rLeft;
    return data
  };
  proto.adjustBoostRechargeProgress = function(delta) { this.boostRechargeProgress = (this.boostRechargeProgress + delta).clamp(0, 1) };
  proto.getMaxEfficiency = function() { return 1 };
  proto.adjustEfficiency = function(delta) { this.efficiency = (this.efficiency + delta).clamp(0.001, this.getMaxEfficiency()) };
  // Tick mỗi frame logic: hồi/giảm efficiency (cần nghỉ phép), tự nhận việc khi
  // Idle (feature đang dev > engine > contract), chạy state hiện tại, xử lý
  // boost (đốt dần khi onFire / sạc lại khi không), fade alpha lúc sitBack.
  // tmpC là biến "thanh ghi": cờ cho-phép-hồi-efficiency -> overlay (vacation)
  // -> tiến trình boost -> delta sạc boost -> overlay (hết vacation).
  proto.tick = function() {
    this.lastUpdate || (this.lastUpdate = GameManager.gameTime);
    var elapsed = GameManager.gameTime - this.lastUpdate,
      tmpC = !0;
    // Cần nghỉ phép (chỉ nhân viên thuê, id != 0; nextVacation gán lúc thuê):
    // efficiency tụt dần thay vì hồi. QUIRK: người chơi id 0 không bao giờ cần nghỉ.
    0 != this.id && !this.onFire && this.flags.nextVacation < GameManager.gameTime && (this.flags.needsVacation = !0, this.adjustEfficiency(-elapsed / EFFICIENCY_RECHARGE_DURATION), Tutorial.needsAHoliday(), tmpC = !1);
    1 != this.efficiency && tmpC && this.adjustEfficiency(elapsed / EFFICIENCY_RECHARGE_DURATION);
    // Idle thì tự nhận việc: feature chưa xong (lần đầu phải _calcFeature) > engine > contract generic.
    this.isIdle() && (GameManager.currentFeature && 1 > GameManager.currentFeature.progress && null === this.currentFeature ? (this._resetBugFixingWork(),
      this._calcFeature(), this.state = CharacterState.Working, this.working = !0) : GameManager.currentFeature && 1 > GameManager.currentFeature.progress ? (this.state = CharacterState.Working, this.working = !0) : GameManager.currentEngineDev ? (this._resetEngineWork(), this.state = CharacterState.CreateEngine, this.working = !0) : GameManager.currentContract && GameManager.currentContract.isGenericContract && (this._resetContractWork(), this.state = CharacterState.WorkOnContract, this.working = !0));
    this.state === CharacterState.Working ? this._doWork(elapsed) :
      this.state === CharacterState.Researching ? this._doResearch(elapsed) : this.state === CharacterState.CreateEngine ? this._doEngineWork(elapsed) : this.state === CharacterState.WorkOnContract ? this._doContractWork(elapsed) : this.state === CharacterState.Vacation && (this._doRelax(elapsed), "sitBack" === this.currentAnimation && (tmpC = VisualsManager.getCharacterOverlay(this), 0.5 < tmpC.sitBackAnimation.alpha && (tmpC.sitBackAnimation.alpha = Math.max(tmpC.sitBackAnimation.alpha - elapsed / 3E3, 0.5))));
    // onFire: đốt boostRechargeProgress; cạn thì xuống nấc boost, hết nấc thì tắt lửa.
    // Không onFire: sạc dần (Idle sạc chậm nửa tốc), đầy 1 thì +1 nấc boost rồi sạc tiếp.
    this.onFire && "thinking" != this.currentAnimation ? (tmpC = this.boostRechargeProgress -
      elapsed / ON_FIRE_DURATION, 0 >= tmpC ? void 0 != this.boostLevel && 0 < this.boostLevel ? (this.boostLevel--, this.boostRechargeProgress = 1 - tmpC) : (VisualsManager.getCharacterOverlay(this).setOnFire(!1), this.boostLevel = 0, this.onFire = !1) : this.boostRechargeProgress = tmpC) : this.maxBoostLevel > this.boostLevel && 1 > this.boostRechargeProgress && (tmpC = elapsed / BOOST_RECHARGE_DURATION, this.state === CharacterState.Idle && (tmpC *= 0.5), tmpC = this.boostRechargeProgress + tmpC, 1 != this.boostRechargeProgress && 1 <= tmpC && (this.boostLevel ? this.boostLevel++ : this.boostLevel = 1, tmpC = 0),
      this.boostRechargeProgress = tmpC.clamp(0, 1));
    // Hết vacation mà còn mờ thì phục hồi alpha về 1.
    this.state != CharacterState.Vacation && "sitBack" === this.currentAnimation && (tmpC = VisualsManager.getCharacterOverlay(this), 1 > tmpC.sitBackAnimation.alpha && (tmpC.sitBackAnimation.alpha = Math.min(tmpC.sitBackAnimation.alpha + elapsed / 3E3, 1)));
    this.lastUpdate = GameManager.gameTime
  };
  // Hệ số nhân điểm khi đang boost: 1 + 0.25 * (nấc boost + 1).
  proto.getBoostFactor = function() { if (!this.onFire) return 1; var level = this.boostLevel;
    level || (level = 1); return 1 + 0.25 * (level + 1) };
  proto.getWorkstationProjectStatus = function(workItem) {
    return WorkstationService.getStaffProjectHardwareStatus(GameManager.company, this, GameManager.company ? GameManager.company.currentGame : null, workItem)
  };
  proto.getWorkstationEngineStatus = function() {
    return WorkstationService.getStaffEngineHardwareStatus(GameManager.company, this, GameManager.currentEngineDev)
  };
  proto.getWorkstationResearchStatus = function() {
    return WorkstationService.getStaffResearchHardwareStatus(GameManager.company, this, this.currentResearch)
  };
  proto.getWorkstationContractStatus = function() {
    return WorkstationService.getStaffContractHardwareStatus(GameManager.company, this, GameManager.currentContract)
  };
  proto.startAnimations = function() {
    var overlay = VisualsManager.getCharacterOverlay(this, !0);
    overlay && (this.currentAnimation =
      "sitBack", this.loopCount = 1, overlay.startSitBackLoop())
  };
  proto.startWorking = function() { this.working = !0 };
  proto.endWorking = function() { this.working = !1 };
  proto.playNextAnimation = function() { this.currentAnimation = this.nextAnimation;
    this.nextAnimation = void 0; var overlay = VisualsManager.getCharacterOverlay(this, !0);
    overlay && ("typing" === this.currentAnimation ? overlay.startTyping() : "thinking" === this.currentAnimation ? overlay.startThinking() : "drawNotepad" === this.currentAnimation && overlay.startDrawNotepad()) };
  proto.playRandomIdleAnimation = function() {
    var overlay = VisualsManager.getCharacterOverlay(this,
      !0);
    overlay && (this.currentAnimation = "sitBack", overlay.startSitBack())
  };
  proto.activateBoost = function() { this.onFire = !0;
    VisualsManager.getCharacterOverlay(this).setOnFire(!0) };
  // Hết 1 vòng animation: chọn animation kế tiếp. Đang typing mà còn làm việc thì
  // random giữa thinking (xác suất thấp khi speed cao, bỏ qua khi onFire) /
  // drawNotepad (50%) / typing tiếp; sitBack khi working chuyển về typing.
  proto.loopEnded = function() {
    if (0 < VisualsManager.characterOverlays.length) {
      var overlay = VisualsManager.getCharacterOverlay(this, !0);
      if (overlay)
        if ("typing" === this.currentAnimation)
          if (!1 === this.working) GameManager.workEnded(this), overlay.endTyping();
          else if (GameManager.IsAnimationSwitchAllowed(this)) {
        for (;;)
          if (this.nextAnimation = this.workAnimations.pickRandom(), "thinking" ===
            this.nextAnimation && !this.onFire) { var thinkChance = 0.3 - (0.25 * this.speedFactor).clamp(0, 0.25); if (GameManager.company.getRandom() < thinkChance) break } else if ("drawNotepad" === this.nextAnimation && 0.5 < GameManager.company.getRandom()) break;
        else if ("typing" === this.nextAnimation) { this.nextAnimation = void 0;
          overlay.continueTyping(); return } overlay.endTyping()
      } else overlay.continueTyping();
      else "thinking" === this.currentAnimation ? (this.nextAnimation = "typing", overlay.endThinking()) : "sitBack" === this.currentAnimation ? !0 === this.working ? (this.nextAnimation = "typing",
        overlay.endSitBack()) : (GameManager.workEnded(this), overlay.continueSitBack()) : "drawNotepad" === this.currentAnimation && (this.nextAnimation = "typing", overlay.endDrawNotepad())
    }
  };
  proto.animationEnded = function(animationName) { this.currentAnimation === animationName && (this.working ? (this.nextAnimation || (this.nextAnimation = "typing"), this.playNextAnimation()) : (this.playRandomIdleAnimation(), GameManager.workEnded(this))) };
  // Tick nghiên cứu: thời gian hiệu dụng giảm theo efficiency, tiến độ = thời
  // gian/duration * boost; nếu là training thì kèm _doTraining (sinh điểm stat).
  proto._doResearch = function(elapsed) {
    if ("thinking" != this.currentAnimation && !(0 >= elapsed || !1 === this.isWorking())) {
      elapsed -= elapsed / 2 * (1 - this.efficiency);
      var research = this.currentResearch,
        progressDelta = elapsed / research.duration,
        progressDelta = progressDelta * this.getBoostFactor();
      if (!research.isTraining) {
        var researchWorkstationStatus = this.getWorkstationResearchStatus();
        progressDelta *= researchWorkstationStatus.modifiers.speedFactor;
        research.workstationOutputFactor = researchWorkstationStatus.modifiers.outputFactor
      }
      research.isTraining && this._doTraining(research, elapsed);
      GameManager.increaseResearchProgress(this, progressDelta)
    }
  };
  proto.finishTraining = function(training) { this.flags.lastTrainingTimestamp = GameManager.gameTime;
    this.flags.secondLastTrainingId = this.flags.lastTrainingId;
    this.flags.lastTrainingId = training.id };
  // Sinh điểm stat trong lúc training, mỗi 2000ms tiến độ một đợt.
  // Hệ số gain bị phạt khi: vừa training gần đây (-0.2), lặp lại bài cũ (-0.3
  // bài ngay trước, -0.1 bài trước nữa), lâu rồi không ra game (-0.2); sàn 0.3.
  // Điểm mỗi stat chỉ nhận khi chưa chạm trần maxP của bài, hoặc trúng 10% may mắn.
  // Thanh ghi: tmpM = mốc ms tiến độ -> hệ số gain -> điểm T;
  //            tmpG = tổng điểm gốc -> điểm Speed; tmpL = game mới nhất -> điểm D.
  proto._doTraining = function(research, elapsed) {
    var company = GameManager.company,
      training = Training.getAllTrainings().first(function(item) { return item.id === research.id });
    if (training)
      if (training.tick) training.tick(this, elapsed); // bài đặc biệt (vd postMortem) tự xử lý tick
      else {
        var updates = [];
        if (void 0 === this.currentResearch.lastSpawnTick) this.currentResearch.lastSpawnTick =
          0;
        else {
          var tmpM = research.duration * research.progress;
          if (2E3 <= tmpM - research.lastSpawnTick) {
            research.lastSpawnTick = tmpM;
            tmpM = this.efficiency * this.getBoostFactor();
            if (!this.onFire) { this.flags.lastTrainingTimestamp && this.flags.lastTrainingTimestamp > GameManager.gameTime - 1E4 * GameManager.SECONDS_PER_WEEK ? tmpM -= 0.2 : (this.flags.lastTrainingId = null, this.flags.secondLastTrainingId = null);
              this.flags.secondLastTrainingId === training.id && (tmpM -= 0.1);
              this.flags.lastTrainingId === training.id && (tmpM -= 0.3); var tmpL = company.gameLog.last();
              company.currentWeek > tmpL.releaseWeek + 22 && (tmpM -= 0.2) }
            var tmpM = Math.max(0.3,
                tmpM),
              tmpG = training.basePoints * tmpM,
              tmpM = Math.floor(training.tF * tmpG * company.getRandom()),
              tmpL = Math.floor(training.dF * tmpG * company.getRandom()),
              researchPoints = Math.floor(training.rF * tmpG * company.getRandom()),
              tmpG = Math.floor(training.sF * tmpG * company.getRandom());
            company.getRandom(); // QUIRK gốc: 1 lần random bị vứt kết quả (đốt RNG)
            // QUIRK gốc: training bị tái sử dụng làm trần stat (maxP/500),
            // company bị tái sử dụng làm kết quả roll may mắn (ngưỡng 10%).
            training = training.maxP / 500;
            company = company.getRandom();
            // LƯU Ý quirk: trần T/D so bằng <=, trần R/S so bằng < (lệch 1 nấc).
            tmpM && (this.technologyFactor + tmpM / 500 <= training || 0.1 > company) && updates.push({ p: tmpM, t: "t" });
            tmpL && (this.designFactor + tmpL / 500 <= training || 0.1 > company) && updates.push({ p: tmpL, t: "d" });
            researchPoints && (this.researchFactor + researchPoints / 500 < training || 0.1 > company) && (updates.push({ p: researchPoints, t: "r" }), "specialTraining" === research.type && this.spawnPoints(researchPoints, "r"));
            tmpG && (this.speedFactor + tmpG / 500 < training || 0.1 > company) && updates.push({ p: tmpG, t: "s" });
            VisualsManager.getCharacterOverlay(this,
              !0).animateTrainingProgress(updates)
          }
        }
      }
  };
  // Áp 1 update từ animateTrainingProgress vào stat thật (điểm/500 = delta factor).
  proto.applyTrainingUpdate = function(update) { var delta = update.p / 500; switch (update.t) {
      case "t":
        this.technologyFactor += delta; break;
      case "d":
        this.designFactor += delta; break;
      case "s":
        this.speedFactor += delta; break;
      case "r":
        this.researchFactor += delta } };
  proto._resetEngineWork = function() { this.engineProgress = { points: 0, research: 0 } };
  proto._resetContractWork = function() { this.contractProgress = { d: 0, t: 0, r: 0 } };
  proto._resetBugFixingWork = function() { this.bugFixingDelta = 0 };
  // Hệ số chất lượng hiện tại: nền 0.3 + qualityFactor; người chơi (id 0) được
  // bù khi level thấp (lv1 +0.3, lv2 +0.2, lv3 +0.1); phần vượt 1 chỉ tính nửa.
  proto.getCurrentQualityFactor = function() {
    var quality = 0.3;
    if (0 === this.id) {
      var level =
        LevelCalculator.getLevel(this.experience);
      1 == level ? quality += 0.3 : 2 == level ? quality += 0.2 : 3 == level && (quality += 0.1)
    }
    quality += this.qualityFactor;
    return 1 < quality ? 1 + 0.5 * (quality - 1) : quality
  };
  // Tick làm engine: cộng dồn điểm engine + research, mỗi khi vượt mốc nguyên thì
  // spawn điểm "e"/"r" (giới hạn theo remainingPoints của dự án engine).
  // QUIRK: tham số elapsed bị tái sử dụng làm "đơn vị công" sau khi chia
  // BASE_ENGINE_DURATION; tmpC = điểm cộng dồn -> số điểm nguyên -> mốc research cũ -> diff research.
  proto._doEngineWork = function(elapsed) {
    if ("thinking" != this.currentAnimation && !(0 >= elapsed || !1 === this.isWorking())) {
      elapsed /= Missions.BASE_ENGINE_DURATION;
      var engineWorkstationStatus = this.getWorkstationEngineStatus(),
        engineModifiers = engineWorkstationStatus.modifiers;
      var tmpC = Missions.BASE_POINTS * this.getCurrentQualityFactor() * elapsed * this.efficiency,
        tmpC = tmpC * this.getBoostFactor() * engineModifiers.speedFactor,
        prevPoints = this.engineProgress.points;
      this.engineProgress.points += tmpC;
      Math.floor(this.engineProgress.points) > Math.floor(prevPoints) && (tmpC = Math.floor(this.engineProgress.points) -
        Math.floor(prevPoints), GameManager.currentEngineDev.remainingPoints < tmpC && (tmpC = GameManager.currentEngineDev.remainingPoints), 0 != tmpC ? this.spawnPoints(tmpC, "e") : 0 === GameManager.currentEngineDev.remainingPoints && 0 >= GameManager.currentEngineDev.remainingPointsDisplay && this.endWorking());
      tmpC = this.engineProgress.research;
      this.engineProgress.research += Missions.BASE_RESEARCH_POINTS / 2 * this.researchFactor * elapsed * this.efficiency * engineModifiers.researchFactor;
      Math.floor(this.engineProgress.research) > Math.floor(tmpC) && (tmpC = Math.floor(this.engineProgress.research) - Math.floor(tmpC),
        0 != tmpC && this.spawnPoints(tmpC, "r"))
    }
  };
  // Tick làm contract generic: sinh điểm D/T theo yêu cầu còn thiếu (+40% nếu chỉ
  // còn 1 loại), kèm điểm R phụ. Áp dụng workstation buffs (speedFactor, outputFactor,
  // researchFactor) giống các hoạt động khác. BUG GỐC GIỮ NGUYÊN: điều kiện
  // `this.isWorking` KHÔNG có () — tham chiếu hàm luôn truthy.
  // QUIRK: elapsed tái sử dụng làm điểm cơ sở; company tái sử dụng làm lượng R;
  // tmpD = cờ cần-D -> mốc tiến độ cũ/diff của D, T rồi R; tmpK = cờ cần-T -> lượng điểm T.
  proto._doContractWork = function(elapsed) {
    if ("thinking" != this.currentAnimation && this.isWorking) {
      var contract = GameManager.currentContract,
        company = GameManager.company;
      if (contract && company) {
        var contractWorkstation = this.getWorkstationContractStatus(),
          contractModifiers = contractWorkstation.modifiers;
        elapsed /= Missions.BASE_ENGINE_DURATION;
        elapsed = Missions.BASE_POINTS * this.getCurrentQualityFactor() * elapsed * this.efficiency * contractModifiers.speedFactor;
        elapsed /= 2;
        var tmpD = 0 < contract.requiredD - contract.spawnedD,
          tmpK = 0 < contract.requiredT - contract.spawnedT;
        if (tmpD || tmpK) {
          tmpD && tmpK || (elapsed += 0.4 * elapsed);
          if (tmpD) {
            var designGain = elapsed * this.designFactor * contractModifiers.outputFactor,
              designGain = designGain + 0.2 * designGain * company.getRandom(),
              tmpD = this.contractProgress.d;
            this.contractProgress.d += designGain;
            Math.floor(this.contractProgress.d) >
              Math.floor(tmpD) && (tmpD = Math.floor(this.contractProgress.d) - Math.floor(tmpD), contract.remainingD < tmpD && (tmpD = contract.remainingD), 0 != tmpD && (this.spawnPoints(tmpD, "d"), contract.remainingD -= tmpD, contract.spawnedD += tmpD))
          }
          tmpK && (tmpK = elapsed * this.technologyFactor * contractModifiers.outputFactor, tmpK += 0.2 * tmpK * company.getRandom(), tmpD = this.contractProgress.t, this.contractProgress.t += tmpK, Math.floor(this.contractProgress.t) > Math.floor(tmpD) && (tmpD = Math.floor(this.contractProgress.t) - Math.floor(tmpD), contract.remainingT < tmpD && (tmpD = contract.remainingT), 0 != tmpD && (this.spawnPoints(tmpD, "t"), contract.remainingT -= tmpD, contract.spawnedT += tmpD)));
          company = elapsed * this.researchFactor / 6 * contractModifiers.researchFactor;
          contract.rF &&
            (company *= contract.rF);
          tmpD = this.contractProgress.r;
          this.contractProgress.r += company;
          Math.floor(this.contractProgress.r) > Math.floor(tmpD) && (tmpD = Math.floor(this.contractProgress.r) - Math.floor(tmpD), 0 != tmpD && this.spawnPoints(tmpD, "r"))
        } else this.endWorking()
      } else this.endWorking()
    }
  };
  // Có đang thực sự làm việc không (theo animation). Side-effect: nếu working mà
  // đang sitBack thì đánh thức (continueSitBack) nhưng vẫn trả false ngay lần này.
  proto.isWorking = function() { if ("typing" === this.currentAnimation || "drawNotepad" === this.currentAnimation) return !0; if (this.working && "sitBack" === this.currentAnimation) { var overlay = VisualsManager.getCharacterOverlay(this, !0);
      overlay && overlay.continueSitBack() } return !1 };
  // Tick nghỉ phép: mỗi khi relaxDelta*speed vượt 10 thì +0.001 efficiency;
  // đầy efficiency và đã hồi >= 0.3 thì tự quay lại Idle.
  proto._doRelax = function(elapsed) {
    "sitBack" ===
    this.currentAnimation && (this.relaxDelta += elapsed, 10 < this.relaxDelta * this.speedFactor && (this.relaxDelta = 0, this.flags.relaxGained += 0.001, this.adjustEfficiency(0.001), this.efficiency === this.getMaxEfficiency() && 0.3 <= this.flags.relaxGained && (this.state = CharacterState.Idle)))
  };
  // Tick làm feature của game: tiến độ chạy theo THỜI GIAN THỰC (startTime +
  // duration); khi đang thinking một mình hoặc sitBack thì đẩy lùi startTime.
  // Vượt mốc điểm nguyên (Df/Tf/Rf) thì spawn điểm; roll > qualityThreshold ra
  // bug thay vì điểm; onFire có thêm xác suất điểm thưởng (bonusChance).
  // QUIRK: elapsed tái sử dụng làm "ms công hiệu dụng" rồi làm SỐ ĐIỂM D nguyên;
  // tmpL = efficiency -> số điểm T nguyên; tmpG = số người cùng làm -> tỉ lệ team
  // -> chỉ số vòng lặp; tmpN = cỡ team tối ưu -> số điểm R nguyên.
  proto._doWork = function(elapsed) {
    if (GameManager.currentFeature) {
      var feature = this.currentFeature;
      void 0 === feature.startTime && (feature.startTime = GameManager.gameTime, feature.progress = 0);
      var company = GameManager.company;
      if ("thinking" === this.currentAnimation && 1 === GameManager.staffCountWorkingOnFeature(this.currentFeature) ||
        "sitBack" === this.currentAnimation) feature.startTime += elapsed;
      else if ("BugFixing" === feature.id) { var bugFixingHardware = this.getWorkstationProjectStatus(feature);
        this._doFinishingWork(company, elapsed * bugFixingHardware.modifiers.speedFactor, bugFixingHardware) }
      else {
        var workstationStatus = this.getWorkstationProjectStatus(feature),
          workstationModifiers = workstationStatus.modifiers,
          bonusChance = this.getBoostFactor(),
          bonusChance = this.onFire ? (bonusChance - 1) / 2 : 0,
          qualityThreshold = (0.44 + 0.5 * this.getCurrentQualityFactor().clamp(0, 1) - workstationModifiers.bugQualityPenalty).clamp(WorkstationService.PROJECT_BUG_QUALITY_MIN, WorkstationService.PROJECT_FACTOR_MAX);
        feature.startTime += elapsed * (WorkstationService.PROJECT_FACTOR_MAX - workstationModifiers.speedFactor);
        var progress = GameManager.gameTime - feature.startTime;
        if (!(0 >= progress) && (progress /= feature.duration, 0 != progress && 1 != this.currentFeature.progress && (1 < progress && (elapsed -= feature.duration * (progress - 1)), progress = Math.min(progress, 1), feature.progress = progress, 1 >= progress))) {
          var tmpL = this.efficiency;
          var tmpG = GameManager.staffCountWorkingOnFeature(feature),
            tmpN = General.getOptimalTeamSize(GameManager.company.currentGame),
            tmpG = (tmpN / tmpG).clamp(0, 1);
          // Quá đông người trên 1 feature thì giảm hiệu quả (team 1 người phạt thẳng).
          elapsed = elapsed * tmpL * (1 === tmpN ? tmpG : 0.5 + 0.5 * tmpG) * workstationModifiers.speedFactor;
          feature.currentDf += feature.d / feature.duration * elapsed;
          feature.currentTf += feature.t / feature.duration * elapsed;
          feature.currentRf += feature.r / feature.duration * elapsed;
          elapsed = Math.floor(feature.currentDf);
          tmpL = Math.floor(feature.currentTf);
          tmpN = Math.floor(feature.currentRf);
          if (elapsed > feature.currentD && ("thinking" != this.currentAnimation && 1 > progress || 1 === progress)) {
            for (tmpG = 0; tmpG < elapsed - feature.currentD; tmpG++) company.getRandom() > qualityThreshold ? this.spawnPoints(1, "b", 200 * tmpG) : (this.spawnPoints(1, "d", 200 * tmpG), this._chanceToSpawnRandombug(company, 200 * (tmpG + 1))), company.getRandom() < bonusChance && this.spawnPoints(1, "d", 250 * tmpG);
            this.dLeft -= elapsed - feature.currentD;
            feature.currentD =
              elapsed
          }
          if (tmpL > feature.currentT && ("thinking" != this.currentAnimation && 1 > progress || 1 === progress)) { for (tmpG = 0; tmpG < tmpL - feature.currentT; tmpG++) company.getRandom() > qualityThreshold ? this.spawnPoints(1, "b", 180 * (tmpG + 1)) : (this.spawnPoints(1, "t", 180 * (tmpG + 1)), this._chanceToSpawnRandombug(company, 180 * (tmpG + 1))), company.getRandom() < bonusChance && this.spawnPoints(1, "t", 220 * (tmpG + 1));
            this.tLeft -= tmpL - feature.currentT;
            feature.currentT = tmpL }
          if (tmpN > feature.currentR && ("thinking" != this.currentAnimation && 1 > progress || 1 === progress)) {
            for (tmpG = 0; tmpG < tmpN - feature.currentR; tmpG++) this.spawnPoints(1, "r", 160 * tmpG), company.getRandom() < bonusChance && this.spawnPoints(1, "r", 190 * tmpG);
            this.rLeft -= tmpN - feature.currentR;
            feature.currentR = tmpN
          }
        }
      }
    }
  };
  // Pha "hoàn thiện" (BugFixing) cuối kỳ dev: mỗi nhịp 500/speed ms xử lý 1 đợt.
  // Còn bug: spawn điểm gỡ bug ("br"), có cơ hội kèm điểm D/T (chia theo
  // designRatio). Hết bug: thi thoảng sinh bug mới (freeBugCount) hoặc điểm
  // D/T với xác suất giảm dần theo thời gian từ lúc sạch bug; cạn hẳn thì rút hype.
  // Thanh ghi: tmpK = số bug xử lý/nhịp -> ngưỡng chất lượng -> ms từ lúc sạch bug;
  //            tmpM = chỉ số vòng lặp -> xác suất sinh điểm -> cửa sổ suy giảm -> tỉ lệ còn lại.
  proto._doFinishingWork = function(company, elapsed, workstationStatus) {
    var game = company.currentGame,
      workstationModifiers = workstationStatus && workstationStatus.modifiers ? workstationStatus.modifiers : WorkstationService.DEFAULT_PROJECT_MODIFIERS,
      designRatio = 1 / (this.technologyFactor + this.designFactor) * this.designFactor;
    if (!(0 >= elapsed || !1 === this.isWorking()))
      if (company.currentGame.flags.finished) 0 >= GameManager.spawnedPoints && GameManager.finishCurrentMission();
      else if (this.bugFixingDelta += elapsed, !(500 > this.bugFixingDelta * this.speedFactor)) {
      this.bugFixingDelta = 0;
      var tmpK = 1 * this.efficiency;
      0 !== game.bugs || game.flags.bugsFixedTimestamp || (game.flags.bugsFixedTimestamp = GameManager.gameTime);
      if (0 < game.bugs && 0.9 > company.getRandom()) {
        if (company.currentGame.bugs -
          GameManager.spawnedPoints <= tmpK && (tmpK = company.currentGame.bugs - GameManager.spawnedPoints), 0 < tmpK)
          for (var tmpM = 0; tmpM < tmpK; tmpM++) { this.spawnPoints(1, "br"); var realBugs = game.bugs - game.freeBugCount;
            0 < game.freeBugCount && (0 >= realBugs || 0.5 < company.getRandom()) ? game.freeBugCount-- : (0.3 > company.getRandom() || this.onFire) && company.getRandom() < this.getCurrentQualityFactor().clamp(0, 1) && (company.getRandom() < designRatio ? this.spawnPoints(1, "d") : this.spawnPoints(1, "t")) }
      } else if (tmpK = (0.44 + 0.5 * this.getCurrentQualityFactor().clamp(0, 1) - workstationModifiers.bugQualityPenalty).clamp(WorkstationService.PROJECT_BUG_QUALITY_MIN, WorkstationService.PROJECT_FACTOR_MAX), tmpM = (0.5 * this.getCurrentQualityFactor() * this.getBoostFactor()).clamp(0,
          1) / 2, company.getRandom() < (tmpM * workstationModifiers.bugChanceMultiplier * General.getQABugReductionFactor(game)).clamp(WorkstationService.PROJECT_FACTOR_MIN, WorkstationService.PROJECT_FACTOR_MAX))
        if (company.getRandom() > tmpK) this.spawnPoints(1, "b"), game.freeBugCount++;
        else if (game.flags.bugsFixedTimestamp ? (tmpK = GameManager.gameTime - game.flags.bugsFixedTimestamp, tmpM = 1E4 * General.getGameSizePointsFactor(game), tmpM = tmpK < tmpM / 2 ? 1 : Math.max(0, tmpM - tmpK) / (tmpM / 2)) : tmpM /= 8, 0 === tmpM) 0 < game.hypePoints && game.hypePoints--;
      else if (1 === tmpM || company.getRandom() < tmpM) company.getRandom() < designRatio ? this.spawnPoints(1, "d") : this.spawnPoints(1, "t")
    }
  };
  // Workload quá 100% thì tăng xác suất tự sinh bug (bug "free" không trừ điểm).
  proto._chanceToSpawnRandombug = function(company, delay) {
    var workstationStatus = this.currentFeature ? this.getWorkstationProjectStatus(this.currentFeature) : null,
      chance = 0.05 + 0.6 * Math.max(0, (General.getEffectiveWorkload(this, company.currentGame) - 100) /
        100);
    workstationStatus && workstationStatus.modifiers && (chance *= workstationStatus.modifiers.bugChanceMultiplier);
    company.getRandom() < chance && (this.spawnPoints(1, "b", delay), company.currentGame.freeBugCount++)
  };
  // Spawn `count` điểm loại `type` ("d"/"t"/"r"/"b"/"e"/"br") bay lên thanh điểm;
  // dọn các điểm đã hết hạn khỏi spawnedPoints; điểm "e" cộng thẳng engine points.
  proto.spawnPoints = function(count, type, delay) {
    for (var overlay = VisualsManager.getCharacterOverlay(this), i = 0; i < count; i++) {
      "e" === type && GameManager.increaseEnginePoints();
      var point = { gameTime: GameManager.gameTime, type: type, duration: SPAWN_POINTS_DURATION, delay: delay };
      point.id = Math.floor(65535 * Math.random());
      for (var expired = [], j = 0; j < this.spawnedPoints.length; j++) this.spawnedPoints[j].gameTime + this.spawnedPoints[j].duration <= GameManager.gameTime && expired.push(this.spawnedPoints[j]);
      for (j = 0; j < expired.length; j++) this.spawnedPoints.remove(expired[j]);
      this.spawnedPoints.push(point);
      "br" === point.type ? overlay.spawnBugRemovePoint(point.id, point.type, point.duration, delay) : overlay.spawnPoint(point.id, point.type, point.duration, delay)
    }
  };
  proto.removeSpawnedPoint = function(pointId) { var point = this.spawnedPoints.first(function(item) { return item.id === pointId });
    point && this.spawnedPoints.remove(point) };
  proto.resetLeftOverPoints = function() { this.rLeft = this.tLeft = this.dLeft = 0 };
  // Chốt "hợp đồng feature" cá nhân khi bắt đầu làm: tổng điểm D/T/R nhân vật này
  // sẽ sinh cho feature (theo công thức General.getD/T/R * stat * chất lượng,
  // cộng phần lẻ *Left nợ từ trước); nhân viên thuê được làm tròn 0.6..1 -> 1.
  // QUIRK: tmpA ban đầu là alias GameManager, sau bị tái sử dụng làm tổng điểm R.
  proto._calcFeature = function() {
    var tmpA = GameManager,
      feature = tmpA.currentFeature,
      designTotal = General.getD(tmpA.company.currentGame, feature) * this.designFactor *
      this.getCurrentQualityFactor(),
      workstationStatus = this.getWorkstationProjectStatus(feature),
      designTotal = designTotal * workstationStatus.modifiers.outputFactor + this.dLeft;
    0 !== this.id && 1 > designTotal && 0.6 < designTotal && (designTotal = 1);
    var techTotal = General.getT(tmpA.company.currentGame, feature) * this.technologyFactor * this.getCurrentQualityFactor(),
      techTotal = techTotal * workstationStatus.modifiers.outputFactor + this.tLeft;
    0 !== this.id && 1 > techTotal && 0.6 < techTotal && (techTotal = 1);
    tmpA = General.getR(tmpA.company.currentGame, feature) * this.researchFactor * workstationStatus.modifiers.researchFactor;
    tmpA += this.rLeft;
    // Log debug gốc còn sót — giữ nguyên (format chỉ in d/t).
    console.log("feature:{0}, d:{1} t:{2}".format(feature.id, designTotal, techTotal));
    this.dLeft = designTotal - Math.floor(designTotal * feature.progress);
    this.tLeft = techTotal - Math.floor(techTotal * feature.progress);
    this.rLeft = tmpA - Math.floor(tmpA * feature.progress);
    this.currentFeature = {
      id: feature.id,
      type: feature.type,
      d: designTotal,
      t: techTotal,
      r: tmpA,
      currentD: Math.floor(designTotal * feature.progress),
      currentT: Math.floor(techTotal * feature.progress),
      currentR: Math.floor(tmpA * feature.progress),
      currentDf: 0,
      currentTf: 0,
      currentRf: 0,
      duration: feature.duration,
      progress: feature.progress
    }
  };
  // Cho nhân viên đi nghỉ phép: 54 tuần sau mới cần nghỉ tiếp (20 tuần nếu bật
  // cờ G782 và đã qua năm 15).
  proto.goOnVacation = function() {
    this.relaxDelta = 0;
    this.state = CharacterState.Vacation;
    this.working = !1;
    this.currentFeature = this.currentResearch = null;
    this.resetLeftOverPoints();
    var weeks = 54;
    GameFlags.G782 && 15 <= GameManager.company.getCurrentDate().year && (weeks = 20);
    this.flags.nextVacation = GameManager.gameTime + weeks * GameManager.SECONDS_PER_WEEK *
      1E3;
    this.flags.relaxGained = 0;
    this.flags.needsVacation = !1
  };
  // Sa thải: gỡ khỏi staff + lưu tên vào usedNames để không random trùng tên lại.
  proto.fire = function() { var company = GameManager.company;
    company.staff.remove(this);
    company.flags.usedNames || (company.flags.usedNames = []);
    company.flags.usedNames.push(this.name);
    WorkstationService.markSlotVacant(company, this.slot);
    VisualsManager.removeStaff(this) }
})();
