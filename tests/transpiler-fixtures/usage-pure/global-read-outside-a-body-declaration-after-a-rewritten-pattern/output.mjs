import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
import _JSON$parse from "@core-js/pure/actual/json/parse";
import _Object$entries from "@core-js/pure/actual/object/entries";
// The build must complete: closures in a parameter default and in a computed key start a declaration
// with a static pattern that pure rewrites, then read a global that the function body shadows. The body
// does not cover those places: all three reads take the polyfill.
function inDefault(a = (() => {
  const parse = _JSON$parse;
  const r = _Array$from([1]);
  return [parse('1'), r];
})()) {
  var Array = {
    from: () => 99
  };
  return [a, Array];
}
function inNestedClosure(a = (() => {
  const parse = _JSON$parse;
  const keep = (k, v) => _Array$of(v);
  const run = (text, custom?) => {
    const pick = custom || keep;
    return pick.call({}, '', parse(text));
  };
  return run('1');
})()) {
  var Array = {
    of: () => 99
  };
  return a;
}
class X {
  [(() => {
    const parse = _JSON$parse;
    const r = _Object$entries({
      a: 1
    });
    return r[0][0];
  })()]() {
    enum Object {
      A
    }
  }
}
console.log(inDefault(), inNestedClosure(), 'a' in X.prototype);