import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// `RegExp#lastIndex` narrows to number, so chained `.at(0)` injects no array/string polyfill.
/x/g.lastIndex.toFixed(2);
/x/g.lastIndex.at(0);