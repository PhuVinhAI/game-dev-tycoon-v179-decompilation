/**
 * SupportPacks — gói ủng hộ (in-app purchase) CHỈ trên Windows 8 Store.
 * getPacks: lấy danh sách sản phẩm (có cache). hasBought: đã mua chưa.
 * buy: mua + mở achievement "supporter2"; lỗi thì hiện MessageDialog của Windows.
 * GameManager.ghg3() = CurrentApp của Windows Store (tên obfuscate gốc — giữ nguyên).
 */
var SupportPacks = {};
(function() {
  var packs = SupportPacks,
    cachedListing;
  // Lấy listing sản phẩm từ Windows Store, cache cho các lần gọi sau
  packs.getPacks = function(callback) { if (!PlatformShim.ISWIN8 || "undefined" == typeof Windows) { callback && callback({ productListings: {} }); return } cachedListing ? callback(cachedListing) : GameManager.ghg3().loadListingInformationAsync().done(function(listing) { cachedListing = listing;
      callback(cachedListing) }, function(error) {}) };
  // Người chơi đã sở hữu gói này chưa (tra theo productId)
  packs.hasBought = function(productId) { return PlatformShim.ISWIN8 && "undefined" != typeof Windows ? GameManager.ghg3().licenseInformation.productLicenses.lookup(productId) : !1 };
  // Mua gói: thành công → log + achievement; thất bại → dialog lỗi của Windows
  packs.buy = function(productId, onPurchased) {
    if (!PlatformShim.ISWIN8 || "undefined" == typeof Windows) return;
    GameManager.ghg3().requestProductPurchaseAsync(productId, !0).done(function(purchaseResult) {
      purchaseResult && (packs.hasBought(productId) ? (ghg4.ghg5("feature purchased", { id: productId }), Achievements.activate(Achievements.supporter2), GameManager.checkAchievements(), onPurchased && onPurchased()) : (ghg4.ghg5("feature purchase unsuccessful"),
        Windows.UI.Popups.MessageDialog("It seems that something went wrong when purchasing this feature pack.\nPlease close the app and try again later.\n If the issue persists please contact\n\nsupport@greenheartgames.com", "purchase not validated").showAsync()))
    }, function(error) { Windows.UI.Popups.MessageDialog("It seems that something went wrong when trying to purchase this feature pack.\nPlease close the app and try again later.\n If the issue persists please contact\n\nsupport@greenheartgames.com", "Store Error").showAsync() })
  }
})();
