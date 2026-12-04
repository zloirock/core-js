import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// A computed Symbol.iterator key beside rest keeps the quoted from property in the native array-element
// pattern. The iterator key still needs its ponyfill.
const [{
  'from': f,
  [_Symbol$iterator]: it,
  ...r
}] = [Array];
f([1]);
it;
r;