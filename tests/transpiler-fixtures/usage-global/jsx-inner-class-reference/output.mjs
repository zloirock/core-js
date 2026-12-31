import "core-js/modules/es.array.at";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.at";
// A computed key publishes a JSX factory using the class's inner name.
// Rendering the element runs the field, so at must cover the array even
// though the only ordinary reference to View is in a dormant method.
let source;
let make;
const {
    parse
  } = JSON,
  Component = class View {
    items = source = [7];
    clone() {
      return View;
    }
    [(make = () => <View />, 'key')]() {}
  };
source = 'abc';
render(make());
export const result = [parse('1'), source.at(0)];