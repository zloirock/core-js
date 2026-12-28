import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _at from "@core-js/pure/actual/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
import _padStartMaybeString from "@core-js/pure/actual/string/instance/pad-start";
var _ref, _ref2;
// An arrow whose body is itself a function, an arrow or a class returns that value, and a member
// read off the result needs its polyfill as off any other call.
const handler = prefix => function onClick() {
  return prefix;
};
const lazy = value => () => value;
const model = title => class Model {
  static label = title;
};
const name = _nameMaybeFunction(handler('menu'));
use(_at(name).call(name, 0));
use(_includesMaybeString(_ref = _nameMaybeFunction(lazy('a'))).call(_ref, 'l'));
use(_padStartMaybeString(_ref2 = model('b').label).call(_ref2, 3));