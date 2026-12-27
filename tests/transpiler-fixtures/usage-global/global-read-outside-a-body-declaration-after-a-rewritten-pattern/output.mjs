import "core-js/modules/es.object.entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.iterator";
// A name declared in a function body does not cover the parameter list, and one declared in a method body
// does not cover the computed key. Each closure below stands in such a place and reads a global the body
// shadows after a static pattern: each of the three reads loads its own module.
function inDefault(a = (() => {
  const {
      parse
    } = JSON,
    r = Array.from([1]);
  return [parse('1'), r];
})()) {
  var Array = {
    from: () => 99
  };
  return [a, Array];
}
function inNestedClosure(a = (() => {
  const {
      parse
    } = JSON,
    keep = (k, v) => Array.of(v),
    run = (text, custom?) => {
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
    const {
        parse
      } = JSON,
      r = Object.entries({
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