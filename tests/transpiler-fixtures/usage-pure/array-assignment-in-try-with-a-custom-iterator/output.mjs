import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Object$values from "@core-js/pure/actual/object/values";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// The iterator can supply a different object from the stored element.
// A completed assignment does not establish the realm as the receiver.
export function read() {
  var _ref;
  const custom = {
    Object: {
      values() {
        return [99];
      }
    }
  };
  Array.prototype[_Symbol$iterator] = function* () {
    yield custom;
  };
  let g = {
    Object: {
      values() {
        return [88];
      }
    }
  };
  try {
    [g] = [_globalThis];
  } finally {}
  return (_ref = g.Object, _ref === Object ? _Object$values({
    a: 1
  }) : _values(_ref).call(_ref, {
    a: 1
  }))[0];
}