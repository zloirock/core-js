import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.own-keys";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
import "core-js/modules/es.string.from-code-point";
import "core-js/modules/es.string.to-well-formed";
import "core-js/modules/web.url-search-params.constructor";
// `URLSearchParams#size` narrows to number, so chained `.at(0)` injects no array/string polyfill.
new URLSearchParams('a=1').size.toFixed(2);
new URLSearchParams('a=1').size.at(0);