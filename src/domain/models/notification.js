/**
 * Notification + NotificationType — model thông báo trong game (popup/sidebar).
 * Constructor nhận (header, text, buttonText, weeksUntilFired, options) HOẶC
 * một object duy nhất; từ tham số thứ 3 trở đi tham số nào là object thì được
 * $.extend thẳng vào instance (cơ chế "options ở vị trí bất kỳ" của bản gốc).
 * Notification còn mang "actions" (adjustCash/setFlag/…) — UI gọi applyActions
 * khi người chơi bấm nút. Property là format save — KHÔNG đổi tên property.
 */
"use strict";
import { GameManager } from "../../core/game-manager.js";
import { DataStore } from "../../persistence/data-store.js";
import { GameFlags } from "../../boot/game-flags.js";
import { publishRuntime, runtimeGlobals } from "../../runtime/compatibility.js";

let NotificationType = {
    Default: "Default",
    PlatformNews: "PlatformNews",
    IndustryNews: "IndustryNews",
    NewResearchAvailable: "NewResearchAvailable",
    CompanyMilestones: "CompanyMilestones",
    SalesReports: "SalesReports",
    GameReports: "GameReports",
    Events: "Events",
    AutoPopup: "AutoPopup",
    Others: "Others",
  },
  NotificationTypeDisplayString = {
    PlatformNews: "Platform News".localize(),
    IndustryNews: "Industry News".localize(),
    NewResearchAvailable: "New Research Available".localize(),
    CompanyMilestones: "Company Milestones".localize(),
    SalesReports: "Sales Reports".localize(),
    GameReports: "Game Reports".localize(),
    Events: "Events".localize(),
    Others: "Others".localize(),
  },
  Notification = function (header, text, buttonText, weeksUntilFired, options) {
    this.id = GameManager.getGUID();
    // Gọi dạng new Notification({...}): extend toàn bộ object + giá trị mặc định
    1 === arguments.length && arguments[0].constructor == {}.constructor
      ? ($.extend(this, arguments[0]),
        this.buttonText || (this.buttonText = "OK".localize()),
        undefined === this.weeksUntilFired && (this.weeksUntilFired = 0))
      : ((this.header = header),
        (this.text = text),
        this.tryApplyOptions(buttonText)
          ? (this.buttonText = "OK".localize())
          : (this.buttonText = buttonText ? buttonText : "OK".localize()),
        this.tryApplyOptions(weeksUntilFired)
          ? (this.weeksUntilFired = 0)
          : (this.weeksUntilFired = weeksUntilFired ? weeksUntilFired : 0),
        this.tryApplyOptions(options));
  };
