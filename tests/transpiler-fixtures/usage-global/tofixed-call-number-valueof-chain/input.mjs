// `Number#valueOf()` narrows to number, so chained `.at(0)` injects no array/string polyfill.
(42).valueOf().toFixed(2);
(42).valueOf().at(0);
