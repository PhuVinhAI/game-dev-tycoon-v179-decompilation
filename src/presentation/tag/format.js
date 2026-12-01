function tmCommas(value) {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function tmPrettyCash(value) {
  const isNegative = value < 0;
  return (isNegative ? "-" : "") + "$" + tmCommas(Math.abs(value));
}

export function tmPrettyCashHtml(value, invertColors) {
  let isNegative = value < 0;
  if (invertColors) {
    isNegative = !isNegative;
  }
  return (isNegative ? '<span class="red">' : '<span class="green">') + tmPrettyCash(value) + "</span>";
}

export function tmPrettyDelta(value) {
  if (value == 0) {
    return "0";
  }
  return (value < 0 ? "-" : "+") + tmCommas(Math.abs(value));
}

export function tmPrettyDeltaHtml(value, invertColors) {
  if (value == 0) {
    return "<span>0</span>";
  }
  let isNegative = value < 0;
  if (invertColors) {
    isNegative = !isNegative;
  }
  return (
    (isNegative ? '<span class="red">' : '<span class="green">') + tmPrettyDelta(value) + "</span>"
  );
}

export function htmlSmallDec(value, decimals) {
  const text = Math.roundToDecimals(value, decimals).toString();
  const dotIndex = text.indexOf(".");
  if (dotIndex != -1) {
    return (
      '<span class="tm-dec-big">' +
      text.substr(0, dotIndex + 1) +
      '</span><span class="tm-dec-small">' +
      text.substr(dotIndex + 1) +
      "</span>"
    );
  }
  return text;
}
