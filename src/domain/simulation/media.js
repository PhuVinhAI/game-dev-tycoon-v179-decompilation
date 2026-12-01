/**
 * domain/simulation/media.js — Tin tức/báo chí trong game.
 * Định nghĩa global: Media (+ gán General.getETADescription).
 *
 * Hai nguồn tin:
 * - Media.TriggerNotifications (định nghĩa ở media-trigger-notifications.js):
 *   tin theo ĐIỀU KIỆN (trigger(company)) — getNewNotifications quét mỗi tuần.
 * - Media.allScheduledStories: tin theo LỊCH cố định (date "năm/tháng/tuần") —
 *   dòng thời sự ngành theo các mốc lịch sử thật. Id/asset dùng tên thật/gọn;
 *   save cũ không còn là mục tiêu tương thích của nhánh này.
 * Cuối file là các hàm sinh tin động: game đầu tay, sequel/expansion, mở văn
 * phòng mới, MMO/console tự làm rời thị trường, kết thúc game...
 *
 * QUIRK gốc (giữ nguyên):
 * - getNewNotifications: addRange thêm GUID của các Notification vào
 *   triggerNotificationsShown — vô nghĩa nhưng vô hại (id story thật đã được
 *   push trong vòng lặp trước đó).
 * - Nhiều getNotification(company) tái sử dụng tham số company làm chuỗi text /
 *   console tự làm — chú thích tại chỗ.
 * - Danh sách đã-hiện (triggerNotificationsShown/scheduledStoriesShown) nằm
 *   trong save của company.
 */

