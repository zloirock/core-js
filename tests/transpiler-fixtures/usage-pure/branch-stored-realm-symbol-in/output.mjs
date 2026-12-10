import _globalThis from "@core-js/pure/actual/global-this";
import _isIterable from "@core-js/pure/actual/is-iterable";
import _self from "@core-js/pure/actual/self";
import _Symbol from "@core-js/pure/actual/symbol";
// The realm-guarded well-known symbol `in` test beyond its base form (`conditional-realm-symbol-members`):
// two written realm proxies share one identity branch, and a custom arm keeps its own test.
export function readEither(flag, value) {
  let realm;
  if (flag) realm = _globalThis;else realm = _self;
  return realm === _globalThis ? _isIterable(value) : realm.Symbol.iterator in value;
}
export function readCustom(flag, value) {
  let realm;
  if (flag) realm = _globalThis;else realm = {
    Symbol: {
      iterator: 'k'
    }
  };
  return realm === _globalThis ? _isIterable(value) : realm.Symbol.iterator in value;
}
// Both bare identifiers and pure member operands (`box.value`) use the `_isIterable` call guard
// per branch, while a non-iterator symbol (`Symbol.asyncIterator`) keeps the guarded member route.
export function readMember(flag, box) {
  if (flag) {
    var realm = _globalThis;
  }
  return realm === _globalThis ? _isIterable(box.value) : realm.Symbol.iterator in box.value;
}
export function readAsync(flag, value) {
  if (flag) {
    var realm = _globalThis;
  }
  return (realm === _globalThis ? _Symbol : realm.Symbol).asyncIterator in value;
}