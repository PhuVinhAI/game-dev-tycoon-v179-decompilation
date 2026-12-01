/**
 * Sound — âm thanh qua createjs.Sound (HTMLAudioPlugin):
 * - init(): đăng ký manifest cứng (nhạc nền + SFX, .ogg cho NW.js / .mp3 Win8),
 *   xong preload thì tự chơi jingle (playJingle).
 * - Nhạc nền mở khóa dần theo level công ty (4 pool _backgroundMusic1-4),
 *   tự đổi bài khi hết (changeBackgroundMusic).
 * - Cài đặt volume/mute lưu trong DataStore (masterVolume, fxAllowed,
 *   allowBackgroundMusic).
 */

import { DataStore } from "../persistence/data-store.js";
import { PlatformShim } from "./platform-shim.js";
import { GameFlags } from "../boot/game-flags.js";
import { GameManager } from "./game-manager.js";
import { publishRuntime } from "../runtime/compatibility.js";

let Sound = {},
  SOUND_DISABLED = false;
(function () {
  Sound.init = function () {
    if (!SOUND_DISABLED) {
      undefined == DataStore.getValue("masterVolume") && DataStore.setValue("masterVolume", 50);
      undefined == DataStore.getValue("muted") && DataStore.setValue("muted", false);
      undefined == DataStore.getValue("allowBackgroundMusic") &&
        DataStore.setValue("allowBackgroundMusic", true);
      undefined == DataStore.getValue("fxAllowed") && DataStore.setValue("fxAllowed", true);
      createjs.Sound.registerPlugins([createjs.HTMLAudioPlugin]);
      const preload = new createjs.LoadQueue();
      preload.installPlugin(createjs.Sound);
      // Bản web đợi thao tác của người chơi trước khi dùng âm thanh.
      preload.onComplete =
        document.documentElement.getAttribute("data-game-target") === "web"
          ? function () {
              if (PlatformShim.hasNode && PlatformShim.hasNode()) Sound.playJingle();
            }
          : this.playJingle;
      let fileExtension = ".mp3",
        audioPath = "./audio";
      GameFlags.ARM_VERSION && (audioPath = "./audio/arm");
      PlatformShim.ISWIN8 || ((audioPath = "./audio/ogg"), (fileExtension = ".ogg"));
      // data: số instance được phát đồng thời (giảm khi LIMIT_SOUND_INSTANCE)
      preload.loadManifest([
        { id: "doing-my-best", src: audioPath + "/doing-my-best" + fileExtension, type: "sound" },
        { id: "miss-management", src: audioPath + "/miss-management" + fileExtension, type: "sound" },
        { id: "new-adventure", src: audioPath + "/new-adventure" + fileExtension, type: "sound" },
        {
          id: "the-winning-strategy",
          src: audioPath + "/the-winning-strategy" + fileExtension,
          type: "sound",
        },
        {
          id: "getting-to-success",
          src: audioPath + "/getting-to-success" + fileExtension,
          type: "sound",
        },
        {
          id: "fly-like-a-butterfly",
          src: audioPath + "/fly-like-a-butterfly" + fileExtension,
          type: "sound",
        },
        {
          id: "titleTheme",
          src: audioPath + "/TechIndustryTycoonTitle" + fileExtension,
          type: "sound",
        },
        { id: "startup", src: audioPath + "/startup" + fileExtension, type: "sound" },
        { id: "clickSound", src: audioPath + "/button-50" + fileExtension, type: "sound" },
        {
          id: "designSpawn",
          src: audioPath + "/designSpawn" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 4,
        },
        {
          id: "researchSpawn",
          src: audioPath + "/researchSpawn" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 4,
        },
        {
          id: "techSpawn",
          src: audioPath + "/techSpawn" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 4,
        },
        {
          id: "bugSpawn",
          src: audioPath + "/bugSpawn" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 4,
        },
        {
          id: "designSpawnEnd",
          src: audioPath + "/designSpawnEnd" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 4,
        },
        {
          id: "researchSpawnEnd",
          src: audioPath + "/researchSpawnEnd" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 4,
        },
        {
          id: "techSpawnEnd",
          src: audioPath + "/techSpawnEnd" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 4,
        },
        {
          id: "bugSpawnEnd",
          src: audioPath + "/bugSpawnEnd" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 4,
        },
        {
          id: "popupOpen",
          src: audioPath + "/popupOpen" + fileExtension,
          type: "sound",
        },
        {
          id: "levelUp",
          src: audioPath + "/levelUp" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 1 : 3,
        },
        { id: "newRecord", src: audioPath + "/newRecord" + fileExtension, type: "sound" },
        { id: "research", src: audioPath + "/research" + fileExtension, type: "sound" },
        {
          id: "notificationTyping",
          src: audioPath + "/notificationTyping" + fileExtension,
          type: "sound",
        },
        { id: "pointCount", src: audioPath + "/pointCount" + fileExtension, type: "sound" },
        {
          id: "tack",
          src: audioPath + "/tack" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 3,
        },
        { id: "cash", src: audioPath + "/cash" + fileExtension, type: "sound", data: 1 },
        { id: "ping", src: audioPath + "/ping" + fileExtension, type: "sound", data: 1 },
        { id: "pong", src: audioPath + "/pong" + fileExtension, type: "sound", data: 1 },
        {
          id: "bugDecrease",
          src: audioPath + "/bugDecrease" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 1 : 8,
        },
        {
          id: "trainingProgress",
          src: audioPath + "/trainingProgress" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 1 : 6,
        },
        {
          id: "flipflap",
          src: audioPath + "/flipflap" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 4 : 20,
        },
        { id: "gameReady", src: audioPath + "/game-ready" + fileExtension, type: "sound" },
        { id: "achievement1", src: audioPath + "/achievement-1" + fileExtension, type: "sound" },
        {
          id: "reviewTack",
          src: audioPath + "/reviewTack" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 3 : 15,
        },
        {
          id: "boost",
          src: audioPath + "/boost" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 1 : 7,
        },
        {
          id: "newNotification",
          src: audioPath + "/newNotification" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 1 : 6,
        },
        {
          id: "star",
          src: audioPath + "/star" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 5,
        },
        {
          id: "star-m2",
          src: audioPath + "/star-m2" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 5,
        },
        {
          id: "star-m3",
          src: audioPath + "/star-m3" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 5,
        },
        {
          id: "star-p2",
          src: audioPath + "/star-p2" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 5,
        },
        {
          id: "star-p3",
          src: audioPath + "/star-p3" + fileExtension,
          type: "sound",
          data: GameFlags.LIMIT_SOUND_INSTANCE ? 2 : 5,
        },
      ]);
      // Pool nhạc nền theo level: 1 → cơ bản, 2-4 → cộng dồn thêm pool mới
      Sound._backgroundMusic = [
        "doing-my-best",
        "miss-management",
        "new-adventure",
        "the-winning-strategy",
      ];
      Sound._backgroundMusic2 = ["getting-to-success"];
      Sound._backgroundMusic3 = ["startup"];
      Sound._backgroundMusic4 = ["fly-like-a-butterfly"];
      Sound._fxTracks =
        "clickSound designSpawn researchSpawn techSpawn bugSpawn designSpawnEnd researchSpawnEnd techSpawnEnd bugSpawnEnd popupOpen levelUp newRecord research notificationTyping pointCount tack cash ping pong bugDecrease trainingProgress flipflap reviewTack boost".split(
          " "
        );
    }
  };
  // Phát lặp vô hạn một SFX (instance lưu vào Sound[soundId] để stop/pause được)
  Sound.playSoundLoop = function (soundId, volume) {
    if (!SOUND_DISABLED) {
      let vol = volume;
      vol || (vol = 1);
      Sound.getFxAllowed() &&
        (Sound[soundId] && Sound[soundId].stop(),
        (Sound[soundId] = createjs.Sound.play(
          soundId,
          createjs.Sound.INTERRUPT_LATE,
          0,
          0,
          100,
          vol,
          0
        )));
    }
  };
  Sound.pauseAllLoopingFx = function () {
    SOUND_DISABLED ||
      (Sound.notificationTyping && Sound.notificationTyping.pause(),
      Sound.pointCount && Sound.pointCount.pause());
  };
  Sound.resumeAllLoopingFx = function () {
    SOUND_DISABLED ||
      (Sound.notificationTyping && Sound.notificationTyping.resume(),
      Sound.pointCount && Sound.pointCount.resume());
  };
  Sound.stopSound = function (soundId) {
    SOUND_DISABLED || (Sound[soundId] && Sound[soundId].stop());
  };
  Sound.playSoundOnce = function (soundId, volume, delay) {
    SOUND_DISABLED ||
      (volume || (volume = 1),
      Sound.getFxAllowed() &&
        (Sound[soundId] = delay
          ? createjs.Sound.play(soundId, createjs.Sound.INTERRUPT_LATE, delay, 0, false, volume, 0)
          : createjs.Sound.play(soundId, createjs.Sound.INTERRUPT_LATE, 0, 0, false, volume, 0)));
  };
  let lastSpawnSoundTime;
  // Tiếng "điểm" bay lên theo loại: t=tech, d=design, r=research, e=engine, b=bug
  // (isEndOfAnimation = tiếng lúc điểm đáp xuống; throttle 30ms nếu bật cờ)
  Sound.playSpawnSound = function (pointType, isEndOfAnimation) {
    if (!SOUND_DISABLED) {
      if (GameFlags.LIMIT_SPAWN_SOUNDS) {
        if (lastSpawnSoundTime && 30 > Date.now() - lastSpawnSoundTime) return;
        lastSpawnSoundTime = Date.now();
      }
      if (isEndOfAnimation || GameFlags.BUBBLE_SOUND_AT_SPAWN_TIME)
        if (!isEndOfAnimation || GameFlags.BUBBLE_SOUND_AT_END_OF_ANIMATION)
          "t" === pointType
            ? isEndOfAnimation
              ? Sound.playSoundOnce("techSpawnEnd", 0.5)
              : Sound.playSoundOnce("techSpawn", 0.2)
            : "d" === pointType
              ? isEndOfAnimation
                ? Sound.playSoundOnce("designSpawnEnd", 0.5)
                : Sound.playSoundOnce("designSpawn", 0.2)
              : "r" === pointType
                ? isEndOfAnimation
                  ? Sound.playSoundOnce("researchSpawnEnd", 0.5)
                  : Sound.playSoundOnce("researchSpawn", 0.2)
                : "e" === pointType
                  ? isEndOfAnimation
                    ? Sound.playSoundOnce("techSpawnEnd", 0.5)
                    : Sound.playSoundOnce("techSpawn", 0.2)
                  : "b" === pointType &&
                    (isEndOfAnimation
                      ? Sound.playSoundOnce("bugSpawnEnd", 0.12)
                      : Sound.playSoundOnce("bugSpawn", 0.6));
    }
  };
  Sound.click = function () {
    SOUND_DISABLED ||
      (Sound.getFxAllowed() &&
        (Sound.clickSound = createjs.Sound.play(
          "clickSound",
          createjs.Sound.INTERRUPT_LATE,
          0,
          0,
          false,
          0.5,
          0
        )));
  };
  let preloadComplete = false;
  // Sau khi preload xong: ở splash thì chơi nhạc hiệu title, không thì vào nhạc nền
  Sound.playJingle = function () {
    preloadComplete = true;
    SOUND_DISABLED ||
      Sound._backgroundMusicIsPlaying ||
      (Sound.setMasterVolume(Sound.getMasterVolume()),
      $("#splashScreen").is(":visible")
        ? ((Sound.titleTheme = createjs.Sound.play("titleTheme", null, 0, 0, false, 0.5, 0)),
          Sound.getMusicAllowed() || Sound.titleTheme.setMute(true))
        : Sound.playBackgroundMusic());
  };
  Sound.playBackgroundMusic = function () {
    !SOUND_DISABLED &&
      preloadComplete &&
      ((Sound._backgroundMusicIsPlaying = true),
      Sound.setMasterVolume(Sound.getMasterVolume()),
      Sound.playBackgroundMusicIsCalled ||
        (Sound.titleTheme && Sound.titleTheme.stop(), Sound.changeBackgroundMusic(true)),
      (Sound.playBackgroundMusicIsCalled = true));
  };
  Sound.startBackgroundMusic = function (trackId, startOffset) {
    SOUND_DISABLED ||
      (Sound[Sound._currentBackgroundMusic] && Sound[Sound._currentBackgroundMusic].stop(),
      (Sound._currentBackgroundMusic = trackId),
      (Sound[Sound._currentBackgroundMusic] = createjs.Sound.play(
        trackId,
        null,
        startOffset,
        0,
        false,
        0.15,
        0
      )),
      (Sound[Sound._currentBackgroundMusic].onComplete = function () {
        Sound.changeBackgroundMusic();
      }),
      (Sound[Sound._currentBackgroundMusic].onPlayInterrupted = function () {
        Sound.changeBackgroundMusic();
      }),
      Sound.getMusicAllowed() || Sound[Sound._currentBackgroundMusic].setMute(true));
  };
  // Chọn ngẫu nhiên bài khác bài hiện tại từ pool theo level công ty
  // (candidate = level rồi thành track id — mirror biến tái dùng của bản gốc)
  Sound.changeBackgroundMusic = function (immediate) {
    let nextTrack;

    if (!SOUND_DISABLED) {
      for (nextTrack = null; !nextTrack;) {
        let candidate;
        GameManager.company
          ? ((candidate = GameManager.company.currentLevel),
            (candidate =
              1 == candidate
                ? Sound._backgroundMusic.pickRandom()
                : 2 == candidate
                  ? Sound._backgroundMusic.concat(Sound._backgroundMusic2).pickRandom()
                  : 3 == candidate
                    ? Sound._backgroundMusic
                        .concat(Sound._backgroundMusic2.concat(Sound._backgroundMusic3))
                        .pickRandom()
                    : Sound._backgroundMusic
                        .concat(
                          Sound._backgroundMusic2.concat(
                            Sound._backgroundMusic3.concat(Sound._backgroundMusic4)
                          )
                        )
                        .pickRandom()))
          : (candidate = Sound._backgroundMusic.pickRandom());
        candidate != Sound._currentBackgroundMusic && (nextTrack = candidate);
      }
      immediate
        ? Sound.startBackgroundMusic(nextTrack)
        : Sound.startBackgroundMusic(nextTrack, 9e3 * Math.random());
    }
  };
  Sound.setMasterVolume = function (volume, skipPersist) {
    SOUND_DISABLED ||
      (createjs.Sound.setVolume(volume / 100),
      skipPersist || DataStore.setValue("masterVolume", volume));
  };
  Sound.getMasterVolume = function () {
    return DataStore.getValue("masterVolume");
  };
  let fxAllowedCache;
  Sound.getFxAllowed = function () {
    if (undefined === fxAllowedCache) {
      const stored = DataStore.getValue("fxAllowed");
      return true == stored || "true" == stored;
    }
    return fxAllowedCache;
  };
  let musicAllowedCache;
  Sound.getMusicAllowed = function () {
    if (undefined === musicAllowedCache) {
      const stored = DataStore.getValue("allowBackgroundMusic");
      return true == stored || "true" == stored;
    }
    return musicAllowedCache;
  };
  // Bật/tắt SFX: mute toàn bộ track FX đang giữ instance
  Sound.allowFx = function (allowed) {
    if (!SOUND_DISABLED) {
      DataStore.setValue("fxAllowed", allowed);
      fxAllowedCache = allowed;
      for (let i = 0; i < Sound._fxTracks.length; i++)
        Sound[Sound._fxTracks[i]] && Sound[Sound._fxTracks[i]].setMute(!allowed);
    }
  };
  Sound.allowMusic = function (allowed) {
    SOUND_DISABLED ||
      (DataStore.setValue("allowBackgroundMusic", allowed),
      (musicAllowedCache = allowed),
      Sound._currentBackgroundMusic
        ? Sound[Sound._currentBackgroundMusic] && Sound[Sound._currentBackgroundMusic].setMute(!allowed)
        : Sound.titleTheme.setMute(!allowed));
  };
})();

publishRuntime({
  get Sound() {
    return Sound;
  },
  set Sound(value) {
    Sound = value;
  },
  get SOUND_DISABLED() {
    return SOUND_DISABLED;
  },
  set SOUND_DISABLED(value) {
    SOUND_DISABLED = value;
  },
});

export { Sound, SOUND_DISABLED };
