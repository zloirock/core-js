import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref;
// The class can name itself in a method without running its field.
// An unrelated element does not construct View, so only string at is needed.
let source;
class View {
  items = source = [7];
  clone() {
    return new View();
  }
  render() {
    return <View />;
  }
}
source = 'abc';
export const element = <Other />;
export const result = _atMaybeString(_ref = source).call(_ref, 0);