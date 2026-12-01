/**
 * Mở rộng GameManager cho hợp đồng: thư "Jason" mở khoá 3 cỡ hợp đồng,
 * nhận/huỷ/hoàn thành hợp đồng, khoá setting game theo yêu cầu hợp đồng game.
 */

import { GameManager } from "./game-manager.js";
import { State } from "./state-machine.js";
import { runtimeGlobals } from "../runtime/compatibility.js";

(function () {
  const manager = GameManager;
  // Mở khoá hợp đồng nhỏ: thư Jason đến sau 2-4 tuần, lời khen tuỳ điểm game gần nhất.
  manager.enableContracts = function () {
    let company, delayWeeks, tmpF, praise;

    ((company = GameManager.company),
      (delayWeeks = 2 + 2 * company.getRandom()),
      (tmpF = company.gameLog.last()), // tmpF pha 1: game phát hành gần nhất
      (praise =
        8 <= tmpF.score
          ? "I love your work".localize("contractDescrFragment")
          : 5 <= tmpF.score
            ? "I am impressed by your talent".localize("contractDescrFragment")
            : "I think you have potential".localize("contractDescrFragment")),
      (tmpF = new runtimeGlobals.Notification(
        "Contract Work".localize("heading"),
        "Hi there,\nI've just finished {0} and {1}.\nI'm in the contracting business and we could use skills like yours. If you are ever short on cash just let me know and I will see if I have some work for you.\nJason"
          .localize("{1} is contractDescrFragment")
          .format(tmpF.title, praise)
      ))); // tmpF pha 2: notification (RHS vẫn đọc tmpF.title của pha 1)
    tmpF.type = runtimeGlobals.NotificationType.Others;
    tmpF.previewImage = "./images/notificationIcons/icon_notification_contract_generic.png";
    tmpF.weeksUntilFired = delayWeeks;
    tmpF.setFlag("contractsEnabled", true);
    company.notifications.push(tmpF);
    runtimeGlobals.Tutorial.contractsUnlocked(delayWeeks);
  };
  manager.enableMediumContracts = function () {
    const company = GameManager.company;
    if (!company.flags.mediumContractsScheduled) {
      company.flags.mediumContractsScheduled = true;
      const delayWeeks = 4 + 3 * company.getRandom(),
        notification = new runtimeGlobals.Notification(
          "Contract Work".localize("heading"),
          "Hi again,\nI heard that you've been very successful in the gaming business and are starting to grow your team.\nI've updated our client list, so if you are looking for some contract work let me know.\nJason{n}Medium sized contracts have been unlocked.".localize()
        );
      notification.type = runtimeGlobals.NotificationType.Others;
      notification.previewImage = "./images/notificationIcons/icon_notification_contract_generic.png";
      notification.weeksUntilFired = delayWeeks;
      notification.setFlag("mediumContractsEnabled", true);
      company.notifications.push(notification);
    }
  };
  // QUIRK gốc: tham số delayWeeks che khuất alias GameManager (gốc đặt trùng tên `a`).
  manager.enableLargeContracts = function (delayWeeks) {
    const company = GameManager.company;
    if (!company.flags.largeContractsScheduled) {
      company.flags.largeContractsScheduled = true;
      const notification = new runtimeGlobals.Notification(
        "Contract Work".localize("heading"),
        "Wow, I have seen some pictures of your new office! Cutting edge stuff!\nI'm sure you are doing very well but if you need to top up your budget I've a couple of big jobs that need to be taken care of.\nJason{n}Large contracts have been unlocked.".localize()
      );
      notification.type = runtimeGlobals.NotificationType.Others;
      notification.previewImage = "./images/notificationIcons/icon_notification_contract_generic.png";
      notification.weeksUntilFired = delayWeeks;
      notification.setFlag("largeContractsEnabled", true);
      company.notifications.push(notification);
    }
  };
  manager.enableEnterpriseContracts = function () {
    const company = GameManager.company;
    if (
      !company.flags.enterpriseContractsScheduled &&
      27 <= company.getCurrentDate().year &&
      6 <= company.staff.length
    ) {
      company.flags.enterpriseContractsScheduled = true;
      const delayWeeks = 4 + 3 * company.getRandom(),
        notification = new runtimeGlobals.Notification(
          "Contract Work".localize("heading"),
          "Hey there!\nI've been watching your studio grow into a real powerhouse. The industry is changing fast and there are some massive projects out there that need a team like yours.{n}I've added enterprise-grade contracts to my portfolio. These are high-stakes, high-reward projects for the biggest clients. Interested?\nJason{n}Enterprise contracts have been unlocked.".localize()
        );
      notification.type = runtimeGlobals.NotificationType.Others;
      notification.previewImage = "./images/notificationIcons/icon_notification_contract_generic.png";
      notification.weeksUntilFired = delayWeeks;
      notification.setFlag("enterpriseContractsEnabled", true);
      company.notifications.push(notification);
    }
  };
  manager.checkEnterpriseContractsUnlock = function () {
    const company = GameManager.company;
    company &&
      !company.flags.enterpriseContractsScheduled &&
      27 <= company.getCurrentDate().year &&
      6 <= company.staff.length &&
      GameManager.enableEnterpriseContracts();
  };
  // Kết thúc hợp đồng: trả nhân viên về Idle + thư tổng kết (chỉ gửi lần đầu).
  manager.contractFinished = function (tmpA) {
    let company, staff, i;
    // tmpA pha 1: cờ thành công
    for (company = GameManager.company, staff = company.staff, i = 0; i < staff.length; i++)
      staff[i].state == runtimeGlobals.CharacterState.WorkOnContract &&
        (staff[i].state = runtimeGlobals.CharacterState.Idle);
    // tmpA pha 2: đoạn mở đầu thư (tái sử dụng tham số).
    company.flags.contractFinishedShown ||
      ((company.flags.contractFinishedShown = true),
      (tmpA = tmpA
        ? "Jason here.\nI just got word from the client that the contract was completed successfully. Excellent work!".localize() +
          "\n"
        : "Jason here.\nI see that the contract was not completed in time. Be careful what contracts you accept otherwise those penalties quickly add up.{n}Don't worry too much though, I don't hold grudges. If you want to try again let me know.".localize() +
          "\n"),
      company.notifications.push(
        new runtimeGlobals.Notification(
          "Contract Work".localize("heading"),
          tmpA + "Usually I have new contracts every six months so check back some time.".localize(),
          "OK".localize(),
          0.3,
          {
            type: runtimeGlobals.NotificationType.Others,
            previewImage: "./images/notificationIcons/icon_notification_contract_generic.png",
          }
        )
      ));
  };
  // Nhận hợp đồng: chạy hook accept của definition, tạo bản sao làm hợp đồng hiện hành.
  // Hợp đồng game -> ứng trước tiền + chuyển sang màn tạo game; hợp đồng thường -> hiện status bar.
  manager.startContract = function (contractDef) {
    let tmpC = runtimeGlobals.ProjectContracts.getAllContracts().first(function (item) {
      return item.id === contractDef.id;
    }); // tmpC pha 1: definition gốc
    tmpC.accept && tmpC.accept(manager.company);
    tmpC = {}; // tmpC pha 2: bản sao hợp đồng hiện hành
    $.extend(tmpC, contractDef);
    if (contractDef.requiredD || contractDef.requiredT)
      ((tmpC.isGenericContract = true),
        (tmpC.remainingD = contractDef.requiredD),
        (tmpC.remainingT = contractDef.requiredT),
        (tmpC.visualDRemaining = contractDef.requiredD),
        (tmpC.visualTRemaining = contractDef.requiredT),
        (tmpC.startTime = manager.gameTime));
    manager.currentContract = tmpC;
    "gameContract" === tmpC.type
      ? (manager.company.adjustCash(tmpC.payment, "Up-front payment".localize("heading")),
        runtimeGlobals.UI.updateStatusBar(manager.company),
        manager.transitionToState(State.CreateGame))
      : runtimeGlobals.VisualsManager.startContract();
    TechTycoon.fire(manager, TechTycoon.eventKeys.gameplay.contractStarted, {
      company: manager.company,
      contract: manager.currentContract,
    });
  };
  // Huỷ hợp đồng; hợp đồng game phải hoàn lại tiền ứng trước.
  manager.contractCancelled = function () {
    const contract = manager.currentContract;
    manager.currentContract = null;
    "gameContract" === contract.type &&
      manager.company.adjustCash(-contract.payment, "Contract Refund".localize("heading"));
  };
  // Áp yêu cầu hợp đồng game vào game đang tạo: khoá topic/genre/platform/audience/size.
  manager._setContractRequirements = function (game) {
    const contract = manager.currentContract;
    game.flags.lockedSettings = {};
    contract.topic &&
      ((game.topic = runtimeGlobals.Topics.topics.first(function (item) {
        return item.id == contract.topic;
      })),
      (game.flags.lockedSettings.topic = true));
    contract.genre &&
      ((game.genre = runtimeGlobals.GameGenre.getAll().first(function (item) {
        return item.id == contract.genre;
      })),
      (game.flags.lockedSettings.genre = true));
    contract.secondGenre &&
      ((game.secondGenre = runtimeGlobals.GameGenre.getAll().first(function (item) {
        return item.id == contract.secondGenre;
      })),
      (game.flags.lockedSettings.secondGenre = true));
    contract.platform &&
      ((game.platforms = []),
      game.platforms.push(
        GameManager.company.licencedPlatforms.first(function (item) {
          return item.id == contract.platform;
        })
      ),
      (game.flags.lockedSettings.platform = true));
    contract.gameAudience &&
      ((game.targetAudience = contract.gameAudience),
      (game.flags.lockedSettings.targetAudience = true));
    contract.gameSize &&
      ((game.gameSize = contract.gameSize), (game.flags.lockedSettings.gameSize = true));
    game.flags.contractId = contract.refNumber;
    game.flags.royaltyRate = contract.royaltyRate;
  };
  // Hoàn tất hợp đồng (failed = hết giờ): gọi hook complete(company, success, contract).
  manager.finishContract = function (failed) {
    const contract = manager.currentContract;
    manager.currentContract = null;
    contract.isGenericContract && runtimeGlobals.VisualsManager.gameStatusBar.finishContract();
    const definition = runtimeGlobals.ProjectContracts.getAllContracts().first(function (item) {
      return item.id === contract.id;
    });
    definition && definition.complete && definition.complete(manager.company, !failed, contract);
    TechTycoon.fire(manager, TechTycoon.eventKeys.gameplay.contractFinished, {
      company: manager.company,
      contract: contract,
    });
  };
  // Theo dõi hạn hợp đồng thường: xong điểm -> finish; quá hạn -> finish(failed);
  // còn hạn -> cập nhật progress bar (1 - tỉ lệ thời gian đã trôi).
  manager.updateContractProgress = function () {
    let tmpB = manager.currentContract; // tmpB pha 1: hợp đồng hiện hành
    tmpB.weeksToFinish &&
      !manager.company.currentGame &&
      (0 >= tmpB.visualDRemaining && 0 >= tmpB.visualTRemaining
        ? manager.finishContract()
        : ((tmpB =
            (manager.gameTime - tmpB.startTime) /
            (tmpB.weeksToFinish * manager.SECONDS_PER_WEEK * 1e3)),
          1 <= tmpB
            ? manager.finishContract(true)
            : runtimeGlobals.VisualsManager.gameStatusBar.updateProgress(1 - tmpB, true, 100))); // tmpB pha 2: tỉ lệ thời gian đã trôi (0..1)
  };
})();
