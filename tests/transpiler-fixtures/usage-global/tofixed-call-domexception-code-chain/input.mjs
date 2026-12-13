// `DOMException#code` narrows to number, so chained `.at(0)` injects no array/string polyfill.
new DOMException('x').code.toFixed(2);
new DOMException('x').code.at(0);
