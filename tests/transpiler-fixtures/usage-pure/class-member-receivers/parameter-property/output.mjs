import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref;
// A TypeScript parameter property declares the instance slot read after construction.
class Text {
  constructor(public value: string) {}
}
export const result = _atMaybeString(_ref = new Text('abc').value).call(_ref, 0);