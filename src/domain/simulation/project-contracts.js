/**
 * domain/simulation/project-contracts.js — Hợp đồng thuê ngoài & hợp đồng publisher.
 * Định nghĩa global: ProjectContracts.
 *
 * Hai "provider" đăng ký trong namespace (mọi property có .id được getAllContracts
 * gom lại):
 * - genericContracts: hợp đồng nhỏ/vừa/lớn (làm theo điểm Design/Tech trong vài
 *   tuần). Danh sách sinh ngẫu nhiên theo seed lưu trong company.flags["contracts"+size]
 *   (MersenneTwister — giữ nguyên danh sách khi load lại, làm mới sau ~24k tuần-giây).
 * - publisherContracts: hợp đồng làm game cho publisher (topic/genre/platform/
 *   audience chỉ định, điểm review tối thiểu, tiền thưởng + royalty, phạt nếu fail).
 *
 * Lưu ý đáng chú ý (giữ nguyên):
 * - randomCount luôn trả về max-1 (floor(roll*max) <= max-1) nhưng vẫn tiêu thụ
 *   1 số ngẫu nhiên của twister (giữ để không lệch chuỗi random).
 * - Nhánh "12 == C" trong buildGenericContracts không bao giờ chạy (C là 11/30/100).
 */

import { GameManager } from "../../core/game-manager.js";
import { Notification, NotificationType } from "../models/notification.js";
import { Topics } from "../content/topics.js";
import { Platforms } from "../content/platforms.js";
import { General } from "./general.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let ProjectContracts = {};
(function () {
  let resetSettings,
    ensureSeed,
    buildGenericContracts,
    buildSuccessNotification,
    buildFailureNotification,
    getSettings,
    randomCount,
    publisherNames,
    buildPublisherContracts;

  const contracts = ProjectContracts;
  // Lấy danh sách hợp đồng khả dụng cho company theo loại (type: "generic"
  // hoặc "gameContract"); provider có thể trả về 1 hợp đồng hoặc 1 mảng.
  contracts.getAvailable = function (company, type) {
    let available, providers, i;
    for (
      available = [],
        providers = contracts.getAllContracts().filter((provider) => {
          return (
            (!provider.type || provider.type == type) &&
            provider.isAvailable &&
            provider.isAvailable(company)
          );
        }),
        i = 0;
      i < providers.length;
      i++
    ) {
      let contract = providers[i].getContract(company);
      contract instanceof Array ? available.addRange(contract) : available.push(contract);
    }
    return available;
  };
  // Gom mọi provider đã đăng ký trong namespace ProjectContracts (kể cả mod thêm vào).
  contracts.getAllContracts = function () {
    let all = [],
      key;
    for (key in contracts)
      if (contracts.hasOwnProperty(key)) {
        let member = contracts[key];
        undefined != member.id && all.push(member);
      }
    return all;
  };
  // Template hợp đồng NHỎ (gốc: var b) — tF/dF: tỉ lệ điểm Tech/Design yêu cầu,
  // rF: hệ số điểm Research thưởng khi hoàn thành.
  const smallTemplates = [
      {
        name: "Logo Animation".localize("heading"),
        description: "Create an animation for an existing logo.".localize(),
        tF: 1,
        dF: 2.5,
        rF: 1.5,
      },
      {
        name: "Character Design".localize("heading"),
        description: "Design some game characters.".localize(),
        tF: 1,
        dF: 4.5,
        rF: 1.5,
      },
      {
        name: "Playtest".localize("heading"),
        description: "Help to playtest a game.".localize(),
        tF: 1,
        dF: 1,
        rF: 1.5,
      },
      {
        name: "Game Backdrops".localize("heading"),
        description: "Design some simple background graphics for a game.".localize(),
        tF: 1,
        dF: 2,
        rF: 1.5,
      },
      {
        name: "Setup Computers".localize("heading"),
        description: "Install Microsoft Windows on computers".localize(),
        tF: 2,
        dF: 0.4,
      },
      {
        name: "Debug program".localize("heading"),
        description: "Help debugging a convoluted BASE program.".localize(),
        tF: 2,
        dF: 0.2,
      },
      {
        name: "Spritesheet Software".localize("heading"),
        description: "Our staff needs to be taught how to use these modern technologies.".localize(),
        tF: 3,
        dF: 2,
      },
      {
        name: "Library Software".localize("heading"),
        description: "Develop a simple library management system".localize(),
        tF: 5,
        dF: 1,
      },
      {
        name: "Floppy Disk Catalog".localize("heading"),
        description: "Build a catalog system for organizing floppy disk collections.".localize(),
        tF: 3,
        dF: 0.5,
      },
      {
        name: "Bulletin Board System".localize("heading"),
        description: "Set up a BBS for the local community.".localize(),
        tF: 2,
        dF: 1,
        rF: 1.2,
      },
      {
        name: "Print Layout Tool".localize("heading"),
        description: "Create a simple page layout tool for a print shop.".localize(),
        tF: 1,
        dF: 3,
      },
      {
        name: "Spreadsheet Macro".localize("heading"),
        description: "Write automation macros for a spreadsheet application.".localize(),
        tF: 4,
        dF: 0.3,
      },
    ],
    // Template hợp đồng VỪA (gốc: var c)
    mediumTemplates = [
      {
        name: "Usability Study".localize("heading"),
        description: "Perform a detailed usability study.".localize(),
        tF: 5,
        dF: 6.5,
      },
      {
        name: "Review Game Concept".localize("heading"),
        description: "Review a game concept using your expertise.".localize(),
        tF: 3,
        dF: 8,
        rF: 1.5,
      },
      {
        name: "Game Art".localize("heading"),
        description: "Help out on a project with some game art".localize(),
        tF: 5,
        dF: 6,
        rF: 1.5,
      },
      {
        name: "Clean up database".localize("heading"),
        description: "Should one table really have 200 columns? Probably not.".localize(),
        tF: 5,
        dF: 1,
      },
      {
        name: "Accounting Software".localize("heading"),
        description: "Develop a simple accounting software. Are those ever simple?".localize(),
        tF: 5,
        dF: 1,
      },
      {
        name: "Time Tracking".localize("heading"),
        description: "Design and develop a time tracking system.".localize(),
        tF: 3,
        dF: 1,
      },
      {
        name: "Design a board game".localize("heading"),
        description: "Let's see how your skills translate to traditional games.".localize(),
        dF: 5,
        tF: 0.2,
        rF: 2,
      },
      {
        name: "Horoscope Generator".localize("heading"),
        description: "Making up horoscopes is hard work. We want it automated.".localize(),
        dF: 5,
        tF: 1,
      },
      {
        name: "Character Dialogues".localize("heading"),
        description: "Improve our character dialogues.".localize(),
        dF: 5,
        tF: 1,
        rF: 1.4,
      },
      {
        name: "Futuristic Application".localize("heading"),
        description: "We need an application that looks futuristic for a movie.".localize(),
        dF: 3,
        tF: 2,
        rF: 1.5,
      },
      {
        name: "Vacuum Robot".localize("heading"),
        description: "Create a revolutionary AI for a vacuum robot".localize(),
        tF: 2,
        dF: 1.4,
      },
      {
        name: "Website".localize("heading"),
        description: "We just heard of this thing called internet. We want to have one.".localize(),
        tF: 2,
        dF: 1.3,
      },
      {
        name: "Online Forum".localize("heading"),
        description: "Build an online forum for a growing community.".localize(),
        tF: 4,
        dF: 3,
        rF: 1.3,
      },
      {
        name: "E-commerce Checkout".localize("heading"),
        description: "Develop a shopping cart and checkout system for an online store.".localize(),
        tF: 5,
        dF: 2,
      },
      {
        name: "Social Media Widget".localize("heading"),
        description: "Design share widgets for social media platforms.".localize(),
        tF: 1,
        dF: 6,
        rF: 1.5,
      },
      {
        name: "Antivirus Plugin".localize("heading"),
        description: "Write a plugin to scan and remove malware.".localize(),
        tF: 5,
        dF: 0.5,
      },
    ],
    // Template hợp đồng LỚN (gốc: var f)
    largeTemplates = [
      {
        name: "Game Port".localize("heading"),
        description: "Port a game to a different platform.".localize(),
        tF: 3.2,
        dF: 1.7,
        rF: 1.2,
      },
      {
        name: "Cut Scenes".localize("heading"),
        description: "Deliver professional cut scenes for a game.".localize(),
        tF: 1,
        dF: 1,
        rF: 1.5,
      },
      {
        name: "Space Shuttle".localize("heading"),
        description: "Deliver part of the space shuttle control software.".localize(),
        tF: 3,
        dF: 2,
      },
      {
        name: "Alien Search".localize("heading"),
        description:
          "Optimize our search for alien life forms using advanced AI techniques.".localize(),
        tF: 3,
        dF: 1.8,
        rF: 1.3,
      },
      {
        name: "Movies".localize("heading"),
        description: "We need your skills in our latest blockbuster production.".localize(),
        tF: 1,
        dF: 1,
        rF: 1.5,
      },
      {
        name: "Mobile Payment SDK".localize("heading"),
        description: "Write an SDK for mobile payment integration.".localize(),
        tF: 5,
        dF: 1,
        rF: 1.3,
      },
      {
        name: "Cloud Storage Backend".localize("heading"),
        description: "Build the backend infrastructure for a cloud storage service.".localize(),
        tF: 5,
        dF: 1,
        rF: 1.2,
      },
      {
        name: "Smart Home Hub".localize("heading"),
        description: "Develop central software for a smart home ecosystem.".localize(),
        tF: 3,
        dF: 2,
        rF: 1.5,
      },
      {
        name: "Data Analytics Dashboard".localize("heading"),
        description: "Create a big data analytics dashboard for enterprise clients.".localize(),
        tF: 4,
        dF: 2,
        rF: 1.4,
      },
    ],
    enterpriseTemplates = [
      {
        name: "AI Code Assistant".localize("heading"),
        description: "Train an AI model to assist with code generation and review.".localize(),
        tF: 5,
        dF: 1,
        rF: 2,
      },
      {
        name: "Short Video Algorithm".localize("heading"),
        description: "Optimize a recommendation algorithm for short-form video content.".localize(),
        tF: 6,
        dF: 2,
        rF: 1.3,
      },
      {
        name: "Cybersecurity Threat Detector".localize("heading"),
        description: "Build a real-time intrusion detection and threat analysis system.".localize(),
        tF: 6,
        dF: 0.8,
        rF: 1.5,
      },
      {
        name: "Metaverse Workspace".localize("heading"),
        description: "Create a 3D virtual workspace for remote collaboration.".localize(),
        tF: 2,
        dF: 4,
        rF: 1.5,
      },
      {
        name: "Carbon Footprint Platform".localize("heading"),
        description:
          "Develop an enterprise platform for tracking and reducing carbon emissions.".localize(),
        tF: 4,
        dF: 2,
        rF: 2,
      },
      {
        name: "Telemedicine System".localize("heading"),
        description: "Build a comprehensive telemedicine and remote diagnostics system.".localize(),
        tF: 5,
        dF: 3,
        rF: 1.5,
      },
      {
        name: "Game Streaming Backend".localize("heading"),
        description: "Build cloud infrastructure for streaming games to any device.".localize(),
        tF: 6,
        dF: 1,
        rF: 1.3,
      },
      {
        name: "Robot Companion AI".localize("heading"),
        description: "Develop the AI core for a personal companion robot.".localize(),
        tF: 4,
        dF: 2,
        rF: 2,
      },
    ];
  // Provider hợp đồng thuê ngoài thường (mở khoá medium/large qua company.flags).
  contracts.genericContracts = {
    id: "genericContracts",
    type: "generic",
    isAvailable: function (company) {
      return true;
    },
    // Sinh danh sách: tối đa 4 small + 3 medium + 2 large (randomCount luôn trả
    // max-1 — xem QUIRK đầu file), xáo trộn bằng twister theo seed của nhóm small.
    // QUIRK gốc: biến settings bị tái sử dụng làm danh sách kết quả.
    getContract: function (company) {
      let settings, shuffleRng;
      ((settings = getSettings(company, "small")),
        (shuffleRng = ensureSeed(settings)),
        (shuffleRng = new MersenneTwister(shuffleRng)),
        (settings = buildGenericContracts(settings, smallTemplates, "small", 4)));
      company.flags.mediumContractsEnabled &&
        settings.addRange(
          buildGenericContracts(getSettings(company, "medium"), mediumTemplates, "medium", 3)
        );
      company.flags.largeContractsEnabled &&
        settings.addRange(
          buildGenericContracts(getSettings(company, "large"), largeTemplates, "large", 2)
        );
      company.flags.enterpriseContractsEnabled &&
        settings.addRange(
          buildGenericContracts(
            getSettings(company, "enterprise"),
            enterpriseTemplates,
            "enterprise",
            2
          )
        );
      return settings.shuffle(shuffleRng).filter((contract) => {
        return !contract.skip;
      });
    },
    // Kết thúc hợp đồng: ghi index vào contractsDone (để không sinh lại),
    // đẩy notification thành công/thất bại rồi báo GameManager.
    complete: function (company, success, contract) {
      getSettings(company, contract.size).contractsDone.push(contract.index);
      success
        ? company.notifications.push(buildSuccessNotification(contract))
        : company.notifications.push(buildFailureNotification(contract));
      GameManager.contractFinished(success);
    },
  };
  // (gốc: var d) Làm mới settings của 1 nhóm hợp đồng: seed mới + hạn mới + xoá
  // danh sách đã hoàn thành.
  ((resetSettings = function (settings) {
    settings.seed = Math.floor(65535 * Math.random());
    settings.expireBy = GameManager.gameTime + 24e3 * GameManager.SECONDS_PER_WEEK;
    settings.contractsDone = [];
  }),
    // (gốc: var k) Bảo đảm settings có seed còn hạn; trả về seed.
    // initialSettings = true nếu đây là lần sinh đầu tiên của nhóm này.
    (ensureSeed = function (settings) {
      settings.seed
        ? settings.expireBy <= GameManager.gameTime &&
          (resetSettings(settings), (settings.initialSettings = false))
        : (resetSettings(settings), (settings.initialSettings = true));
      return settings.seed;
    }),
    // (gốc: var m) Sinh danh sách hợp đồng generic từ template theo seed.
    // Công thức điểm: base (11/30/100) tăng theo năm hiện tại (+year/25) và độ
    // khó ngẫu nhiên, chia cho (dF+tF) rồi nhân lại từng hệ số, jitter ±20%.
    (buildGenericContracts = function (settings, templates, size, maxCount) {
      let seed, result, sizeName, rng, difficulty, basePoints, payment;

      ((seed = ensureSeed(settings)), (seed = new MersenneTwister(seed)), (result = []));
      templates = templates.slice();
      maxCount = randomCount(seed, maxCount);
      settings.initialSettings && (maxCount = Math.max(1, maxCount));
      for (let i = 0; i < maxCount && 0 < templates.length; i++) {
        let template = templates.pickRandom(seed);
        templates.remove(template);
        // sizeName/rng là alias (gốc: n, p); difficulty: 20% cơ hội cộng thêm 1 roll nữa.
        ((sizeName = size), (rng = seed), (difficulty = rng.random()));
        0.8 < rng.random() && (difficulty += rng.random());
        basePoints = 11;
        "medium" == sizeName
          ? (basePoints = 30)
          : "large" == sizeName
            ? (basePoints = 100)
            : "enterprise" == sizeName && (basePoints = 500);
        // QUIRK gốc: basePoints không bao giờ bằng 12 (11/30/100) — nhánh chết.
        12 == basePoints && 2 < GameManager.company.staff.length && (basePoints += 6);
        // payment (gốc: J) lần lượt là: hệ số năm -> tổng điểm -> tiền thưởng;
        // basePoints (gốc: C) -> điểm/đơn-vị -> điểm Tech; difficulty (gốc: s) -> điểm Design.
        ((payment = GameManager.company.getCurrentDate().year / 25),
          (basePoints = basePoints + basePoints * payment),
          (payment = basePoints + basePoints * difficulty),
          (basePoints = payment / (template.dF + template.tF)),
          (difficulty = basePoints * template.dF),
          (basePoints = basePoints * template.tF),
          (difficulty = difficulty + 0.2 * difficulty * rng.random() * rng.randomSign()),
          (basePoints = basePoints + 0.2 * basePoints * rng.random() * rng.randomSign()),
          (difficulty = Math.floor(difficulty)),
          (basePoints = Math.floor(basePoints)),
          (payment = 1e3 * payment),
          (payment = payment / 1e3),
          (payment = 1e3 * Math.floor(payment)));
        "enterprise" === sizeName && (payment *= 2);
        let weeksToFinish = Math.floor(3 + 7 * rng.random());
        "small" === sizeName && (weeksToFinish = Math.floor(3 + 3 * rng.random()));
        "enterprise" === sizeName && (weeksToFinish = Math.floor(5 + 10 * rng.random()));
        // rng bị TÁI SỬ DỤNG làm tiền phạt (quirk gốc): 20-50% tiền thưởng, tròn nghìn.
        rng = 0.2 * payment + 0.3 * payment * rng.random();
        rng /= 1e3;
        rng = 1e3 * Math.floor(rng);
        template = {
          name: template.name,
          description: template.description,
          requiredD: difficulty,
          requiredT: basePoints,
          spawnedD: 0,
          spawnedT: 0,
          payment: payment,
          penalty: -rng,
          weeksToFinish: weeksToFinish,
          rF: template.rF,
          isGeneric: true,
          size: sizeName,
        };
        template.id = "genericContracts";
        template.index = i;
        settings.contractsDone && -1 != settings.contractsDone.indexOf(i) && (template.skip = true);
        result.push(template);
      }
      return result;
    }),
    // (gốc: var l) Notification hoàn thành hợp đồng + cộng tiền.
    // QUIRK gốc: biến messages bị khai báo lại thành Notification trong cùng câu var.
    (buildSuccessNotification = function (contract) {
      let messages;

      ((messages = [
        "Thank you for taking care of this for us.".localize(),
        "Well done.".localize(),
        "Just what we wanted.".localize(),
        "Excellent work.".localize(),
        "Thank you for the quick work.".localize(),
        "Would hire again.".localize(),
        "Nice job.".localize(),
        "Success!".localize(),
      ]),
        (messages = new Notification({
          header: "Contract Successful".localize("heading"),
          text:
            messages.pickRandom() +
            "\n" +
            "We will transfer {0} to your account."
              .localize()
              .format(runtimeGlobals.UI.getShortNumberString(contract.payment)),
          weeksUntilFired: 0.2,
          previewImage: "./images/notificationIcons/icon_notification_new_money.png",
        })));
      messages.adjustCash(contract.payment, "contract payment".localize("heading"));
      return messages;
    }),
    // (gốc: var g) Notification thất bại hợp đồng + trừ tiền phạt.
    // QUIRK gốc: tham số contract bị tái sử dụng làm số tiền phạt.
    (buildFailureNotification = function (contract) {
      let messages = [
        "This is very disappointing.".localize(),
        "You didn't complete the contract on time".localize(),
        "Hope you can make it next time.".localize(),
        "Seems like this was too big of a job for you.".localize(),
        "Unfortunately the deadline is here.".localize(),
      ];
      contract = contract.penalty;
      messages = new Notification({
        header: "Contract Failed".localize("heading"),
        text:
          messages.pickRandom() +
          "\n" +
          "A penalty of {0} will be applied to your account."
            .localize()
            .format(runtimeGlobals.UI.getShortNumberString(contract)),
        weeksUntilFired: 0.2,
        previewImage: "./images/notificationIcons/icon_notification_new_money_penalty.png",
        type: NotificationType.AutoPopup,
      });
      messages.adjustCash(contract, "contract penalty".localize("heading"));
      return messages;
    }),
    // (gốc: var n) Lấy/tạo object settings của nhóm hợp đồng trong company.flags
    // (key: "contractssmall"/"contractsmedium"/"contractslarge"/"contractspublisher").
    (getSettings = function (company, sizeKey) {
      let key = "contracts" + sizeKey,
        settings = company.flags[key];
      settings || ((settings = { id: key }), (company.flags[key] = settings));
      return settings;
    }));
  // Provider hợp đồng publisher (làm game theo yêu cầu, mở ở level 2+ qua UI).
  contracts.publisherContracts = {
    id: "publisherContracts",
    type: "gameContract",
    isAvailable: function (company) {
      return true;
    },
    getContract: function (company) {
      const settings = getSettings(company, "publisher");
      return buildPublisherContracts(company, settings, 5).filter((contract) => {
        return !contract.skip;
      });
    },
    // Kết thúc hợp đồng publisher: khen nếu đạt minScore, phạt tiền nếu không.
    // QUIRK gốc: biến message bị tái sử dụng làm Notification.
    complete: function (company, success, contract) {
      let message;
      message = success
        ? [
            "The game meets the required ratings. We are looking forward to future business.".localize(),
          ].pickRandom()
        : [
            "The game doesn't live up to expectations.\nAs per contract a penalty will be applied to your account.".localize(),
          ].pickRandom();
      message = new Notification({
        header: "Publisher".localize("heading"),
        text: contract.publisher + ": " + message,
        weeksUntilFired: 2 + 2 * company.getRandom(),
        previewImage: "./images/notificationIcons/icon_notification_new_money.png",
      });
      success ||
        (message.adjustCash(-contract.penalty, "contract penalty".localize("heading")),
        (message.previewImage = "./images/notificationIcons/icon_notification_new_money_penalty.png"),
        (message.type = NotificationType.AutoPopup));
      company.notifications.push(message);
    },
  };
  // (gốc: var q) Xem QUIRK đầu file: luôn trả về max-1 nhưng vẫn tiêu thụ 1 roll.
  ((randomCount = function (rng, max) {
    const roll = rng.random();
    return Math.max(max - 1, Math.floor(roll * max));
  }),
    // (gốc: var p) Tên các publisher hư cấu (nhại Activision, EA, Capcom...).
    (publisherNames = [
      {
        id: "ActiveVisionaries",
        name: "Active Visionaries",
      },
      { id: "ea", name: "Electronic Mass Productions" },
      { id: "RockvilleSoftworks", name: "Rockville Softworks" },
      { id: "BlueBitGames", name: "Blue Bit Games" },
      { id: "CapeCom", name: "CapeCom" },
      { id: "Codemeisters", name: "Codemeisters" },
      { id: "DeepPlatinum", name: "Deep Platinum" },
      { id: "InfroGames", name: "InfroGames" },
      { id: "LoWoodProductions", name: "LoWood Productions" },
      { id: "TGQ", name: "TGQ" },
      { id: "\u00dcberSoft", name: "\u00dcberSoft" },
    ]),
    // (gốc: var s) Sinh danh sách hợp đồng publisher theo seed. Cache topic/
    // platform khả dụng vào settings để danh sách ổn định giữa các lần mở UI;
    // seed đổi (hết hạn) thì xoá cache.
    (buildPublisherContracts = function (company, settings, maxCount) {
      let excludes,
        quality,
        genre,
        topic,
        minScore,
        gameSize,
        payment,
        penalty,
        publisher,
        contractName;

      // QUIRK gốc: biến topics ban đầu giữ seed CŨ để phát hiện seed vừa bị reset.
      let result = [],
        topics = settings.seed,
        rng = new MersenneTwister(ensureSeed(settings));
      settings.seed != topics &&
        ((settings.topics = undefined),
        (settings.researchedTopics = undefined),
        (settings.excludes = undefined),
        (settings.platforms = undefined));
      let researchedTopics, platformPool;
      if (settings.topics && settings.researchedTopics && settings.platforms) {
        topics = settings.topics.map((id) => {
          return Topics.topics.first(function (topic) {
            return topic.id === id;
          });
        });
        researchedTopics = settings.researchedTopics.map((id) => {
          return Topics.topics.first(function (topic) {
            return topic.id === id;
          });
        });
        const allPlatforms = Platforms.getPlatforms(company, true);
        platformPool = settings.platforms.map((id) => {
          id = Platforms.resolvePlatformId ? Platforms.resolvePlatformId(id) : id;
          return allPlatforms.first(function (platform) {
            return platform.id === id;
          });
        });
      } else {
        topics = company.topics.slice();
        topics.addRange(General.getTopicsAvailableForResearch(company));
        settings.topics = topics.map((topic) => {
          return topic.id;
        });
        // QUIRK gốc: ở nhánh else này researchedTopics là mảng ID (chuỗi) trong khi
        // nhánh cache ở trên là mảng object topic -> topics.except(researchedTopics)
        // bên dưới không loại được gì ở lần sinh đầu tiên (hành vi không nhất quán).
        researchedTopics = company.topics.map((topic) => {
          return topic.id;
        });
        settings.researchedTopics = researchedTopics;
        platformPool = Platforms.getPlatformsOnMarket(company).filter((platform) => {
          return !platform.isCustom && Platforms.doesPlatformSupportGameSize(platform, "medium");
        });
        settings.platforms = platformPool.map((platform) => {
          return platform.id;
        });
        settings.excludes = [];
        // excludes (gốc: s) tạm giữ game mới nhất để loại combo vừa phát hành.
        excludes = company.gameLog.last();
        excludes && settings.excludes.push({ genre: excludes.genre.id, topic: excludes.topic.id });
      }
      excludes = settings.excludes.slice();
      maxCount = randomCount(rng, maxCount);
      settings.initialSettings && (maxCount = Math.max(1, maxCount));
      // QUIRK gốc: biến settings bị TÁI SỬ DỤNG làm danh sách cỡ game có thể yêu cầu
      // (large lặp 3 lần để tăng xác suất khi đã mở khoá).
      settings = ["medium"];
      company.canDevelopLargeGames() && settings.addRange(["large", "large", "large"]);
      for (
        let audiences = ["young", "everyone", "mature"],
          paymentBySize = { medium: 15e4, large: 75e4 },
          i = 0;
        i < maxCount;
        i++
      ) {
        // quality (gốc: K) tích luỹ độ "chặt" của yêu cầu -> quyết định minScore và royalty.
        ((quality = 0), (genre = undefined), (topic = undefined));
        0.7 >= rng.random() &&
          ((genre = General.getAvailableGenres(company).pickRandom(rng)), (quality += 0.1));
        // 70% cơ hội chỉ định topic (ưu tiên topic chưa nghiên cứu), tránh trùng excludes.
        if (0.7 >= rng.random()) {
          do
            if (
              ((topic =
                0.7 >= rng.random()
                  ? topics.except(researchedTopics).pickRandom(rng)
                  : topics.pickRandom(rng)),
              undefined === topic)
            )
              break;
          while (
            excludes.some((exclude) => {
              return (undefined === genre || exclude.genre === genre.id) && exclude.topic === topic.id;
            })
          );
          undefined != topic && (quality += 0.1);
        }
        (genre || topic) &&
          excludes.push({ genre: genre ? genre.id : undefined, topic: topic ? topic.id : undefined });
        let platform = undefined;
        0.7 >= rng.random() && (platform = platformPool.pickRandom(rng));
        let audience = undefined;
        company.canSetTargetAudience() && 0.2 >= rng.random() && (audience = audiences.pickRandom(rng));
        // minScore 4..9 theo quality; chọn cỡ game mà platform chỉ định hỗ trợ.
        ((quality = quality + 0.8 * rng.random()), (minScore = 4 + Math.floor(5 * quality)));
        do gameSize = settings.pickRandom(rng);
        while (undefined != platform && !Platforms.doesPlatformSupportGameSize(platform, gameSize));
        // Tiền thưởng theo minScore & cỡ game (tròn 5k); phạt 1.2x-3x thưởng (tròn 5k).
        ((payment = (minScore / 10) * paymentBySize[gameSize]),
          (payment = payment / 5e3),
          (payment = 5e3 * Math.max(1, Math.floor(payment))),
          (penalty = 1.2 * payment + 1.8 * payment * rng.random()),
          (penalty = penalty / 5e3),
          (penalty = 5e3 * Math.floor(penalty)));
        // Platform của hãng khác: 20% cơ hội chính hãng đó là publisher.
        publisher =
          platform && platform.company && 0.2 >= rng.random()
            ? platform.company
            : publisherNames.pickRandom(rng).name;
        // quality bị TÁI SỬ DỤNG làm royalty rate (7%..15%).
        ((quality = Math.floor(7 + 8 * quality) / 100),
          (contractName = topic ? topic.name : "Any Topic".localize()),
          (contractName = contractName + (" / " + (genre ? genre.name : "Any Genre".localize()))));
        // Platform đã rời thị trường -> bỏ qua nhưng tăng maxCount để sinh bù (quirk gốc).
        // refNumber dùng Math.random thường (không theo seed) — quirk gốc.
        !platform ||
        Platforms.getPlatformsOnMarket(company).first(function (candidate) {
          return candidate.id === platform.id;
        })
          ? result.push({
              id: "publisherContracts",
              refNumber: Math.floor(65535 * Math.random()),
              type: "gameContract",
              name: contractName,
              description: "Publisher: {0}".localize().format(publisher),
              publisher: publisher,
              topic: topic ? topic.id : topic,
              genre: genre ? genre.id : genre,
              platform: platform ? platform.id : undefined,
              gameSize: gameSize,
              gameAudience: audience,
              minScore: minScore,
              payment: payment,
              penalty: penalty,
              royaltyRate: quality,
            })
          : maxCount++;
      }
      return result;
    }));
})();

publishRuntime({
  get ProjectContracts() {
    return ProjectContracts;
  },
  set ProjectContracts(value) {
    ProjectContracts = value;
  },
});

export { ProjectContracts };
