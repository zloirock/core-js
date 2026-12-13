// `globalThis.NaN` narrows to number, so chained `.at(0)` injects no array/string polyfill.
globalThis.NaN.toFixed(2);
globalThis.NaN.at(0);
