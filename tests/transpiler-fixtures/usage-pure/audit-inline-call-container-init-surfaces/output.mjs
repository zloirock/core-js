import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// pure substitutes what it resolves, so the boundary of the inline-call container peel is observable
// here: a container bound by a zero-arg call reads like a literal container, while async / generator
// calls and `new` construction are not peeled by the inline-call pass and leave the read native.
const wrap = (() => ({
  realm: _globalThis
}))();
export const resolved = _Array$from([1]);

// async and generator bodies do not evaluate synchronously to the literal; `new` is also not peeled
const asyncWrap = (async () => ({
  realm: _globalThis
}))();
export const viaAsync = asyncWrap.realm.Array.from([2]);
const genWrap = function* () {
  return {
    realm: _globalThis
  };
}();
export const viaGenerator = genWrap.realm.Array.from([3]);
const newWrap = new function () {
  return {
    realm: _globalThis
  };
}();
export const viaNew = newWrap.realm.Array.from([4]);

// a parameter the body only PLACES IN A SLOT is the argument that slot holds: the call yields the
// literal, the binding holds it, and the read through the slot lands on what the call passed there
const paramWrap = (x => ({
  realm: x
}))(_globalThis);
export const viaParam = _Array$from([5]);