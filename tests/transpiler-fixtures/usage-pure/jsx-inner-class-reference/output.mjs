import _at from "@core-js/pure/actual/instance/at";
import _JSON$parse from "@core-js/pure/actual/json/parse";
var _ref;
// A computed key publishes a JSX factory using the class's inner name.
// Rendering the element runs the field, so at must cover the array even
// though the only ordinary reference to View is in a dormant method.
let source;
let make;
const parse = _JSON$parse;
const Component = class View {
  items = source = [7];
  clone() {
    return View;
  }
  [(make = () => <View />, 'key')]() {}
};
source = 'abc';
render(make());
export const result = [parse('1'), _at(_ref = source).call(_ref, 0)];