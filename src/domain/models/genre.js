/**
 * Genre — model thể loại dạng instance (chỉ bọc một cái tên).
 * Khác với GameGenre (catalog tĩnh 6 thể loại): Genre được tạo động
 * và nằm trong dữ liệu save (property `name` là format save — không đổi).
 */
"use strict";
import { publishRuntime } from "../../runtime/compatibility.js";

let Genre = function (name) {
  this.name = name;
};
(function () {
  // Khôi phục instance từ dữ liệu save
  Genre.load = function (data) {
    return new Genre(data.name);
  };
  // Xuất instance ra object thuần để serialize
  Genre.prototype.save = function () {
    const data = {};
    data.name = this.name;
    return data;
  };
})();

publishRuntime({
  get Genre() {
    return Genre;
  },
  set Genre(value) {
    Genre = value;
  },
});

export { Genre };