(function () {
  // Khôi phục từ save (constructor dạng object đã xử lý mọi field)
  Notification.load = function (data) {
    return new Notification(data);
  };
  const proto = Notification.prototype;
  // Nếu tham số là object thuần → extend vào instance, trả true
  proto.tryApplyOptions = function (candidate) {
    return candidate && candidate.constructor == {}.constructor
      ? ($.extend(this, candidate), true)
      : false;
  };
  proto.save = function () {
    const data = {};
    $.extend(data, this);
    return data;
  };
  // Suy luận loại thông báo khi không có type tường minh (dựa vào header/options)
  proto.getInferredType = function () {
    return this.type && this.type != NotificationType.Default
      ? this.type
      : this.header.startsWith("{")
        ? NotificationType.AutoPopup
        : this.header == runtimeGlobals.Media.platformNewsHeadline
          ? NotificationType.PlatformNews
          : this.header == runtimeGlobals.Media.industryNewsHeadline ||
              this.header == "News".localize() ||
              this.header == "Local News".localize()
            ? NotificationType.IndustryNews
            : this.options instanceof Array && 1 < this.options.length
              ? NotificationType.Events
              : NotificationType.Others;
  };
  proto.shouldShowInSidebar = function () {
    const type = this.getInferredType();
    return Notification.shouldShowInSideBar(type);
  };
  // Loại này có hiện ở sidebar không (theo cài đặt người chơi; AutoPopup không bao giờ)
  Notification.shouldShowInSideBar = function (type) {
    if (type == NotificationType.AutoPopup) return false;
    let settings = DataStore.getMessageSettings(),
      defaults = {};
    defaults[NotificationType.GameReports] = true;
    defaults[NotificationType.SalesReports] = true;
    defaults[NotificationType.Others] = true;
    settings = $.extend({}, defaults, settings);
    return settings.hasOwnProperty(type) ? settings[type] : false;
  };
  Notification.setShouldShowInSideBar = function (type, visible) {
    DataStore.getMessageSettings()[type] = visible;
    DataStore.saveSettings();
  };
  // Icon hiển thị: ưu tiên previewImage/image, rồi suy theo loại thông báo
  proto.getNotificationPreviewImage = function () {
    if (this.previewImage) return this.previewImage;
    if (this.image) return this.image;
    if (this.header == "News".localize() || this.header == "Local News".localize())
      return "./images/notificationIcons/icon_notification_local_news_and_media.png";
    switch (this.getInferredType()) {
      case NotificationType.Events:
        return "./images/notificationIcons/icon_notification_gamers_enquiry.png";
      case NotificationType.NewResearchAvailable:
        return "./images/notificationIcons/icon_notification_research.png";
      case NotificationType.IndustryNews:
        return "./images/notificationIcons/icon_notification_industry_news.png";
      case NotificationType.PlatformNews:
        return "./images/notificationIcons/icon_notification_platform_release.png";
      case NotificationType.GameReports:
        return "./images/notificationIcons/icon_notification_game_report.png";
      case NotificationType.CompanyMilestones:
        return "./images/notificationIcons/icon_notification_award.png";
      default:
        return "./images/notificationIcons/icon_notification_info.png";
    }
  };
  // Tách text theo "{n}" thành nhiều trang thông báo; chỉ trang CUỐI giữ
  // sourceId/options (nút lựa chọn), buttonText/image dạng mảng chia theo trang
  proto.split = function () {
    let pages, segments;

    ((pages = []), (segments = this.text), (segments = segments ? segments.split("{n}") : ""));
    if (1 >= segments.length) return [this];
    if (1 < segments.length)
      for (let i = 0; i < segments.length; i++) {
        let pageData = {};
        $.extend(pageData, this);
        pageData.text = segments[i];
        this.buttonText instanceof Array && (pageData.buttonText = this.buttonText[i]);
        this.image &&
          this.image instanceof Array &&
          (pageData.image = this.image.length > i ? this.image[i] : this.image.last());
        (pageData.sourceId || pageData.options) &&
          i != segments.length - 1 &&
          ((pageData.sourceId = null), (pageData.options = null));
        pageData = new Notification(pageData);
        pages.push(pageData);
      }
    return pages;
  };
  // Các action gắn vào notification — thực thi khi người chơi bấm nút (applyActions)
  proto.adjustCash = function (amount, label) {
    this.actions || (this.actions = []);
    this.actions.push({ type: "adjustCash", data: { amount: amount, label: label } });
  };
  proto.adjustHype = function (amount) {
    this.actions || (this.actions = []);
    this.actions.push({ type: "adjustHype", data: { amount: amount } });
  };
  proto.adjustFans = function (amount) {
    this.actions || (this.actions = []);
    this.actions.push({ type: "adjustFans", data: { amount: amount } });
  };
  proto.setFlag = function (key, value) {
    this.actions || (this.actions = []);
    this.actions.push({ type: "setFlag", data: { key: key, value: value } });
  };
  // Chuỗi "achivement" sai chính tả là KEY trong save gốc — không sửa
  proto.activateAchievement = function (achievement) {
    this.actions || (this.actions = []);
    this.actions.push({ type: "achivement", data: { id: achievement.id } });
  };
  // Thực thi các action lên company (Achievements.getWidthId là tên API gốc)
  proto.applyActions = function (company) {
    if (this.actions)
      for (let i = 0; i < this.actions.length; i++) {
        let action = this.actions[i];
        switch (action.type) {
          case "adjustCash":
            company.adjustCash(action.data.amount, action.data.label);
            break;
          case "adjustFans":
            company.adjustFans(action.data.amount);
            break;
          case "setFlag":
            company.flags[action.data.key] = action.data.value;
            break;
          case "adjustHype":
            company.adjustHype(action.data.amount);
            break;
          case "achivement":
            action = runtimeGlobals.Achievements.getWidthId(action.data.id);
            runtimeGlobals.Achievements.activate(action);
            break;
          default:
            // Quirk gốc: `throw new "..."` gây TypeError lúc chạy — giữ nguyên
            if (GameFlags.ghg6) throw new "unknown type: "() + action.type;
        }
      }
  };
})();

publishRuntime({
  get NotificationType() {
    return NotificationType;
  },
  set NotificationType(value) {
    NotificationType = value;
  },
  get NotificationTypeDisplayString() {
    return NotificationTypeDisplayString;
  },
  set NotificationTypeDisplayString(value) {
    NotificationTypeDisplayString = value;
  },
  get Notification() {
    return Notification;
  },
  set Notification(value) {
    Notification = value;
  },
});

export { NotificationType, NotificationTypeDisplayString, Notification };
