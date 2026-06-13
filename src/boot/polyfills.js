/**
 * boot/polyfills.js — Mở rộng prototype (Number/String/Array/Math/Date) + helper jQuery
 * dùng chung cho toàn bộ game. Tách từ monolith (Phase 2).
 *
 * Lưu ý quan trọng:
 * - Array.pickRandom/shuffle ưu tiên RNG của company (deterministic theo seed của save) —
 *   thay đổi sẽ làm lệch kết quả mô phỏng.
 * - Các quirk gốc (tái sử dụng biến, giá trị trả về bất thường…) được giữ nguyên, xem comment tại chỗ.
 */
(function () {
  // Polyfill Number.toLocaleString về dạng "1,000.00" cho môi trường thiếu locale.
  // Quirk gốc: IIFE nhận hàm toLocaleString cũ làm tham số nhưng không hề dùng.
  (function (originalToLocaleString) {
    var decimalSeparator = (0.12).toLocaleString().charAt(1),
      thousandsSeparator = '.' === decimalSeparator ? ',' : '.';
    if ('1,000.00' !== (1000).toLocaleString()) {
      Number.prototype.toLocaleString = function () {
        // Quirk gốc: `value` được khai báo var 2 lần (số tuyệt đối -> chuỗi đã format)
        var value = Math.abs(this),
          decimals = value.toFixed(2).slice(-2),
          value =
            value.toFixed(2).slice(0, -3).replace(/(?=(?!^)(?:\d{3})+(?!\d))/g, thousandsSeparator) + decimalSeparator + decimals;
        return 0 > this ? '-' + value : value;
      };
    }
  })(Number.prototype.toLocaleString);

  // "Hello {0}".format(x) — thay {n} bằng đối số thứ n (giữ nguyên nếu thiếu đối số).
  String.prototype.format = function () {
    var args = arguments;
    return this.replace(/{(\d+)}/g, function (match, index) {
      return 'undefined' != typeof args[index] ? args[index] : match;
    });
  };

  // Log chuỗi ra console khi bật cờ debug (ghg6 — tên nội bộ TechTycoon, giữ nguyên).
  String.prototype.log = function () {
    GameFlags.ghg6 && console.log(this);
  };

  String.prototype.replaceAll = function (search, replacement) {
    return this.split(search).join(replacement);
  };

  if ('function' != typeof String.prototype.startsWith) {
    String.prototype.startsWith = function (prefix) {
      return this.slice(0, prefix.length) == prefix;
    };
  }

  // Kẹp số trong khoảng [min, max].
  Number.prototype.clamp = function (min, max) {
    return Math.min(Math.max(this, min), max);
  };

  // indexOf dùng so sánh lỏng (==) thay vì (===).
  Array.prototype.weakIndexOf = function (value) {
    for (var i = 0; i < this.length; i++) if (this[i] == value) return i;
    return -1;
  };

  // Chọn ngẫu nhiên 1 phần tử. Không truyền nguồn random thì ưu tiên RNG của company
  // (deterministic theo seed), có thể truyền MersenneTwister; fallback Math.random().
  Array.prototype.pickRandom = function (randomSource) {
    // Tái sử dụng biến (quirk gốc): sau phép gán, randomSource giữ giá trị roll [0,1).
    randomSource =
      !randomSource && GameManager.company
        ? GameManager.company.getRandom()
        : randomSource
          ? randomSource.random()
          : Math.random();
    return this[Math.min(this.length - 1, Math.floor(randomSource * this.length))];
  };

  // Xáo trộn mảng (trả về mảng mới), rút từng index bằng pickRandom nên cùng tính chất RNG.
  Array.prototype.shuffle = function (randomSource) {
    if (1 >= this.length) return this.slice();
    for (var indices = [], i = 0; i < this.length; i++) indices.push(i);
    for (var result = [], i = 0; i < this.length; i++) {
      var pickedIndex = indices.pickRandom(randomSource);
      indices.remove(pickedIndex);
      result.push(this[pickedIndex]);
    }
    return result;
  };

  Array.prototype.insertAt = function (index, item) {
    this.splice(index, 0, item);
  };

  // Phần tử đứng trước vị trí index (null nếu ra ngoài mảng).
  Array.prototype.getPrevious = function (index) {
    index -= 1;
    return 0 > index || index >= this.length ? null : this[index];
  };

  // Phần tử đầu tiên (thoả predicate nếu có); không có trả về null.
  Array.prototype.first = function (predicate) {
    if (!predicate) return 0 < this.length ? this[0] : null;
    for (var i = 0; i < this.length; i++) {
      var item = this[i];
      if (predicate(item)) return item;
    }
    return null;
  };

  // Phần tử cuối cùng (thoả predicate nếu có); không có trả về null.
  Array.prototype.last = function (predicate) {
    if (!predicate) return 0 < this.length ? this[this.length - 1] : null;
    for (var i = this.length - 1; 0 <= i; i--) {
      var item = this[i];
      if (predicate(item)) return item;
    }
    return null;
  };

  // Đếm số phần tử (thoả predicate nếu có).
  Array.prototype.count = function (predicate) {
    return predicate ? this.filter(predicate).length : this.length;
  };

  // Trung bình cộng (qua selector nếu có); mảng rỗng trả về 0.
  Array.prototype.average = function (selector) {
    return 0 >= this.length ? 0 : this.sum(selector) / this.length;
  };

  // Giá trị lớn nhất (qua selector nếu có); mảng rỗng trả về NaN.
  Array.prototype.max = function (selector) {
    for (var best = NaN, i = 0; i < this.length; i++) {
      var value = selector ? selector(this[i]) : this[i];
      if (isNaN(best) || value > best) best = value;
    }
    return best;
  };

  // Giá trị nhỏ nhất (qua selector nếu có); mảng rỗng trả về NaN.
  Array.prototype.min = function (selector) {
    for (var best = NaN, i = 0; i < this.length; i++) {
      var value = selector ? selector(this[i]) : this[i];
      if (isNaN(best) || value < best) best = value;
    }
    return best;
  };

  // Tổng (qua selector nếu có).
  Array.prototype.sum = function (selector) {
    for (var total = 0, i = 0; i < this.length; i++) {
      var value = selector ? selector(this[i]) : this[i];
      total = total + value;
    }
    return total;
  };

  // Các phần tử KHÔNG nằm trong mảng excluded.
  Array.prototype.except = function (excluded) {
    return this.filter(function (item) {
      return -1 === excluded.indexOf(item);
    });
  };

  // Bỏ qua `count` phần tử đầu tiên.
  Array.prototype.skip = function (count) {
    return this.length < count ? [] : this.slice(count, this.length);
  };

  Array.prototype.addRange = function (items) {
    this.addRangeAt(this.length, items);
  };

  // Chèn cả mảng items vào vị trí index (mutate mảng gốc).
  Array.prototype.addRangeAt = function (index, items) {
    if (items && 0 != items.length) {
      void 0 === index && (index = this.length);
      for (var i = items.length - 1; 0 <= i; i--) this.splice(index, 0, items[i]);
    }
  };

  // Xoá 1 phần tử. Quirk gốc: trả về `this` khi KHÔNG tìm thấy, undefined khi xoá thành công.
  Array.prototype.remove = function (item) {
    item = this.indexOf(item); // tái sử dụng biến (quirk gốc): item -> index
    if (0 > item) return this;
    this.splice(item, 1);
  };

  // Gom nhóm theo key rồi TRẢ VỀ MẢNG PHẲNG sắp các phần tử cùng nhóm liền nhau
  // (không trả về cấu trúc nhóm như tên gợi ý — quirk gốc).
  Array.prototype.groupBy = function (keySelector) {
    if (!keySelector) return this;
    for (var keys = [], groups = {}, i = 0; i < this.length; i++) {
      var item = this[i],
        key = keySelector(item);
      -1 === keys.indexOf(key) && (keys.push(key), (groups[keys.indexOf(key)] = []));
      groups[keys.indexOf(key)].push(item);
    }
    keySelector = []; // tái sử dụng biến tham số làm mảng kết quả (quirk gốc)
    for (i = 0; i < keys.length; i++) keySelector.addRange(groups[i]);
    return keySelector;
  };

  // Trả về -1 hoặc 1 ngẫu nhiên (ưu tiên RNG của company để giữ tính deterministic).
  Math.randomSign = function () {
    return GameManager.company
      ? 0 === Math.floor(2 * GameManager.company.getRandom())
        ? -1
        : 1
      : 0 === Math.floor(2 * Math.random())
        ? -1
        : 1;
  };

  MersenneTwister.prototype.randomSign = function () {
    return 0 === Math.floor(2 * this.random()) ? -1 : 1;
  };

  // Làm tròn đến `decimals` chữ số thập phân.
  Math.roundToDecimals = function (value, decimals) {
    return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
  };

  // Ghi đè chuỗi tại vị trí index bằng replacement (độ dài đoạn bị thay = độ dài replacement).
  String.prototype.replaceAt = function (index, replacement) {
    return this.substr(0, index) + replacement + this.substr(index + replacement.length);
  };

  // Thêm/bỏ class "active" theo trạng thái nhấn chuột — hiệu ứng bấm nút.
  jQuery.fn.extend({
    enableActiveClassOnClick: function () {
      return $(this).on('mousedown mouseup mouseleave', function (event) {
        $(this).toggleClass('active', 'mousedown' === event.type);
      });
    },
  });

  // Chặn hành vi kéo-thả mặc định của trình duyệt trên phần tử.
  jQuery.fn.extend({
    disableDrag: function () {
      return $(this).on('dragstart', function (event) {
        event.preventDefault();
      });
    },
  });

  // Gắn handler click "độc quyền": gỡ mọi handler click cũ trước khi gắn mới.
  jQuery.fn.extend({
    clickExcl: function (handler) {
      return $(this).enableActiveClassOnClick().unbind('click').click(handler);
    },
  });

  // Như clickExcl nhưng handler chỉ chạy 1 lần.
  jQuery.fn.extend({
    clickExclOnce: function (handler) {
      return $(this).enableActiveClassOnClick().unbind('click').one('click', handler);
    },
  });

  // Gắn handler chuột phải (contextmenu) chạy 1 lần, gỡ handler cũ.
  jQuery.fn.extend({
    contextMenuExclOnce: function (handler) {
      return $(this).unbind('contextmenu').one('contextmenu', handler);
    },
  });

  // Polyfill Date.toISOString cho môi trường cũ.
  if (!Date.prototype.toISOString) {
    Date.prototype.toISOString = function () {
      function pad(n) {
        return 10 > n ? '0' + n : n;
      }
      return (
        this.getUTCFullYear() +
        '-' +
        pad(this.getUTCMonth() + 1) +
        '-' +
        pad(this.getUTCDate()) +
        'T' +
        pad(this.getUTCHours()) +
        ':' +
        pad(this.getUTCMinutes()) +
        ':' +
        pad(this.getUTCSeconds()) +
        'Z'
      );
    };
  }
})();
