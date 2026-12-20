import "core-js/modules/es.object.to-string";
import "core-js/modules/es.string.repeat";
import "core-js/modules/es.array-buffer.constructor";
import "core-js/modules/es.array-buffer.detached";
import "core-js/modules/es.array-buffer.transfer";
import "core-js/modules/es.array-buffer.transfer-to-fixed-length";
import "core-js/modules/es.array-buffer.species";
import "core-js/modules/es.array-buffer.to-string-tag";
import "core-js/modules/es.number.to-fixed";
// `ArrayBuffer#byteLength` narrows to number, so chained `.at(0)` injects no array/string polyfill.
new ArrayBuffer(8).byteLength.toFixed(2);
new ArrayBuffer(8).byteLength.at(0);