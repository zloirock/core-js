import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _Object$getOwnPropertyDescriptor from "@core-js/pure/actual/object/get-own-property-descriptor";
// Independent instance reads across sibling parameter patterns retain their method getter order
// after positional capture while still narrowing the array literals to `_atMaybeArray` / `_flatMaybeArray`.
import { restoreProperty } from '../../../helpers/restore-property.cjs';
const priorAt = _Object$getOwnPropertyDescriptor(Array.prototype, 'at');
const priorFlat = _Object$getOwnPropertyDescriptor(Array.prototype, 'flat');
const events = [];
function ownAt() {
  return 'at';
}
function ownFlat() {
  return 'flat';
}
restoreProperty(Array.prototype, 'at', {
  configurable: true,
  get() {
    _pushMaybeArray(events).call(events, 'at');
    return ownAt;
  }
});
restoreProperty(Array.prototype, 'flat', {
  configurable: true,
  get() {
    _pushMaybeArray(events).call(events, 'flat');
    return ownFlat;
  }
});
export let result;
try {
  result = (_ref => {
    let [_ref2, _ref3] = _ref;
    let at = _atMaybeArray(_ref2);
    let flat = _flatMaybeArray(_ref3);
    return [at, flat];
  })([[1], [[2]]]);
} finally {
  restoreProperty(Array.prototype, 'at', priorAt);
  restoreProperty(Array.prototype, 'flat', priorFlat);
}