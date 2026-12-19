// `Int8Array#length` narrows to number, so chained `.at(0)` injects no array/string polyfill.
new Int8Array(3).length.toFixed(2);
new Int8Array(3).length.at(0);
