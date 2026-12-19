// `Number.EPSILON` narrows to number, so chained `.at(0)` injects no array/string polyfill.
Number.EPSILON.toFixed(20);
Number.EPSILON.at(0);
