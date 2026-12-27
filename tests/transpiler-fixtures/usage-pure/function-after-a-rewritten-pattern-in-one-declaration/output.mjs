import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _JSON$parse from "@core-js/pure/actual/json/parse";
// The build must complete: a `const` starts with a static pattern that pure rewrites and goes on to
// declare functions. `read` keeps its single caller, which passes `false`: the conditional stays in the
// output, but only its array branch counts and `at` takes the array helper.
const parse = _JSON$parse;
const keep = (key, value) => value;
const read = (text, reviver) => {
  var _ref;
  (reviver || keep).call({}, '', parse(text));
  return _atMaybeArray(_ref = reviver ? 'ab' : [1]).call(_ref, 0);
};
read('[]', false);