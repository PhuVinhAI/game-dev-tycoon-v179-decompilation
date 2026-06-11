/**
 * Context menu (chuột phải lên nhân vật/đồ vật) — dựng menu động từ danh sách
 * item { label, icon?, action }, hiện cạnh vị trí click (kẹp trong màn hình),
 * animate từng item theo kiểu xếp tầng. Icon SVG nội bộ được inline hóa
 * để CSS tô màu được.
 */
(function() {
  var openMenu;
  UI.isMenuOpen = function() { return void 0 != openMenu };
  // items: mảng lựa chọn; position: {x,y}; options.position == "rightStack" → menu mở sang phải
  UI.showContextMenu = function(items, position, options) { if (items && 0 != items.length) { openMenu && UI.closeContextMenu(openMenu); var menu = $("<div id='contextMenu'></div>");
      buildMenuItems(menu, items);
      var body = $("body");
      menu.hide();
      body.append(menu); var menuWidth = menu.width(),
        menuHeight = menu.height(),
        left = position.x - menuWidth / 4,
        top = position.y - menuHeight - 5;
      options && "rightStack" == options.position && (left = position.x + 25, top = position.y - 10);
      left = left.clamp(0, body.width() - menuWidth);
      top = top.clamp(0, body.height() - menuHeight);
      menu.css({ position: "absolute", left: left, top: top });
      menu.show();
      animateMenuItems(menu, !0) } };
  // Clone template cho từng item, gắn icon + action (click nào cũng đóng menu trước)
  var buildMenuItems = function(menu, items) {
      for (var template = $("#contextMenuItemTemplate"), i = 0; i < items.length; i++) {
        var item =
          items[i],
          element = template.clone();
        element.removeAttr("id");
        element.find(".label").text(item.label);
        item.icon ? (element.find(".icon").attr("src", item.icon), item.iconStyleClass && element.find(".icon").addClass(item.iconStyleClass), item.icon.startsWith("./images/context menu icons") && inlineSvg(element.find(".icon"))) : element.find(".icon").attr("display", "hidden");
        (function(menuItem) { element.clickExclOnce(function() { UI.closeContextMenu(menu);
            menuItem.action() }) })(item);
        menu.append(element)
      }
    },
    // Thay thẻ <img> bằng nội dung SVG thật (giữ id/class) để style được bằng CSS
    inlineSvg = function(imgElement, unused) {
      var elementId = imgElement.attr("id"),
        cssClass = imgElement.attr("class"),
        svgUrl = imgElement.attr("src");
      jQuery.get(svgUrl, function(svg) {
        svg = jQuery(svg).find("svg");
        "undefined" !==
        typeof elementId && (svg = svg.attr("id", elementId));
        "undefined" !== typeof cssClass && (svg = svg.attr("class", cssClass + " replaced-svg"));
        svg = svg.removeAttr("xmlns:a");
        imgElement.replaceWith(svg)
      }, "xml")
    },
    // Animate các item hiện/ẩn lần lượt (ẩn thì đảo thứ tự); xong gọi onDone
    animateMenuItems = function(menu, isShowing, onDone) { var children = $.makeArray(menu.children());
      isShowing || children.reverse(); for (var i = 0; i < children.length; i++)(function(child) { menu.delay(100).queue(function() { isShowing ? child.removeClass("hideState").addClass("showState") : child.removeClass("showState").addClass("hideState");
          $(this).dequeue() }) })($(children[i]));
      onDone && menu.delay(600).queue(function() { onDone();
        $(this).dequeue() });
      isShowing && (openMenu = menu) };
  UI.closeContextMenu = function(menu,
    unused) { menu || (menu = openMenu);
    openMenu === menu && (openMenu = null);
    menu && animateMenuItems(menu, !1, function() { menu.remove() }) }
})();
