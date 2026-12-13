import "core-js/modules/es.object.to-string";
import "core-js/modules/es.string.repeat";
import "core-js/modules/es.array-buffer.constructor";
import "core-js/modules/es.array-buffer.detached";
import "core-js/modules/es.array-buffer.transfer";
import "core-js/modules/es.array-buffer.transfer-to-fixed-length";
import "core-js/modules/es.array-buffer.species";
import "core-js/modules/es.array-buffer.to-string-tag";
import "core-js/modules/es.number.to-fixed";
// `ArrayBuffer#slice().byteLength` narrows to number: direct `.toFixed(2)` injects `es.number.to-fixed` and `.at(0)` injects no array/string polyfill.
new ArrayBuffer(8).slice(0, 4).byteLength.toFixed(2);
new ArrayBuffer(8).slice(0, 4).byteLength.at(0);