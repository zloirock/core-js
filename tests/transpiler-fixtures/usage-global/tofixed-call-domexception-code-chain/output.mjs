import "core-js/modules/es.object.to-string";
import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
import "core-js/modules/web.dom-exception.constructor";
import "core-js/modules/web.dom-exception.to-string-tag";
// `DOMException#code` narrows to number, so chained `.at(0)` injects no array/string polyfill.
new DOMException('x').code.toFixed(2);
new DOMException('x').code.at(0);