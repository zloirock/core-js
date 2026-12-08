import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _copyWithinMaybeArray from "@core-js/pure/actual/array/instance/copy-within";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _flatMapMaybeArray from "@core-js/pure/actual/array/instance/flat-map";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _globalThis from "@core-js/pure/actual/global-this";
var _ref;
// Nested instance claims in assignment patterns drop the host when fully consumed.
// A sibling keeps the host, a rest stays native, an array wrapper keeps an elided
// literal residual and reads the realm prototype directly, and a computed key stays live.
declare const userNs: {
  Array: {
    prototype: number[];
  };
};
let dropped, kept, sibling, wrapped, computed, other, z;
dropped = _copyWithinMaybeArray(_globalThis.Array.prototype);
kept = _flatMaybeArray(userNs.Array.prototype);
// @ts-expect-error a realm member the lib does not declare stands for any global the user adds
sibling = _atMaybeArray(_globalThis.Array.prototype);
({
  z
} = _globalThis);
let rest;
({
  Array: {
    prototype: {
      fill: other
    }
  },
  ...rest
} = _globalThis);
[,] = [_globalThis];
wrapped = _flatMapMaybeArray(_globalThis.Array.prototype);
({
  Array: {
    prototype: _ref
  }
} = _globalThis);
null == _ref ? _ref[""] : (effect(), computed = _includesMaybeArray(_ref));
export { dropped, kept, sibling, other, rest, wrapped, computed, z };