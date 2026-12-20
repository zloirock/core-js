// a loop key that only resembles the helpers' lookup keeps its native read: a fallback other than
// `'@@iterator'` or one unknown here, and the async symbol beside the iterator fallback.
export function otherFallback(r) {
  var k, e = 2;
  for ("undefined" != typeof Symbol && (k = Symbol.iterator); e--;) {
    if (k && r[k]) return r[k];
    k = "iterator";
  }
}
export function asyncSymbol(r) {
  var k, e = 2;
  for ("undefined" != typeof Symbol && (k = Symbol.asyncIterator); e--;) {
    if (k && r[k]) return r[k];
    k = "@@iterator";
  }
}
export function unknownFallback(r, keys) {
  var k, e = 2;
  for ("undefined" != typeof Symbol && (k = Symbol.iterator); e--;) {
    if (k && r[k]) return r[k];
    [k] = keys;
  }
}
