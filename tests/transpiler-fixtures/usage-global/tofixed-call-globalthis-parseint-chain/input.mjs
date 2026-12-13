// `globalThis.parseInt()` narrows to number, so chained `.at(0)` injects no array/string polyfill.
globalThis.parseInt("42").toFixed(2);
globalThis.parseInt("42").at(0);
