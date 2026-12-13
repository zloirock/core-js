import _Symbol$asyncIterator from "@core-js/pure/actual/symbol/async-iterator";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// a loop key that only resembles the helpers' lookup keeps its native read: a fallback other than
// `'@@iterator'` or one unknown here, and the async symbol beside the iterator fallback.
export function otherFallback(r) {
  var k,
    e = 2;
  for (k = _Symbol$iterator; e--;) {
    if (k && r[k]) return r[k];
    k = "iterator";
  }
}
export function asyncSymbol(r) {
  var k,
    e = 2;
  for (k = _Symbol$asyncIterator; e--;) {
    if (k && r[k]) return r[k];
    k = "@@iterator";
  }
}
export function unknownFallback(r, keys) {
  var k,
    e = 2;
  for (k = _Symbol$iterator; e--;) {
    if (k && r[k]) return r[k];
    [k] = keys;
  }
}