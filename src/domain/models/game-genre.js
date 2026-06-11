/**
 * GameGenre — catalog tĩnh 6 thể loại game (Action, Adventure, RPG,
 * Simulation, Strategy, Casual) + toán trọng số phục vụ review/sales:
 * - getGoldenRatio: tỷ lệ design/tech "chuẩn vàng" của thể loại
 * - getGenreWeighting: tra trọng số từ mảng 6 phần tử (thứ tự như getAll())
 * Khi có thể loại phụ, kết quả trộn theo tỷ lệ 2 phần chính : 1 phần phụ.
 */
"use strict";
var GameGenre = {
  Action: { id: "Action", name: "Action".localize("genre") },
  Adventure: { id: "Adventure", name: "Adventure".localize("genre") },
  RPG: { id: "RPG", name: "RPG".localize("genre") },
  Simulation: { id: "Simulation", name: "Simulation".localize("genre") },
  Strategy: { id: "Strategy", name: "Strategy".localize("genre") },
  Casual: { id: "Casual", name: "Casual".localize("genre") },
  getAll: function() { return [this.Action, this.Adventure, this.RPG, this.Simulation, this.Strategy, this.Casual] },
  // Tỷ lệ design/tech lý tưởng của thể loại; >1 nghiêng design, <1 nghiêng tech
  getGoldenRatio: function(genre, secondGenre) {
    if (secondGenre) return (2 * GameGenre.getGoldenRatio(genre) +
      GameGenre.getGoldenRatio(secondGenre)) / 3;
    if (genre === GameGenre.Action) return 1.8;
    if (genre === GameGenre.Adventure) return 0.4;
    if (genre === GameGenre.RPG) return 0.6;
    if (genre === GameGenre.Simulation) return 1.6;
    if (genre === GameGenre.Strategy) return 1.4;
    if (genre === GameGenre.Casual) return 0.5;
    throw "unknown genre: " + genre;
  },
  // Tra trọng số của thể loại trong mảng weightings (6 phần tử, thứ tự getAll()).
  // Không có weightings → trung tính (1). Có thể loại phụ → trộn 2 chính + 1 phụ.
  getGenreWeighting: function(weightings, genre, secondGenre) {
    if (void 0 === weightings) return 1;
    if (secondGenre) return (GameGenre.getGenreWeighting(weightings, secondGenre) + 2 * GameGenre.getGenreWeighting(weightings, genre)) / 3;
    if (genre === GameGenre.Action) return weightings[0];
    if (genre === GameGenre.Adventure) return weightings[1];
    if (genre === GameGenre.RPG) return weightings[2];
    if (genre === GameGenre.Simulation) return weightings[3];
    if (genre === GameGenre.Strategy) return weightings[4];
    if (genre === GameGenre.Casual) return weightings[5];
    throw "unknown genre: " + genre;
  },
  // Vị trí của thể loại trong danh sách getAll() (so theo id)
  getIndexOf: function(genre) { var found = GameGenre.getAll().first(function(candidate) { return candidate.id == genre.id }); return GameGenre.getAll().indexOf(found) }
};
