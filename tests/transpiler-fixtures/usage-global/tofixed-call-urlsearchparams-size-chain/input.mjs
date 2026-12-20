// `URLSearchParams#size` narrows to number, so chained `.at(0)` injects no array/string polyfill.
new URLSearchParams('a=1').size.toFixed(2);
new URLSearchParams('a=1').size.at(0);
