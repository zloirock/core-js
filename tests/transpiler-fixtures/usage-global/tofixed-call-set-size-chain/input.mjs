// `Set#size` narrows to number, so chained `.at(0)` injects no array/string polyfill.
new Set([1, 2]).size.toFixed(2);
new Set([1, 2]).size.at(0);
