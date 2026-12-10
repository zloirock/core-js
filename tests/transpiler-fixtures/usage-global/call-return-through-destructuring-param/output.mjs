import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Callees with destructuring or rest parameters prove their return value across direct and `.call`
// invocations; `of`, `fromAsync`, and `fromEntries` keep all three rows unmasked by array-pattern syntax.
const viaObject = ({
  p
}) => Array;
const viaArray = ([q]) => Array;
const viaRest = (...r) => Object;
const {
  of: first
} = viaObject({});
const {
  fromAsync: second
} = viaArray.call(null, []);
const {
  fromEntries: third
} = viaRest(1);
export { first, second, third };