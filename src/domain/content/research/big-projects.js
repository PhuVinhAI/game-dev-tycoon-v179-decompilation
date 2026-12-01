/**
 * domain/content/research/big-projects.js — Các dự án lớn của R&D lab (Research.bigProjects):
 * Internet Opportunities, Grid (nền tảng phân phối), Own Convention, 3D V6/V7,
 * License Engines, Hardware (mở đường hardware lab), MMO, AAA + 2 dự án lặp lại cho game AAA.
 * Mỗi project: id, name, pointsCost (R points), canResearch(company), complete(company),
 * targetZone (2 = R&D lab, 0 = hardware lab — AAACustomHardware).
 * Gắn thêm Research._checkForNewLabResearch (báo khi có nghiên cứu lab mới).
 */

import { Research } from "./items.js";
import { Notification, NotificationType } from "../../models/notification.js";
import { runtimeGlobals } from "../../../runtime/compatibility.js";

(function () {
  const research = Research;
  // Báo "New research available" khi có dự án lab mới đủ điều kiện (mỗi dự án chỉ báo 1 lần/save)
  research._checkForNewLabResearch = function (company) {
    if (company.flags.rndLabUnlocked) {
      // Tái sử dụng biến (quirk gốc): newNames chuỗi -> Notification
      let newNames = "";
      company.flags.bigProjectsResearchActiveShown ||
        (company.flags.bigProjectsResearchActiveShown = []);
      for (let i = 0; i < research.bigProjects.length; i++) {
        let project = research.bigProjects[i];
        project.canResearch(company) &&
          -1 == company.flags.bigProjectsResearchActiveShown.indexOf(project.id) &&
          (company.flags.bigProjectsResearchActiveShown.push(project.id),
          (newNames += "\n" + project.name));
      }
      0 < newNames.length &&
        ((newNames = new Notification(
          "R&D lab".localize(),
          "New research available:".localize() + " \n" + newNames,
          { type: NotificationType.NewResearchAvailable }
        )),
        company.notifications.push(newNames));
    }
  };
  // targetZone là "biến chạy": 2 (R&D lab) cho hầu hết dự án, đổi thành 0 (hardware lab) ở cuối file
  let targetZone = 2,
    LAB_REPORT_HEADER = "Lab report".localize();
  research.opportunityInternet = {
    id: "opportunityInternet",
    name: "Internet Opportunities".localize(),
    pointsCost: 500,
    canResearch: function (company) {
      return -1 == company.researchCompleted.indexOf(research.opportunityInternet);
    },
    iconUri: "./images/projectIcons/superb/internet.png",
    description:
      "The internet will change our lives forever. This project will investigate how we can use the internet to make better games and deliver better experiences. Completing this project should unlock new options for research.".localize(),
    targetZone: targetZone,
    complete: function (company) {
      let reportText;

      company.researchCompleted.push(research.opportunityInternet);
      // Quirk gốc: `reportText` khai báo var 2 lần (chuỗi -> Notification)
      ((reportText =
        "After careful examination we come to the conclusion that the internet is a huge opportunity in the gaming industry. We already see some small signs how successful multiplayer games can be but multiplayer is usually an additional feature to a game and not the main focus.{n}We think we could develop technologies to create a massively multiplayer online game (short MMO), a game where tens of thousands of players can play together. To create such an MMO more research is necessary.{n}The second discovery is that we could start developing an online distribution platform. Instead of players buying games in local stores they could download games directly from our servers. This would cut out the middle man and we could gain a large share of the market and additional income to fund our developments.".localize()),
        (reportText = new Notification(LAB_REPORT_HEADER, reportText, {
          type: NotificationType.Others,
          image: research.opportunityInternet.iconUri,
        })));
      company.notifications.push(reportText);
    },
  };
  research.grid = {
    id: "Grid",
    name: "Codename: Grid".localize(),
    pointsCost: 1200,
    // Quirk gốc: vế cuối trả về indexOf(grid) thay vì so sánh == -1 — chỉ chặn khi grid ở index 0
    canResearch: function (company) {
      return (
        !company.flags.grid &&
        -1 != company.researchCompleted.indexOf(research.opportunityInternet) &&
        company.researchCompleted.indexOf(research.grid)
      );
    },
    iconUri: "./images/projectIcons/superb/grid.png",
    description:
      "A bold plan to develop an internet-based distribution platform for games. Rather than buying games through retailers players worldwide can simply download them. The platform features digital rights management to combat piracy and also enables a new market for smaller developers to show off their products.".localize(),
    targetZone: targetZone,
    // Grid: thu nhập hằng tháng + buff thị phần PC/console tự làm (xem Platforms.getMarketSizeForWeek)
    complete: function (company) {
      let hasCustomConsole, reportText;

      company.researchCompleted.push(research.grid);
      // Quirk gốc: `reportText` khai báo var 3 lần trong cùng câu lệnh (nối chuỗi theo điều kiện)
      ((hasCustomConsole = company.licencedPlatforms.some((platform) => {
        return platform.isCustom;
      })),
        (reportText =
          "Boss, it is done and it is live! Grid is the name of our very own internet-based distribution platform.".localize() +
          " "),
        (reportText = hasCustomConsole
          ? reportText +
            "Since we already have our own console we have integrated this service into our console. This should boost our market share considerably.".localize()
          : reportText +
            "This system should boost the market share of the PC considerably and if we ever have our own console it will also be of great benefit.".localize()),
        (reportText =
          reportText +
          ("{n}" +
            "Grid will generate income every month which should boost our ability to create new games and develop new projects.".localize())));
      company.flags.grid = true;
      company.notifications.push(
        new Notification(LAB_REPORT_HEADER, reportText, {
          type: NotificationType.Others,
          image: research.grid.iconUri,
        })
      );
    },
  };
  research.ownConvention = {
    id: "ownConvention",
    name: "Own Convention".localize(),
    pointsCost: 500,
    // Quirk gốc (ưu tiên toán tử): (1M fan && chưa có) || năm 23+ — sau năm 23 luôn hiện lại
    canResearch: function (company) {
      return (1e6 <= company.fans && !company.flags.customConference) || company.isLaterOrEqualThan(23);
    },
    iconUri: "./images/projectIcons/superb/convention.png",
    description:
      "It's all well and good to have a booth at the yearly game convention and show off our products but with our large fan base we should consider staging our very own convention instead!".localize(),
    targetZone: targetZone,
    complete: function (company) {
      let reportText;
      company.flags.customConference = true; // quirk gốc: reportText khai báo var 2 lần (chuỗi -> Notification)
      ((reportText = "Boss, we have completed the organization of our own convention.".localize()),
        (reportText = new Notification(LAB_REPORT_HEADER, reportText, {
          type: NotificationType.Others,
          image: research.ownConvention.iconUri,
        })));
      company.notifications.push(reportText);
    },
  };
  research.ThreeDGraphicsV6Project = {
    id: "3D Graphics V6 Project",
    name: "DirectX 11 Tessellation".localize(),
    pointsCost: 1200,
    canResearch: function (company) {
      return (
        !company.flags.graphicsV6 &&
        3 < runtimeGlobals.LevelCalculator.getEnginePartLevel(company, "3D Graphics V5")
      );
    },
    iconUri: "./images/projectIcons/superb/graphics-v6.png",
    description:
      "Pushing the boundaries of photorealism this revolutionary graphics engine will blow away everything that has come before. Near infinite draw distance, ultra-high polygon counts and realistic particle and volumetric effects.".localize(),
    targetZone: targetZone,
    complete: function (company) {
      company.flags.graphicsV6 = true;
      // Quirk/bug gốc (giữ nguyên): Research.ThreeDGraphicsV6 không tồn tại (tên đúng là
      // ThreeDGraphicsV6Project) nên push undefined vào researchCompleted
      company.researchCompleted.push(research.ThreeDGraphicsV6);
      company.notifications.push(
        new Notification({
          header: LAB_REPORT_HEADER,
          text: "We have successfully completed the research on our next generation graphics technology and we can now start building a game engine to make use of this research.".localize(),
          image: "./images/projectIcons/superb/graphics-v6.png",
        })
      );
    },
  };
  research.ThreeDGraphicsV7PRoject = {
    id: "3D Graphics V7 Project",
    name: "Deferred Rendering Pipeline".localize(),
    pointsCost: 1600,
    canResearch: function (company) {
      return (
        !company.flags.graphicsV7 &&
        3 < runtimeGlobals.LevelCalculator.getEnginePartLevel(company, "3D Graphics V6")
      );
    },
    iconUri: "./images/projectIcons/superb/graphics-v7.png",
    description:
      "The ultimate in graphics technology. This will look better than reality. If anyone ever builds a holodeck then this is the graphics engine it would run on.".localize(),
    targetZone: targetZone,
    // Quirk/bug gốc tương tự V6: push Research.ThreeDGraphicsV7 (undefined)
    complete: function (company) {
      company.flags.graphicsV7 = true;
      company.researchCompleted.push(research.ThreeDGraphicsV7);
      company.notifications.push(
        new Notification({
          header: LAB_REPORT_HEADER,
          text: "We have done it! Our research was successful and we should be able to support our concepts for the ultimate graphics technology in our next game engine. This will be a revolution for the gaming industry!".localize(),
          image: "./images/projectIcons/superb/graphics-v7.png",
        })
      );
    },
  };
  research.sublicenseEngines = {
    id: "sublicenseEngines",
    name: "License Game Engines".localize(),
    pointsCost: 1500,
    canResearch: function (company) {
      return (
        10 <= company.engines.length &&
        -1 == company.researchCompleted.indexOf(research.sublicenseEngines)
      );
    },
    iconUri: "./images/projectIcons/superb/license-engine.png",
    description:
      "We have a lot of experience in creating custom game engines. Why not sub-license our engines to other developers? Not only will this cement our market position as a technology leader but it will also help offset the growing costs of developing engines.".localize(),
    targetZone: targetZone,
    complete: function (company) {
      company.researchCompleted.push(research.sublicenseEngines);
    },
  };
  research.hardware = {
    id: "hardware",
    name: "Hardware".localize(),
    pointsCost: 800,
    canResearch: function (company) {
      return !company.flags.customHardwareResearched;
    },
    iconUri: "./images/projectIcons/superb/hw-lab.png",
    description:
      "Software doesn't run without hardware. We are experts in creating software but why not also investigate whether we can create our own hardware?".localize(),
    targetZone: targetZone,
    complete: function (company) {
      company.flags.customHardwareResearched = true;
      let hasTechSpecialist = company.staff.some((member) => {
          return member.flags.technologySpecialist;
        }),
        reportText =
          "Our research is complete. There is definitely a big opportunity ahead of us. If we create our own hardware lab and have the appropriate technology specialists to run it then we could even create our very own gaming console!{n}It would not be cheap and it will probably take us a few years but maybe we could even trump the likes of an Xbox or the PlayStation!".localize();
      hasTechSpecialist ||
        (reportText +=
          "{n}" +
          "Before we can think about creating this lab we need at least one technology specialist on our team so this should be our priority.".localize());
      const reportNotification = new Notification(LAB_REPORT_HEADER, reportText, {
        image: research.hardware.iconUri,
      });
      company.notifications.push(reportNotification);
    },
  };
  research.MMO = {
    id: "MMO",
    name: "MMO".localize(),
    pointsCost: 1700,
    canResearch: function (company) {
      return (
        -1 == company.researchCompleted.indexOf(research.MMO) &&
        -1 != company.researchCompleted.indexOf(research.opportunityInternet)
      );
    },
    iconUri: "./images/projectIcons/superb/mmo.png",
    description:
      "Massively Multiplayer Online games! We know how much fun it is to play multiplayer games but imagine that instead of playing with a handful of players you could play with thousands! This project will unlock a brand new genre to allow you to create MMO games.".localize(),
    targetZone: targetZone,
    complete: function (company) {
      let reportText;

      company.researchCompleted.push(research.MMO);
      // Quirk gốc: `reportText` khai báo var 2 lần (chuỗi -> Notification)
      ((reportText =
        "Boss, our research into massively multiplayer online (MMO) games is complete. The possibilities of MMOs are big but they are also risky. In our research we realized that before we can begin to develop an MMO we will need to create a special game engine for it.{n}You will need to complete the research for the MMO support feature with one of your staff. Once it is integrated into a game engine you can start building an MMO but be careful. It seems that MMOs only work with the best theme/genre combinations and you will also need to have specialists on your team to make an MMO successful.".localize()),
        (reportText = new Notification(LAB_REPORT_HEADER, reportText, {
          image: research.MMO.iconUri,
        })));
      company.notifications.push(reportText);
    },
  };
  research.AAA = {
    id: "AAA",
    name: "AAA Games".localize(),
    pointsCost: 2e3,
    // Cần từng có game large đạt điểm 10 tuyệt đối
    canResearch: function (company) {
      return (
        -1 == company.researchCompleted.indexOf(research.AAA) &&
        company.gameLog.some((game) => {
          return 10 === game.score && "large" === game.gameSize;
        })
      );
    },
    iconUri: "./images/projectIcons/superb/aaa.png",
    description:
      "We have proven that we can make large games work. How about we see how we can make games that are so massive in scope and of such high quality that they will create an entire new label. To borrow a term from the finance sector they will be triple A rated games or to borrow from the movie industry, true blockbusters.".localize(),
    targetZone: targetZone,
    complete: function (company) {
      company.researchCompleted.push(research.AAA);
      let reportText =
        "Boss, our research into AAA games is complete and we can now begin to create AAA games. A triple A game requires well-trained staff and it is best to have specialists in the different areas to make sure the team does their best work.{n}When creating a AAA game we can also use the R&D lab to develop a special marketing campaign which greatly enhances the hype around the game.".localize();
      company.flags.hwLabUnlocked &&
        (reportText +=
          "\n" +
          "The hardware lab can also be used to develop special hardware products such as keyboard, mice and headsets that are sold with the game.".localize());
      const reportNotification = new Notification(LAB_REPORT_HEADER, reportText, {
        image: research.AAA.iconUri,
      });
      company.notifications.push(reportNotification);
    },
  };
  // Hai dự án lặp lại cho từng game AAA. Quirk gốc: cancel cũng đặt cờ Completed như complete
  research.AAAMarketingCampaign = {
    id: "AAAMarketingCampaign",
    name: "Marketing Campaign".localize(),
    pointsCost: 1e3,
    canResearch: function (company) {
      return (
        company.currentGame &&
        "aaa" == company.currentGame.gameSize &&
        !company.currentGame.flags.AAAMarketingCompleted
      );
    },
    iconUri: "./images/projectIcons/superb/aaa-marketing.png",
    description:
      "Let's use our in-house skills to design a special marketing campaign for our AAA title.".localize(),
    targetZone: targetZone,
    complete: function (company) {
      company.currentGame && (company.currentGame.flags.AAAMarketingCompleted = true);
    },
    cancel: function (company) {
      company.currentGame && (company.currentGame.flags.AAAMarketingCompleted = true);
    },
    isRepeatable: true,
  };
  targetZone = 0; // từ đây thuộc hardware lab
  research.AAACustomHardware = {
    id: "AAACustomHardware",
    name: "Custom Hardware".localize(),
    pointsCost: 1e3,
    canResearch: function (company) {
      return (
        company.flags.hwLabUnlocked &&
        company.currentGame &&
        "aaa" == company.currentGame.gameSize &&
        !company.currentGame.flags.AAACustomHardwareCompleted
      );
    },
    iconUri: "./images/projectIcons/superb/aaa-hardware.png",
    description:
      "Let's use our in-house hardware lab to design and develop special hardware products to coincide with the release of our AAA title.".localize(),
    targetZone: targetZone,
    complete: function (company) {
      company.currentGame && (company.currentGame.flags.AAACustomHardwareCompleted = true);
    },
    cancel: function (company) {
      company.currentGame && (company.currentGame.flags.AAACustomHardwareCompleted = true);
    },
    isRepeatable: true,
  };
  research.bigProjects = [
    research.AAAMarketingCampaign,
    research.AAACustomHardware,
    research.ownConvention,
    research.opportunityInternet,
    research.grid,
    research.ThreeDGraphicsV6Project,
    research.ThreeDGraphicsV7PRoject,
    research.sublicenseEngines,
    research.hardware,
    research.MMO,
    research.AAA,
  ];
})();
