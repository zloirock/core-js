import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.math.trunc";
import "core-js/modules/es.string.from-code-point";
import "core-js/modules/es.string.iterator";
import "core-js/modules/es.string.raw";
import "core-js/modules/web.dom-collections.iterator";
// Destructuring arrays returned by calls can read String or Math statics after a slot write, truncation or
// handoff.
// Usage-global loads their dependencies while retaining the patterns.
const make = () => [String, 0];
const written = make();
written[0] = {};
const [{
  fromCodePoint: viaWritten
} = {}] = written;
const truncated = make();
truncated.length = 0;
const [{
  raw: viaTruncated
} = {}] = truncated;
const handOut = () => [Math, 0];
const handed = handOut();
hand(handed);
const [{
  trunc: viaHanded
} = {}] = handed;
const kept = () => [Array, 0];
const [{
  of: viaKept
} = {}] = kept();
export { viaWritten, viaTruncated, viaHanded, viaKept };