import { WorkstationService } from "../workstation/workstation-service.js";
import { Notification, NotificationType } from "../models/notification.js";
import { General } from "./general.js";
import { GameManager } from "../../core/game-manager.js";
import { PlatformShim } from "../../core/platform-shim.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let Media = {};
(function () {
  const media = Media;
  // Quét tin trigger chưa hiện + tin theo lịch đến hạn của tuần này.
  // QUIRK gốc: addRange cuối cùng thêm GUID Notification (xem header file).
  Media.getNewNotifications = function (company) {
    let notifications, triggered, i;
    for (
      notifications = [],
        triggered = Media.TriggerNotifications.filter((item) => {
          return -1 === company.triggerNotificationsShown.indexOf(item.id) && item.trigger(company);
        }),
        i = 0;
      i < triggered.length;
      i++
    ) {
      let story = triggered[i];
      company.triggerNotificationsShown.push(story.id);
      story.getNotification
        ? notifications.push(story.getNotification(company))
        : notifications.push(story.notification);
    }
    company.triggerNotificationsShown.addRange(
      notifications.map((notification) => {
        return notification.id;
      })
    );
    notifications.addRange(Media.getScheduledNotifications(company));
    notifications.addRange(Media.getWorkstationTimelineNotifications(company));
    notifications.addRange(Media.getProactiveLegacyNotifications(company));
    return notifications;
  };
  Media.getWorkstationTimelineNotifications = function (company) {
    if ("undefined" == typeof WorkstationService || !WorkstationService.getTimelineNewsEvents)
      return [];
    const events = WorkstationService.getTimelineNewsEvents(company),
      notifications = [];
    for (let i = 0; i < events.length; i++)
      notifications.push(Media.createWorkstationTimelineNotification(events[i]));
    return notifications;
  };
  Media.createWorkstationTimelineNotification = function (event) {
    let names = event.items.map((item) => {
        return item.name;
      }),
      text;
    if ("chassis" === event.kind)
      text =
        "release" === event.type
          ? 1 === names.length
            ? "A new Workstation Chassis is now available: {0}. Check the Workstation shop for expansion options."
                .localize()
                .format(names[0])
            : "New Workstation Chassis options are now available: {0}. Check the Workstation shop for expansion options."
                .localize()
                .format(names.join(", "))
          : 1 === names.length
            ? "{0} will leave the Workstation shop in two months. Existing Workstations will keep working."
                .localize()
                .format(names[0])
            : "Several Workstation Chassis options will leave the shop in two months: {0}. Existing Workstations will keep working."
                .localize()
                .format(names.join(", "));
    else if ("release" === event.type)
      text =
        1 === names.length
          ? "A new workstation hardware generation is now available: {0}. Check the Workstation shop for upgrade options."
              .localize()
              .format(names[0])
          : "New workstation hardware is now available: {0}. Check the Workstation shop for upgrade options."
              .localize()
              .format(names.join(", "));
    else
      text =
        1 === names.length
          ? "{0} will leave the Workstation shop in two months. Installed legacy hardware will keep working, but it will no longer be sold."
              .localize()
              .format(names[0])
          : "Several important workstation options will leave the shop in two months: {0}. Installed legacy hardware will keep working, but they will no longer be sold."
              .localize()
              .format(names.join(", "));
    return new Notification("Hardware News".localize("heading"), text, {
      type: NotificationType.IndustryNews,
      previewImage: "./images/workstation/icon_workstation.svg",
    });
  };
  Media.getProactiveLegacyNotifications = function (company) {
    if ("undefined" == typeof WorkstationService || !WorkstationService.getProactiveLegacyWarnings)
      return [];
    const warnings = WorkstationService.getProactiveLegacyWarnings(company),
      notifications = [];
    for (let i = 0; i < warnings.length; i++)
      notifications.push(Media.createProactiveLegacyNotification(warnings[i]));
    return notifications;
  };
  Media.createProactiveLegacyNotification = function (warning) {
    const part = warning.part,
      slotCount = warning.slots.length,
      text =
        slotCount > 1
          ? "Your company's workstations are using {0} which will leave the Workstation shop in two months. Consider upgrading to avoid hardware penalties on future projects."
              .localize("proactive legacy warning for multiple workstations")
              .format(part.name)
          : "Your workstation is using {0} which will leave the Workstation shop in two months. Consider upgrading to avoid hardware penalties on future projects."
              .localize("proactive legacy warning for single workstation")
              .format(part.name);
    return new Notification("Hardware News".localize("heading"), text, {
      type: NotificationType.IndustryNews,
      previewImage: "./images/workstation/icon_warning.svg",
    });
  };
  // Tin theo lịch đến hạn tuần này (so tuần tuyệt đối, có tính gameLengthModifier
  // trừ khi story đặt ignoreGameLengthModifier).
  Media.getScheduledNotifications = function (company) {
    let due, week, unseen, i;

    for (
      due = [],
        week = Math.floor(company.currentWeek),
        unseen = Media.allScheduledStories.filter((item) => {
          return -1 === company.scheduledStoriesShown.indexOf(item.id);
        }),
        i = 0;
      i < unseen.length;
      i++
    ) {
      let story = unseen[i];
      week == General.getWeekFromDateString(story.date, story.ignoreGameLengthModifier) &&
        due.push(story);
    }
    company.scheduledStoriesShown.addRange(
      due.map((item) => {
        return item.id;
      })
    );
    return due.map((item) => {
      return item.notification ? item.notification : item.getNotification(company);
    });
  };
  // (gốc: var b) Mô tả khoảng cách thời gian giữa 2 mốc "năm/tháng/tuần" thành câu
  // ("next month", "early next year"...). QUIRK gốc: biến from bị tái sử dụng
  // làm hiệu số tháng.
  const getETADescription = function (fromDateString, toDateString) {
    let from = GameManager.company.getDate(General.getWeekFromDateString(fromDateString)),
      to = GameManager.company.getDate(General.getWeekFromDateString(toDateString));
    if (from.year != to.year)
      return 1 < Math.abs(to.year - from.year)
        ? "in the coming years".localize("date referral sentence fragment")
        : 3 >= to.month
          ? "early next year".localize("date referral sentence fragment")
          : 8 <= to.month
            ? "late next year".localize("date referral sentence fragment")
            : "later next year".localize("date referral sentence fragment");
    from = to.month - from.month;
    return 0 === from
      ? "later this month".localize("date referral sentence fragment")
      : 1 === from
        ? "next month".localize("date referral sentence fragment")
        : 2 === from
          ? "in two months".localize("date referral sentence fragment")
          : 4 >= from
            ? "in the coming months".localize("date referral sentence fragment")
            : 12 == to.month
              ? "at the end of this year".localize("date referral sentence fragment")
              : "later this year".localize("date referral sentence fragment");
  };
  General.getETADescription = getETADescription;
  Media.industryNewsHeadline = "Industry News".localize("heading");
  Media.platformNewsHeadline = "Platform News".localize("heading");
  // --- Các story theo lịch khai báo trước (gốc: c,f,d,k,m,l,g,n,q,p,s,u,t,r,v,A,z,B,D,E,w) ---
  const riseOf64Story = {
      id: "riseOf64",
      date: "1/6/3",
      notification: new Notification({
        header: Media.platformNewsHeadline,
        text: "Recent market studies suggest that the Commodore 64 is steadily outselling competitors in the PC sector. Consumers prefer the lower price, greater availability and the flexible hardware configuration over other home computers.{n}Experts say that this might spell the end of competing hardware manufacturers.".localize(),
        image: "./images/platforms/C64.png",
      }),
    },
    pcTakesOverStory = {
      id: "PCTakesOver",
      date: "3/6/2",
      notification: new Notification({
        header: Media.platformNewsHeadline,
        text: "Recent market data shows that the Commodore 64 seems to be slowly losing market share against other PC manufacturers.{n}In an unofficial statement a Commodore 64 employee said that the company has been unsuccessful in introducing higher priced computers to compete against newer and more advanced PCs.".localize(),
        image: "./images/platforms/C64.png",
      }),
    },
    nesRumourStory = {
      id: "NESRumour",
      date: "1/8/2",
      notification: new Notification({
        header: Media.platformNewsHeadline,
        text: "According to rumours the Japanese company Nintendo is planning to launch its very own home gaming console. Nintendo is known for the widely successful arcade game 'Donkey Kong'.{n}Many industry experts doubt that home gaming consoles will take off but we are eager to see what Nintendo will deliver.".localize(),
      }),
    },
    targetAudiencesStory = {
      id: "TargetAudiences",
      date: "2/9/3",
      notification: new Notification({
        header: "Industry Report".localize(),
        text: "Recent studies suggest that the increasing variety of gaming devices also creates a market for more specialized games.\nSome platforms become more popular with younger gamers while others cater for the more mature age groups.{n}As more and more developers enter the market we expect developers to focus their games on specific age groups to really make an impact.".localize(),
        type: NotificationType.IndustryNews,
      }),
    },
    nesSuccessStory = {
      id: "NESSuccess",
      date: "2/6/4",
      notification: new Notification({
        header: Media.platformNewsHeadline,
        text: "The recently released NES home console by Nintendo has proven to be a massive success. Sales numbers have exceeded expectations by far.{n}As one customer says: 'I love the games that come with the NES and playing with a controller is so much more fun than on a keyboard.'".localize(),
        image: "./images/platforms/NES.png",
      }),
    },
    masterSystemRumourStory = {
      id: "MasterSystemRumour",
      date: "2/10/3",
      notification: new Notification({
        header: Media.platformNewsHeadline,
        text: "Following the massive success of the NES console there are now rumours circulating that Sega, another Japanese company, is planning to release a home gaming console on their own.".localize(),
      }),
    },
    masterSystemSuccessStory = {
      id: "MasterSystemSuccess",
      date: "3/3/2",
      notification: new Notification({
        header: Media.platformNewsHeadline,
        text: "The recently released gaming console, Master System by Sega, has stirred up the market worldwide.\nIndustry experts say that the console is not very well marketed in North America but that it will flourish in other parts of the world.".localize(),
        image: "./images/platforms/MasterSystem.png",
      }),
    },
    marketingStory = {
      id: "MarketingStory",
      date: "4/5/2",
      ignoreGameLengthModifier: true,
      notification: new Notification(
        "Industry Report".localize(),
        "With the growing interest in video games there is also a growing audience for video game magazines. These magazines offer a great new way for game developers to market their upcoming games.".localize(),
        { type: NotificationType.IndustryNews }
      ),
    },
    snesStory = {
      id: "SNESAnnouncement",
      date: "5/10/4",
      notification: new Notification(
        Media.platformNewsHeadline,
        "Today, Nintendo announced the much anticipated successor to the popular NES console. 'This is the greatest console we have ever built. It comes with state of the art 16-bit graphics and sound. It is simply super and that's why we decided to call it the SNES!'.{n}Fans around the world have been waiting for this moment and it seems that they will not be disappointed.".localize()
      ),
    };
  snesStory.notification.image = "./images/platforms/superb/SNES.png";
  const sonyNintendo1Story = {
    id: "SonyNintendoAnnouncement1",
    date: "6/3/4",
    notification: new Notification(
      Media.platformNewsHeadline,
      "The media is abuzz with the latest news from this year's E3. In a surprise announcement Sony, a company known for general electronics has presented a prototype console called the PlayStation.{n}Apparently Sony has collaborated with Nintendo, creators of the beloved and successful NES and SNES consoles to develop what is basically a SNES with a CD drive.{n}This would be the world's first console using a CD drive.".localize()
    ),
  };
  sonyNintendo1Story.notification.image = "./images/platforms/superb/PlayStationPrototype.png";
  const sonyNintendo2Story = {
    id: "SonyNintendoAnnouncement2",
    date: "6/3/4",
    notification: new Notification(
      Media.platformNewsHeadline,
      "Journalists around the world are baffled as only one day after Sony and Nintendo jointly announced the PlayStation at the E3 things have turned sour.{n}Nintendo announced today that they will cancel the project and instead seek to develop a new console with a different partner.{n}Rumour has it that the distribution deal the companies had worked out was unfavorable to Nintendo handing over much of the control to Sony.{n}This seems to be the end of the PlayStation.".localize(),
      "OK".localize(),
      0.1
    ),
  };
  sonyNintendo2Story.notification.image = "./images/platforms/superb/PlayStationPrototype.png";
  const playStation2Story = {
    id: "PlayStation2Announcement",
    date: "11/3/2",
    notification: new Notification(
      Media.platformNewsHeadline,
      "Today, Sony has announced the much anticipated successor to their popular PlayStation console. The PlayStation 2 will have upgraded hardware to compete with newer generation consoles such as the Dreamcast.{n}Unlike the Dreamcast the PlayStation 2 does not focus much on online play but instead seems to focus on the strengths of the previous PlayStation. A solid upgraded controller including vibration function, upgraded graphics, support for DVD titles and even backwards compatibility with PlayStation 1 games.".localize()
    ),
  };
  playStation2Story.notification.image = "./images/platforms/superb/PS2.png";
  const dreamcastSlowingStory = {
    id: "DreamcastSlowing",
    date: "11/4/2",
    notification: new Notification(
      Media.platformNewsHeadline,
      "Since release, the Dreamcast from Sega has been one of the fastest selling consoles in history but lately it seems that the anticipation of the upcoming PlayStation 2 release is slowing down sales.{n}If the PlayStation 2 can hold up to the hype when it is released then Sega could be in deep trouble.".localize()
    ),
  };
  dreamcastSlowingStory.notification.image = "./images/platforms/superb/Dreamcast.png";
  const playStation2LaunchStory = {
    id: "PlayStation2Launch",
    date: "11/6/1",
    notification: new Notification(
      Media.platformNewsHeadline,
      "The launch of the PlayStation 2 has been a phenomenal success. Stores everywhere are out of stock as manufacturing can barely keep up. Fans have resorted to buying the console on internet auction sites for as much as five times the normal price.{n}While Sony has managed to have the most successful launch in history, sales of Sega's Dreamcast have plummeted.".localize()
    ),
  };
  playStation2LaunchStory.notification.image = "./images/platforms/superb/PS2.png";
  const dreamcastDiscontinuedStory = {
    id: "DreamcastDiscontinued",
    date: "12/7/3",
    notification: new Notification(
      Media.platformNewsHeadline,
      "In a sobering announcement, Sega has today confirmed the discontinuation of the Dreamcast. Sega's president said that while many companies will still deliver games for the platform, the company will no longer produce new units in the future.{n}Sega fans worldwide are disappointed, as a beloved part of gaming console history is coming to an end.".localize()
    ),
  };
  dreamcastDiscontinuedStory.notification.image = "./images/platforms/superb/Dreamcast.png";
  const nintendoDsRumourStory = {
      id: "NintendoDSRumour",
      date: "13/2/1",
      notification: new Notification(
        Media.platformNewsHeadline,
        "Rumours are spreading that Nintendo is working on a new game console. Most of the rumours state that it is not a successor to the somewhat disappointing GameCube but instead a new console in the mobile market.{n}Nintendo's Game Boy has been leading the mobile market thanks to numerous updates and a large list of very popular games available on the platform, but the hardware is aging quickly and many players wonder what will be next.".localize()
      ),
    },
    gen7RumoursStory = {
      id: "Gen7Rumours",
      date: "15/10/3",
      notification: new Notification(
        Media.industryNewsHeadline,
        "Industry experts predict that we will see the next generation of video game consoles as early as next year. 'The hardware advancements in the PC industry have not been reflected in gaming consoles yet and we can expect the next generation to be a truly exciting leap forward.'{n}According to rumours, both Microsoft and Sony are in a race to introduce the next-generation console, with Microsoft apparently already collaborating with partners to prepare titles for what is called the 'Xbox 360.'".localize()
      ),
    },
    xbox360Story = {
      id: "Xbox360",
      date: "16/5/3",
      notification: new Notification(
        Media.platformNewsHeadline,
        "Today, Microsoft presented their new console called the Xbox 360. It is the first in the next generation of expected consoles, and features hardware rivaling mid-end PC counterparts. With a relatively cheap purchase price, Microsoft will be selling the device at a loss as part of a long-term strategy to gain market share.{n}Gamers around the world are excited by the new console and it is predicted that the Xbox 360 will have a massive impact on the console market.".localize()
      ),
    };
  xbox360Story.notification.image = "./images/platforms/superb/Xbox360.png";
  const wiiStory = {
    id: "Wii",
    date: "16/12/4",
    notification: new Notification(
      Media.platformNewsHeadline,
      "Today, Nintendo has announced their bid in the next-generation console market by announcing the Wii. Instead of trying to compete with Microsoft and Sony on hardware strength and graphical power, Nintendo has decided to deliver a truly unique gaming experience.{n}The Wii features a controller with a built-in motion sensor, which allows players to stand front of their TV and use the controller as a counterpart to virtual objects such as a tennis racquet.{n}First playtesters were seen with huge grins on their faces. It seems to be a lot of fun.".localize()
    ),
  };
  wiiStory.notification.image = "./images/platforms/superb/Wii.png";
  const iPadStory = {
    id: "iPad",
    date: "19/6/2",
    notification: new Notification(
      Media.platformNewsHeadline,
      "Today, Apple, the company behind the iOS mobile platform, has announced their plans to release a tablet device called the iPad. Tablet devices are not a new idea in the computing industry but earlier attempts never seemed to take off. Many expect the iPad to expand the mobile games market further.".localize()
    ),
  };
  iPadStory.notification.image = "./images/platforms/superb/iPad.png";
  // Danh sách story theo lịch (thứ tự khai báo không quan trọng — so theo date).
  Media.allScheduledStories = [
    riseOf64Story,
    pcTakesOverStory,
    {
      id: "EndOfC64",
      date: "4/5/4",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Hardware manufacturers around the world were surprised today as Commodore, the creator of the popular Commodore 64, has filed for bankruptcy.{n}Commodore failed to introduce a higher priced alternative and was forced to shut down production of the Commodore 64. The platform will retire from the market {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("4/5/4", "4/6/2")),
          image: "./images/platforms/C64.png",
        });
      },
    },
    nesRumourStory,
    {
      id: "NESRumour2",
      date: "1/10/2",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Today, Nintendo has confirmed recent rumours and announced their plans to release a new home gaming console called 'NES' {0}.\nThe console features cartridge based games and a uniquely designed controller."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("1/10/2", "2/1/2")),
          image: "./images/platforms/NES.png",
        });
      },
    },
    nesSuccessStory,
    masterSystemRumourStory,
    {
      id: "MasterSystemPreAnnouncement",
      date: "2/12/1",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Today, Sega has confirmed recent rumours about a new gaming console and announced the Master System.\nThe company claims that the Master System is technically superior to the massively successful NES by Nintendo and plans to release it {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("2/12/1", "3/2/3")),
          image: "./images/platforms/MasterSystem.png",
        });
      },
    },
    masterSystemSuccessStory,
    targetAudiencesStory,
    marketingStory,
    {
      id: "GameBoy",
      date: "3/7/4",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Today, Nintendo has announced that they will introduce a portable gaming device called Game Boy. The device comes with changeable game cartridges, a monochrome screen on a green background, built-in speakers and even multiplayer support via a connection cable.{n}Compared to PCs and other gaming consoles the Game Boy is underpowered but given the lower cost and excellent portability it might find a huge following.{n}The Game Boy is said to hit shelves {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("3/7/4", "3/9/2")),
          image: "./images/platforms/GameBoy.png",
        });
      },
    },
  ];
  Media.allScheduledStories.addRange([
    {
      id: "SegaGear",
      date: "4/1/2",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Sega, creator of the Master System console, has announced the Game Gear, a portable console to directly compete against the Game Boy from Nintendo.{n}A spokesperson for the company said, 'Unlike similar devices on the market which don't come close to gaming consoles the Game Gear has basically the full power of the Master System, except that you can take it with you. The Game Gear also has a full color screen'.{n}Will this device topple the Game Boy? We will see. The Game Gear will debut {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("4/1/2", "4/2/4")),
          image: "./images/platforms/superb/GameGear.png",
        });
      },
    },
    {
      id: "Genesis",
      date: "5/1/1",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Sega has announced that they will release a new gaming console {0}. The Sega Genesis comes with 16-bit graphics and sound which promises a new kind of gaming experience.{n}Sega said at the announcement, 'The Genesis is a new start, the beginning of a new generation of gaming consoles and we believe it will do very well in the market'. Some of the games already announced for the console suggest that it will appeal to more mature audiences."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("5/1/1", "5/2/4")),
          image: "./images/platforms/superb/Genesis.png",
        });
      },
    },
    snesStory,
    sonyNintendo1Story,
    sonyNintendo2Story,
    {
      id: "PlayStationAnnouncement",
      date: "7/6/1",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Today, Sony has announced their very own console called the PlayStation. Apparently the company has completely reworked their earlier PlayStation prototype after Nintendo cancelled the project.{n}The new PlayStation comes with a CD-ROM drive and 32-bit processors and is wholly owned by Sony. Industry professionals say that this might be the beginning of a new generation of consoles. Nintendo declined to comment. The PlayStation will enter the market {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("7/6/1", "7/7/1")),
          image: "./images/platforms/superb/PS1.png",
        });
      },
    },
    {
      id: "NES64Announcement",
      date: "8/12/1",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Nintendo announced their next generation console called Nintendo 64 today. Expected {0} it is the world's first gaming console to sport 64-bit processors for graphics and audio. Nintendo said this will allow never-before-seen 3D realism.{n}In recent years the SNES has lost a lot of market share to more modern consoles. Market experts said that the hardware of the Nintendo 64 is surely impressive, but expressed their surprise that it still uses ROM cartridges instead of the much cheaper and higher capacity CD-ROM format.{n}Nevertheless, the Nintendo 64 seems like an impressive console and Nintendo has said that it plans to aggressively price it against Sony's PlayStation."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("8/12/1", "9/2/1")),
          image: "./images/platforms/superb/N64.png",
        });
      },
    },
    {
      id: "Dreamcast",
      date: "10/1/2",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "The day Sega fans have waited a long time for has arrived, as Sega has announced their next generation console, the Dreamcast. A company spokesperson said, 'The Dreamcast is a dream come true. This console is the most advanced gaming console in history!'.{n}The new console sports powerful graphics hardware promising graphic quality rivaling those on high-end PCs. The Dreamcast is also the first console to ship with a modem out-of-the-box, making it ready for online play. The console will be available {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("10/1/2", "10/8/3")),
          image: "./images/platforms/superb/Dreamcast.png",
        });
      },
    },
    playStation2Story,
    dreamcastSlowingStory,
    {
      id: "XboxAnnouncement",
      date: "11/5/1",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "PC software juggernaut Microsoft has announced today that they will enter the game console market with their very own gaming console called the Xbox.{n}First demonstrations have been impressive, but we will have to wait and see how it fares against the popular Dreamcast, as well as against the recently announced and much anticipated PlayStation 2. The new console is said to debut {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("11/5/1", "11/7/1")),
          image: "./images/platforms/superb/Xbox.png",
        });
      },
    },
    {
      id: "XboxDelayed",
      date: "11/6/2",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Microsoft has announced the delay of their new gaming console, Xbox. The new release date is '{0}'. Rumour has it that the incredible success of the PlayStation 2 launch has prompted Microsoft to delay their own debut."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("11/6/2", "11/12/4")),
          image: "./images/platforms/superb/Xbox.png",
        });
      },
    },
    playStation2LaunchStory,
    dreamcastDiscontinuedStory,
    {
      id: "GameCubeAnnouncement",
      date: "12/10/4",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Today, Nintendo announced the new Nintendo GameCube, with which it will try to compete with Sony's market leading PlayStation 2 and Microsoft's strong alternative, the Xbox. The curiously shaped console has similar hardware specifications as other consoles.{n}The GameCube is Nintendo's first console to have an optical disc drive instead of cartridges. However, instead of using full sized CD and DVDs, like its competitors, the console features a mini-DVD drive. GameCubes will start rolling into stores {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("12/10/4", "12/12/1")),
          image: "./images/platforms/superb/GameCube.png",
        });
      },
    },
    nintendoDsRumourStory,
    {
      id: "NintendoDS",
      date: "13/8/1",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Today, Nintendo has announced a new mobile console called the Nintendo DS. It features two screens, one of them touch sensitive, and promises unique gameplay. While Nintendo has been struggling to regain their market lead ever since the Nintendo 64 they still have a very strong position on the mobile market.{n}The Nintendo DS promises to strengthen this position and aims to breath life into a stagnating mobile market. The console will be in stores {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("13/8/1", "13/8/4")),
          image: "./images/platforms/superb/NDS.png",
        });
      },
    },
    {
      id: "PSPAnnouncement",
      date: "13/8/2",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Today, Sony announced that they are launching a new mobile gaming console called PlayStation Portable, or PSP for short, {0}. Media analysts speculate that this announcement is meant to distract users from Nintendo's launch of the Nintendo DS.{n}While the Nintendo DS utilizes an innovative dual screen, the PSP instead makes use of a single screen and will focus on giving developers access to much more powerful hardware."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("13/8/2", "14/3/4")),
          image: "./images/platforms/superb/PSP.png",
        });
      },
    },
    gen7RumoursStory,
    xbox360Story,
    wiiStory,
    {
      id: "PS3",
      date: "17/8/4",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Today, Sony has announced the successor to the massively successful PlayStation 2. The new console is predictably called 'PS3' and comes with an impressive hardware configuration, making it the most powerful console in gaming history.{n}The console also doubles as a player for BlueRay, which Sony hopes will be the successor to the DVD format. All this power comes with a hefty price tag, also making the PlayStation 3 the most expensive console ever.{n}We will see how consumers will react to this given the lower-cost alternatives; however, considering the massive success of the PlayStation 2, Sony can be hopeful.\nThe console is expected to ship {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("17/8/4", "17/12/4")),
          image: "./images/platforms/superb/PS3.png",
        });
      },
    },
    {
      id: "iOS",
      date: "18/6/1",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Today, Apple, a company well known for their role in the early PC industry and, more recently, for their portable music player, iPod, have announced that they will soon release a powerful new mobile phone. The phone has a touch screen and sports a surprisingly powerful CPU.{n}With its own application delivery platform, Apple's iOS devices could become a major platform for mobile games. iOS development will be available {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("18/6/1", "18/9/1")),
          image: "./images/platforms/superb/iPhone.png",
        });
      },
    },
    {
      id: "Android",
      date: "18/11/4",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "Google has introduced Android, an open mobile platform that will run on phones from multiple manufacturers. Analysts expect the open approach and growing smartphone market to create a strong alternative ecosystem for mobile games. Android development will be available {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("18/11/4", "19/1/1")),
          image: "",
        });
      },
    },
    iPadStory,
    {
      id: "PS3Hype",
      date: "17/12/2",
      getNotification: function () {
        return new Notification({
          header: Media.platformNewsHeadline,
          text: "In what some call a bizarre show of arrogance Sony representatives have been trash-talking Microsoft's successful Xbox 360 while praising their own upcoming PlayStation 3 in the lead-up to their launch {0}.{n}Asked about the unusually high price of the PlayStation 3, a high-ranking company official replied, 'People will work more hours to buy one. We want people to feel that they want it more than anything else.'.{n}We are not sure that players will really want it so badly, as, so far, no major game titles have been announced for the PlayStation 3. It might be a while before developers are able to take full advantage of the powerful new console."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("17/12/2", "17/12/4")),
          image: "./images/platforms/superb/PS3.png",
        });
      },
    },
    {
      id: "WiiU",
      date: "20/8/4",
      // QUIRK gốc: tham số company bị tái sử dụng làm chuỗi text.
      getNotification: function (company) {
        company =
          "Nintendo has revealed that their bid in the next generation of consoles will be called the Wii U. The new console features a controller with a integrated display.{n}This is said to make local multiplayer games much more interesting by giving each player a unique screen. Nintendo has always been at the forefront of innovation and this console seems, once again, to be a brave move.\nThe Wii U is said to be available {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("20/8/4", "20/12/4"));
        return new Notification({
          header: Media.platformNewsHeadline,
          text: company,
          image: "./images/platforms/superb/WiiU.png",
        });
      },
    },
    {
      id: "XboxOne",
      date: "23/4/4",
      // Nhắc tới console tự làm của người chơi nếu có.
      getNotification: function (company) {
        let customConsole = company.getLatestCustomConsole(),
          text =
            "For fans of the Xbox, the long wait for an update to the console will soon be over as Microsoft has announced that the Xbox One will be available {0}."
              .localize("{0} is date referral sentence fragment")
              .format(getETADescription("23/4/4", "23/8/4"));
        customConsole &&
          (text +=
            " Microsoft has lost a substantial share of the market since {0} released their {1} console.{n}"
              .localize()
              .format(company.name, customConsole.name));
        text +=
          " " +
          "The new console is marketed as a unified entertainment platform and comes with voice control and a camera which is always watching to enable gesture control. A camera which is always on is not the only controversial feature as the new console also seems to require internet access at least once a day to function properly, does not support previous Xbox games and seems to place restrictions on how games can be shared or resold.{n}Clearly, Microsoft wants to push the current status quo and deliver a console for a new future of gaming but we are not sure if players will share Microsoft's vision.".localize();
        return new Notification({
          header: Media.platformNewsHeadline,
          text: text,
          image: "./images/platforms/superb/XboxOne.png",
        });
      },
    },
    {
      id: "PS4",
      date: "23/5/1",
      // QUIRK gốc: company bị tái sử dụng làm console tự làm; text khai báo 2 lần.
      getNotification: function (company) {
        let text;

        company = company.getLatestCustomConsole();
        ((text =
          "Just after Microsoft have announced their new bet in the upcoming console generation, Sony has announced that they will release their new, long-awaited console, the PlayStation 4, {0}. The console seems to do everything that the PlayStation 3 did, only better.{n}Unlike the Xbox One, the PlayStation 4 doesn't have an always-online requirement and seems much more player friendly. We think that there is hardly a risk of Sony fans being disappointed"
            .localize(
              "{0} is date referral sentence fragment, sentence itself is a fragment and continues with 'but ...'"
            )
            .format(getETADescription("23/5/1", "23/10/4"))),
          (text = company
            ? text +
              " but we will see how well the new console competes with the popular {0} console."
                .localize()
                .format(company.name)
            : text +
              " but we will see how the new console will fare against its competitors.".localize()));
        return new Notification({
          header: Media.platformNewsHeadline,
          text: text,
          image: "./images/platforms/superb/PS4.png",
        });
      },
    },
    {
      id: "XboxOnePS4Backlash",
      date: "23/6/2",
      // QUIRK gốc: company bị tái sử dụng làm chuỗi tên các hãng rồi làm text.
      getNotification: function (company) {
        company = company.getLatestCustomConsole()
          ? "Sony and {0}".localize().format(company.name)
          : "Sony";
        company =
          "After a massive public backlash to the controversial features announced for the upcoming Xbox One, Microsoft has today published a letter outlining their change of plans. The Xbox One will no longer require a constant internet connection and will not place restrictions on how games are sold or shared.{n}Clearly the different and much more popular strategies of companies like {0}, as well as vocal players themselves, have forced this change of direction."
            .localize()
            .format(company);
        return new Notification({
          header: Media.platformNewsHeadline,
          text: company,
          image: "./images/platforms/superb/XboxOne.png",
        });
      },
    },
    {
      id: "gameEndNotification",
      date: "30/5/4",
      getNotification: function (company) {
        company =
          "Dear {0}, we, the worldwide game developers guild, would like to invite you to a special award ceremony at our main meeting at the end of the year. Please come.\n\n(Hint: The game will end at the end of this year.)"
            .localize()
            .format(company.staff[0].name);
        return new Notification("Invitation".localize("heading"), company);
      },
    },
    {
      id: "SwitchAnnouncement",
      date: "24/10/4",
      // QUIRK gốc: tham số company bị tái sử dụng làm chuỗi text.
      getNotification: function (company) {
        company =
          "Nintendo has today revealed their upcoming game console: The Nintendo Switch. The device seems to function both as a portable console and as a home console. When the Nintendo Switch is removed from its docking station, unique controller pads called 'Joy-Con' are attached to the side of the screen and turn the console into a handheld device.{n}The reaction to the announcement was mixed as many voiced concerns that the device might not have a clear audience and might fail to appeal to both casual and core gamers. Others praised the unique nature of the device and pointed out that Nintendo has frequently managed to land successes with odd devices in the past. The Nintendo Switch is said to hit markets {0}."
            .localize("{0} is date referral sentence fragment")
            .format(getETADescription("24/10/4", "25/3/1"));
        return new Notification({
          header: Media.platformNewsHeadline,
          text: company,
          image: "./images/platforms/superb/Switch.png",
        });
      },
    },
    {
      id: "SwitchBitterCartridge",
      date: "25/4/1",
      getNotification: function (company) {
        company =
          "The recently released Nintendo Switch console has caused an unusual social media storm. It all started when a consumer licked one of the game cartridges and reported that it tasted extremely bad. Thousands of consumers then repeated the experiment, tasting their cartridges and reporting the result on social media, further encouraging others to do the same.{n}Nintendo has now published an official statement to confirm that game cartridges for the Nintendo Switch are coated with denatonium benzoate, a non-toxic bittering agent. This was apparently done to discourage children from biting on and swallowing the fairly small cartridges.{n}Initial reactions to the console itself have been more positive than to the taste of its cartridges as the Nintendo Switch is turning out to be quite popular with gamers around the globe.".localize();
        return new Notification({
          header: Media.industryNewsHeadline,
          text: company,
          image: "./images/platforms/superb/Switch.png",
        });
      },
    },
    {
      id: "OculusRift",
      date: "25/9/2",
      // QUIRK gốc: company -> text -> Notification (3 nghĩa trong 1 biến).
      getNotification: function (company) {
        company =
          "A company by the name of Oculus VR has developed a virtual reality headset which promises to finally start the path towards true 3D immersion. The new headset called Oculus Rift looks like a pair of giant ski-goggles and provides a large field of vision as well as near-perfect motion tracking.".localize();
        company +=
          "{n}" +
          "A first test left some players feeling a little motion-sick but with the right game this technology can surely deliver a new level of immersion.".localize();
        company = new Notification({
          header: Media.platformNewsHeadline,
          text: company,
          image: ["./images/platforms/superb/OculusRift.png"],
        });
        company.setFlag("oculusRiftAnnounced", true);
        return company;
      },
    },
    {
      id: "growingPC",
      date: "22/10/2",
      getNotification: function (company) {
        company =
          "Just as the industry seems to have silently accepted the slow demise of PC gaming as more and more games are primarily developed for consoles, there seems to be a resurgence of the PC market.{n}New powerful and affordable hardware, a growing indie-developer scene and the rise of crowd-funded financing has meant a slew of new exciting projects hitting the PC market.\nIt seems that the PC market will only grow stronger in the coming years.{n}For console lovers, this isn't bad news either as many PC games are also ported to the most successful consoles.".localize();
        return new Notification({
          header: Media.industryNewsHeadline,
          text: company,
          image: ["./images/platforms/superb/PC-3.png"],
        });
      },
    },
    {
      id: "XboxSeriesX",
      date: "27/3/4",
      getNotification: function (company) {
        let text;

        company = company.getLatestCustomConsole();
        ((text =
          "Microsoft has announced their plans to release a completely revamped version of the Xbox {0} called Xbox Series X. The new console seems to cleverly integrate Microsoft's own motion sensor add-on for the Xbox One into one small package.{n}Visually, the Xbox Series X is reminiscent of the earlier Xbox 360 with a much lighter tone marking a departure from the bulky and dark style of the Xbox One. The technology of the Xbox Series X seems promising  "
            .localize(
              "{0} is date referral sentence fragment, sentence itself is a fragment and continues with 'but ...'"
            )
            .format(getETADescription("27/3/4", "27/8/4"))),
          (text = company
            ? text +
              " but we will see how well the new console competes with the popular {0} console."
                .localize()
                .format(company.name)
            : text +
              " but we will see how the new console will fare against its competitors.".localize()));
        return new Notification({
          header: Media.platformNewsHeadline,
          text: text,
          image: "./images/platforms/superb/XboxSeriesX.png",
        });
      },
    },
    {
      id: "PS5",
      date: "27/6/4",
      getNotification: function (company) {
        let text;

        company = company.getLatestCustomConsole();
        ((text =
          "Many have expected that Sony will announce a new platform before Microsoft's Xbox Series X will hit the market and, today, Sony did just that. Keeping with company tradition, and in contrast to competitor Microsoft's naming practices, the newly announced console is aptly named PlayStation 5.{n}The PlayStation 5 seems an incremental update, coming out {0} with a form-factor that reminds of the early PlayStation 3. The new system promises to be a solid update"
            .localize(
              "{0} is date referral sentence fragment, sentence itself is a fragment and continues with 'but ...'"
            )
            .format(getETADescription("27/6/4", "27/10/4"))),
          (text = company
            ? text +
              " but we will see how well the new console competes with the popular {0} console."
                .localize()
                .format(company.name)
            : text +
              " but we will see how the new console will fare against its competitors.".localize()));
        return new Notification({
          header: Media.platformNewsHeadline,
          text: text,
          image: "./images/platforms/superb/PS5.png",
        });
      },
    },
  ]);
  // Tin về game đầu tay của công ty (3 mức theo điểm review).
  // QUIRK gốc: return kèm phép gán (return text = ...).
  Media.createFirstGameStory = function (company) {
    let game = company.currentGame,
      text =
        "{0}, a newcomer in the game industry, has just released their first game '{1}'.\nThe game "
          .localize("fragment, continue with firstGameStoryRatingFragments")
          .format(company.name, game.title);
    return (text =
      3 >= game.score
        ? text +
          "got generally low scores from reviewers but with a bit of experience we are sure that we will see better games from {0} in the future."
            .localize("firstGameStoryRatingFragments")
            .format(company.name)
        : 5.6 >= game.score
          ? text +
            "had a moderate response from reviewers. We are curious what {0} will deliver in the future."
              .localize("firstGameStoryRatingFragments")
              .format(company.name)
          : text +
            "received favorable reviews. \nWith such a good start {0} are sure to gain fans quickly."
              .localize("firstGameStoryRatingFragments")
              .format(company.name));
  };
  // Tin về sequel: khen engine mới, chê "vắt sữa" nếu ra quá gần bản gốc.
  // QUIRK gốc: text khai báo 2 lần (tính từ -> cả câu); originalGame bị tái sử
  // dụng làm số tuần cách bản gốc.
  Media.createSequelStory = function (company, game) {
    let originalGame, text;

    ((originalGame = company.getGameById(game.sequelTo)),
      (text =
        9 < game.score
          ? "outstanding".localize()
          : 7 < game.score
            ? "great".localize()
            : 5 < game.score
              ? "moderate".localize()
              : 3 < game.score
                ? "below average".localize()
                : "pretty bad".localize()),
      (text =
        "{0} has recently released a sequel to their game {1}. The newest game in the series titled {2} was met with {3} responses."
          .localize()
          .format(company.name, originalGame.title, game.title, text)));
    6 < game.score &&
      game.flags.hasBetterEngineThanSequel &&
      (text +=
        " " +
        "Critics praised that {0} had a newer engine than the original, really driving technical innovation."
          .localize()
          .format(game.title));
    game.flags.sequelsTooClose &&
      ((originalGame = Math.floor(game.releaseWeek - originalGame.releaseWeek)),
      (text +=
        "{n}" +
        "A major negative reaction came from fans who felt that with the original coming out just {0} weeks before, the company is trying to milk the franchise for more money without delivering much new for players to enjoy."
          .localize()
          .format(originalGame)));
    company.notifications.push(
      new Notification("Sequel".localize(), text, "OK".localize(), 2 + 2 * company.getRandom(), {
        type: NotificationType.SalesReports,
      })
    );
  };
  // Tin về expansion pack (tương tự sequel).
  Media.createExtensionPackStory = function (company, game) {
    let originalGame, text;

    ((originalGame = company.getGameById(game.sequelTo)),
      (text =
        9 < game.score
          ? "outstanding".localize()
          : 7 < game.score
            ? "great".localize()
            : 5 < game.score
              ? "moderate".localize()
              : 3 < game.score
                ? "below average".localize()
                : "pretty bad".localize()),
      (text =
        "{0} has recently released an expansion pack to their game {1}. The expansion pack titled {2} was met with {3} responses."
          .localize()
          .format(company.name, originalGame.title, game.title, text)));
    game.flags.sequelsTooClose &&
      ((originalGame = Math.floor(game.releaseWeek - originalGame.releaseWeek)),
      (text +=
        "{n}A major negative reaction came from fans who felt that with the main game coming out just {0} weeks before, the company is trying to milk the franchise for more money without delivering much new for players to enjoy."
          .localize()
          .format(originalGame)));
    company.notifications.push(
      new Notification(
        "Expansion Pack".localize(),
        text,
        "OK".localize(),
        2 + 2 * company.getRandom(),
        { type: NotificationType.SalesReports }
      )
    );
  };
  // Thông báo chào mừng khi bắt đầu game mới.
  // QUIRK gốc: biến edition bị tái sử dụng làm nội dung chào mừng.
  media.createWelcomeNotifications = function () {
    const company = GameManager.company;
    const edition =
      "Welcome to Tech Industry Tycoon!\nIn this business simulation you have been transported back in time to start your very own game development company right at the beginning of the PC revolution. In the next {0} years you can build your dream company, create best selling games, gain fans and become the leader of the market.{n}Before you can start your adventure you have to give your upcoming company a name."
        .localize()
        .format(35);
    company.notifications.push(
      new Notification("Welcome".localize("heading to greet the player"), edition, {
        type: NotificationType.AutoPopup,
      })
    );
    company.notifications.push(new Notification("{enterCompanyName}"));
  };
  // Tin "doanh số thấp bất thường vì platform không hợp audience".
  media.generateAudienceMismatchStory = function (company, game) {
    const adjective =
        8 < game.score
          ? "outstanding".localize()
          : 6 < game.score
            ? "good".localize()
            : "moderate".localize(),
      template =
        "It seems that the initial sales for {0} have fallen way below expected numbers. The game received {1} reviews but it seems that the chosen platform isn't very popular with the target audience.".localize(
          "{1} is adjective like good, moderate, outstanding"
        );
    company.notifications.push(
      new Notification("Sales Report".localize(), template.format(game.title, adjective), {
        type: NotificationType.SalesReports,
      })
    );
  };
  // Tin chê "lại thêm một game cùng topic/genre" (chỉ khi điểm < 7); trả về
  // Notification hoặc undefined.
  media.createSameGenreTopicStory = function (company, game) {
    if (7 > game.score) {
      const template =
        "The latest game by {0} has had reviewers scratching their heads. Rather than bringing a new and innovative game to market the company delivered another {1}/{2} game which is more or less the same setting as their previous game.{n}One reviewer commented:'I think {3} was simply developed too soon after the previous game with not enough innovations in technology and design.'".localize();
      return new Notification(
        "Media Report".localize(),
        template.format(company.name, game.topic.name, game.genre.name, game.title),
        { type: NotificationType.SalesReports }
      );
    }
  };
  // Thông báo khi chuyển lên văn phòng level 2 (mở tuyển nhân viên).
  media.createLevel2Notifications = function () {
    const company = GameManager.company,
      text =
        "Welcome to your new office!\nNow that you have a bigger office you can also hire staff and forge a world-class development team to make even better games.".localize();
    company.notifications.push(
      new Notification("New Office".localize(), text, "OK".localize(), 0.3, {
        type: NotificationType.CompanyMilestones,
        previewImage: "./images/notificationIcons/icon_notification_new_office.png",
      })
    );
  };
  // Tin địa phương về việc rời garage (nhắc 1-2 game nhiều fan nhất).
  media.createLevel2OfficeStory = function () {
    let delay = 0.5 + 1.5 * Math.random(),
      company = GameManager.company,
      text =
        "It seems that {0} has recently moved into an office in a well known technology park and is now searching for employees.{n}The company, which is known for games such as {1}, has reportedly operated out of a garage until now.{n}One of the many fans of {2} commented: 'I can't believe that they didn't even have a proper office until now and that those games were created by only one person!\nI am really looking forward to their future games!".localize(),
      sortedGames = company.gameLog.slice().sort((gameA, gameB) => {
        return gameB.fansChanged - gameA.fansChanged;
      }),
      topTitle = sortedGames[0].title,
      titlesText = topTitle;
    2 <= sortedGames.length &&
      (titlesText = titlesText + " " + "and".localize() + " " + sortedGames[1].title);
    text = text.format(company.name, titlesText, topTitle);
    company.notifications.push(
      new Notification("News".localize("heading"), text, "OK".localize(), delay, {
        type: NotificationType.IndustryNews,
        previewImage: "./images/notificationIcons/icon_notification_local_news_and_media.png",
      })
    );
  };
  // Chuỗi thông báo khi lên level 4: chào văn phòng mới, gợi ý mở R&D lab (cần
  // design specialist), mở khoá training V3 từ "trường đại học", bật hợp đồng lớn.
  // QUIRK gốc: delay bị tái sử dụng làm tên trường rồi làm delay hợp đồng;
  // message luân phiên là text rồi Notification (2 lần).
  media.createLevel4Notifications = function () {
    let company, message, delay, designSpecialist;

    ((company = GameManager.company),
      (message =
        "Welcome to the new headquarters of {0}!\nWe now have more space so you can increase the team further. The new office is also close to some renowned universities which gives us great access to new talent."
          .localize()
          .format(company.name)));
    company.notifications.push(
      new Notification("New Office".localize(), message, {
        type: NotificationType.CompanyMilestones,
        previewImage: "./images/notificationIcons/icon_notification_new_office.png",
      })
    );
    ((delay = 2),
      (designSpecialist = company.staff.slice(1).sort((staffA, staffB) => {
        return staffB.designFactor - staffA.designFactor;
      })[0]),
      (message =
        "Wow, this new office is amazing and the location is perfect too. I took a walk around the building earlier and had this radical idea.\nWhy don't we open up our own research and development department?{n}This could really speed up our research and would allow us to attack bigger projects and innovations.\nIt wouldn't be cheap but I think it would allow us to be the leading innovator in the gaming industry.{n}Anyway, I have done some research and I think we should open a lab and hire a whole team of researchers. Before we can do this however, we should have at least one design specialist in our team.".localize()),
      (message = new Notification(designSpecialist.name, message, "OK".localize(), delay, {
        type: NotificationType.CompanyMilestones,
        previewImage: "./images/notificationIcons/icon_notification_new_office.png",
      })));
    message.setFlag("dTSpecialistTrainingEnabled", true);
    company.notifications.push(message);
    runtimeGlobals.Tutorial.designSpecialist(delay);
    delay = "Tech Industry" == company.name ? "Lone Tree" : "Tech Industry";
    message = new Notification(
      "Training".localize("heading"),
      "Hello {0},\nWe have just learned that you have opened your new headquarters not too far away from our university! We are just about to start a special course about game development and could really use your help.{n}Unfortunately we cannot offer any pay but I think you will find that teaching students about game development will be a great exercise to refine your own skills.\n{1} University{n}New training options available."
        .localize()
        .format(company.name, delay)
    );
    message.weeksUntilFired = 0.5;
    message.setFlag("trainingV3Enabled", true);
    company.notifications.push(message);
    delay = 4 + 3 * company.getRandom();
    GameManager.enableLargeContracts(delay);
  };
  // Lần đầu bước vào R&D lab: giải thích cơ chế budget.
  media.enterRndLab = function (company) {
    if (!company.flags.enterRndLab) {
      company.flags.enterRndLab = true;
      const text =
        "Welcome to our very own research and development lab! At the moment it is empty but we have a number of skilled people eager to start working.{n}You don't have to hire them individually, instead you can simply decide on the budget for the R&D lab. The higher the budget, the more researchers will work and the higher the research progress will be.{n}Running your own R&D lab can be very expensive so be careful that you don't overspend. I suggest you start with smaller projects and don't be afraid to cut down the budget if necessary.{n}If there is no active project researchers will generate research points slowly, which you can use to train your main staff and unlock more game options.".localize();
      company.notifications.push(
        new Notification("R&D lab".localize(), text, "OK".localize(), 0.35, {
          type: NotificationType.AutoPopup,
        })
      );
      runtimeGlobals.Tutorial.rndLab(0.35);
    }
  };
  // Lần đầu bước vào hardware lab.
  media.enterHwLab = function (company) {
    if (!company.flags.enterHwLab) {
      company.flags.enterHwLab = true;
      const text =
        "Welcome to our very own hardware lab! This is the place where we will create our own game console. Before you start, make sure you have a lot of cash saved up. Building a console isn't cheap. When you are ready to start simply {0} on the screen to access the action menu."
          .localize()
          .format(runtimeGlobals.Tutorial.getClickVerb());
      company.notifications.push(
        new Notification("Hardware lab".localize(), text, "OK".localize(), 0.35, {
          type: NotificationType.AutoPopup,
        })
      );
    }
  };
  // Tin khi MMO bị rút khỏi thị trường: nếu không còn MMO khác đang chạy thì
  // mất một phần fan. QUIRK gốc: monthsOnMarket bị tái sử dụng làm Notification.
  media.createMMOEndStory = function (game) {
    let monthsOnMarket, company, text, fansLost, otherMmo;

    ((monthsOnMarket = Math.roundToDecimals(
      (GameManager.company.currentWeek - game.releaseWeek) / 4,
      1
    )),
      (company = GameManager.company),
      (text =
        "We just got word that {0} is retiring its MMO game {1} from the market. The game has been on the market for {2} months and racked up over {3} in sales.".localize()),
      (text = game.flags.isProfitable
        ? text +
          (" " +
            "We are not quite sure why {0} has decided to take {1} off the market as the game likely still generated income for the company.".localize())
        : text +
          (" " +
            "{1} was likely not profitable anymore as the maintenance costs were likely larger than the income.".localize())),
      (fansLost = 0),
      (otherMmo = GameManager.company.gameLog.first(function (loggedGame) {
        return loggedGame.id != game.id && loggedGame.flags.mmo && loggedGame.isOnSale();
      })));
    otherMmo
      ? (text +=
          "{n}" +
          "While fans of {0} weren't happy about the news many of them also play {1} which is still on the market."
            .localize()
            .format(company.name, otherMmo.title))
      : ((text +=
          "{n}" +
          "Fans of {1} have voiced complaints with one fan saying: 'I love {0} and played {1} a lot but now that they took it off the market I don't know what MMO I should play. If only {0} had released a new MMO I wouldn't be so upset.'".localize()),
        (fansLost = Math.floor(0.1 * game.fansChanged * company.getRandom())));
    monthsOnMarket = new Notification(
      "Industry News".localize("heading"),
      text.format(
        company.name,
        game.title,
        monthsOnMarket,
        runtimeGlobals.UI.getLongNumberString(game.unitsSold)
      ),
      { type: NotificationType.SalesReports }
    );
    monthsOnMarket.weeksUntilFired = 0.7;
    fansLost && monthsOnMarket.adjustFans(-fansLost);
    company.notifications.push(monthsOnMarket);
  };
  // Tin đánh giá console tự làm khi ra mắt: 4 khía cạnh (tech, số feature,
  // dự đoán thành công, độ bền qua qF).
  media.createConsoleStartStory = function (consolePlatform) {
    let company, isGoodTech, featureFactor, successFactor, buildQuality, text;

    ((company = GameManager.company),
      (isGoodTech = consolePlatform.isGoodTech),
      (featureFactor = consolePlatform.featureFactor),
      (successFactor = consolePlatform.successFactor),
      (buildQuality = consolePlatform.qF),
      (text = "{0} has released their game console {1} today."
        .localize()
        .format(company.name, consolePlatform.name)),
      (text = isGoodTech
        ? text +
          (" " +
            "The console seems to really push the limits of technology and is the most modern console ever to hit shelves.".localize())
        : text +
          (" " +
            "The console does not seem quite on par with the high tech competitors but we will see what players think.".localize())),
      (text =
        text +
        " Looking at the features of {0}, it seems that the ".localize().format(consolePlatform.name)),
      (text =
        0.8 <= featureFactor
          ? text +
            "list is extensive which is a good sign and could lead to a wide variety of games becoming available.".localize()
          : text +
            (" " +
              "list is a bit slim. Don't expect too many gadgets and controllers to be available for this console.".localize())),
      (text = text + ("{n}" + "First tests indicate that {0}".localize().format(consolePlatform.name))),
      (text =
        0.8 <= buildQuality
          ? text +
            "'s build quality is excellent and will likely run for decades without issues.".localize()
          : 0.5 <= buildQuality
            ? text +
              (" " +
                "is of average build quality. Don't expect it to last forever but in general you should not see many issues.".localize())
            : text +
              (" " +
                "is a bit fragile. We wouldn't be surprised if you need to make use of the warranty sooner or later.".localize())),
      (text =
        text +
        ("\n" + "All in all ".localize("fragment continues with 'we think that the console...'"))),
      (text =
        1 <= successFactor
          ? text +
            (" " +
              "we think that the console will stir up the market and prove to be very successful."
                .localize("fragment, started with 'All in all'")
                .format(consolePlatform.name))
          : 0.8 <= successFactor
            ? text +
              (" " +
                "we think that the console will do reasonably well in the market and it is a welcome addition."
                  .localize("fragment, started with 'All in all'")
                  .format(consolePlatform.name))
            : text +
              (" " +
                "it's hard to say whether the console will do well as there are so many other good products on the market."
                  .localize("fragment, started with 'All in all'")
                  .format(consolePlatform.name))));
    company.notifications.push(
      new Notification({
        header: Media.industryNewsHeadline,
        text: text,
        weeksUntilFired: 0.4,
        image: consolePlatform.iconUri,
      })
    );
  };
  // Tin khi console tự làm rời thị trường. QUIRK gốc: text ban đầu giữ số thứ tự
  // ("first"/"second"/... hoặc chính version nếu > 3).
  media.createConsoleEndStory = function (consolePlatform) {
    let company, text;

    ((company = GameManager.company),
      (text =
        1 === consolePlatform.version
          ? "first".localize()
          : 2 === consolePlatform.version
            ? "second".localize()
            : 3 === consolePlatform.version
              ? "third".localize()
              : consolePlatform.version),
      (text =
        "{0} has taken their game console {1} off the market.\n{1} was the {2} console created by the company."
          .localize()
          .format(company.name, consolePlatform.name, text)));
    company.notifications.push(
      new Notification({
        header: Media.industryNewsHeadline,
        text: text,
        weeksUntilFired: 0.4,
        image: consolePlatform.iconUri,
      })
    );
  };
  // Chuỗi tin kết thúc game (năm 30): giải thưởng thành tựu trọn đời + bảng điểm.
  // QUIRK gốc: bestSeller khai báo 2 lần (game/“nothing” -> nội dung tin).
  media.createFinishGameStories = function () {
    let company, bestSeller, customConsole;

    ((company = GameManager.company),
      (bestSeller = company.getBestSeller() ? company.getBestSeller() : { title: "nothing" }),
      (bestSeller =
        "The worldwide game developers guild has awarded {0}, CEO of {1} the lifetime achievement award for contributions to the game industry. {0} has, during a stunning {3} year career at {1} delivered many ground breaking games.{n}The company is most recently known for {2}."
          .localize()
          .format(
            company.staff[0].name,
            company.name,
            bestSeller.title,
            Math.floor(30 * GameManager.flags.gameLengthModifier)
          )),
      (customConsole = company.getLatestCustomConsole()));
    customConsole &&
      (bestSeller +=
        " They are also known for their console {0} which has done very well on the market."
          .localize()
          .format(customConsole.name));
    company.notifications.push(
      new Notification(Media.industryNewsHeadline, bestSeller, { type: NotificationType.AutoPopup })
    );
    company.notifications.push(
      new Notification(
        "Game finished".localize(),
        "Congratulations. You have finished Tech Industry Tycoon. We will now calculate your final score and show you some statistics. You may continue playing after that.".localize(),
        { type: NotificationType.AutoPopup }
      )
    );
    company.notifications.push(new Notification("{GameEnd}"));
  };
  // Tin "muốn mua lại công ty" cuối game (bản Win8 dùng decision khác bản native).
  media.createEndOfGameStories = function () {
    PlatformShim.ISWIN8
      ? GameManager.company.notifications.push(
          runtimeGlobals.DecisionNotifications.endOfGame1.getNotification(GameManager.company)
        )
      : GameManager.company.notifications.push(
          runtimeGlobals.DecisionNotifications.endOfGameNative.getNotification(GameManager.company)
        );
  };
})();

publishRuntime({
  get Media() {
    return Media;
  },
  set Media(value) {
    Media = value;
  },
});

export { Media };
