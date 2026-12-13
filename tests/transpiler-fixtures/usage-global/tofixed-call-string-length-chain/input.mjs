// `String#length` narrows to number, so chained `.at(0)` injects no array/string polyfill.
"hello".length.toFixed(2);
"hello".length.at(0);
