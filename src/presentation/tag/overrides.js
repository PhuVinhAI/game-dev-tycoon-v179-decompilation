import { MOD_DIR } from "./state.js";

export function installOverrides() {
  Knowledge.getAudienceHintHtml = function (audienceWeights, showLabels) {
    let html =
      '<div class="tm-audience-hint-wrapper' +
      (showLabels ? "" : " tm-audience-hint-wrapper-condensed") +
      '">';
    if (!audienceWeights || audienceWeights.sum() === 0) {
      return "";
    }

    function buildAudienceHint(ratingId, weight) {
      if (!weight || weight == 0) {
        return "";
      }
      const adjustment = Knowledge.getFactorAdj(weight);
      return (
        '<div class="tm-audience-hint tm-audience-hint-' +
        ratingId +
        '"><div class="tm-audience-hint-label ' +
        (adjustment.startsWith("+") ? "green" : "red") +
        '">' +
        adjustment +
        '</div><img class="tm-audience-hint-rating" src="' +
        (MOD_DIR + "Img/Ratings/" + ratingId + ".png") +
        '" /></div>'
      );
    }

    html += buildAudienceHint("young", audienceWeights[0]);
    html += buildAudienceHint("everyone", audienceWeights[1]);
    html += buildAudienceHint("mature", audienceWeights[2]);
    return html + "</div>";
  };

  Knowledge.getPlatformGenreHintHtml = function (company, platform) {
    let html = "";

    function formatGenreHint(genre, weight) {
      if (!weight || weight == 0) {
        return "";
      }
      const adjustment = Knowledge.getFactorAdj(weight);
      const colorClass = adjustment.startsWith("+") ? "green" : "red";
      return ' <span>{0}</span> <span class="{1}">{2}</span>'.format(
        genre.name,
        colorClass,
        "{0}".format(adjustment)
      );
    }

    const genres = General.getAvailableGenres(company);
    const genreWeights = Knowledge.getPlatformGenreWeightingKnowledge(company, platform);
    if (!genreWeights || genreWeights.sum() === 0) {
      return html + " <span>{0}</span>".format("Unknown".localize());
    }

    for (let genreIndex = 0; genreIndex < genres.length; genreIndex++) {
      html += formatGenreHint(genres[genreIndex], genreWeights[genreIndex]);
    }

    return html;
  };

  const baseTypewrite = jQuery.fn.typewrite;
  jQuery.fn.typewrite = function () {
    if (TechTycoon.getDataStore("TAGMod").settings["insta-typewriter"]) {
      arguments[0].delay = 0;
    }
    return baseTypewrite.apply(this, arguments);
  };
}
