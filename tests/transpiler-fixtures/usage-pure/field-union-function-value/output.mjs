import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref;
// Overwriting a callable object-literal slot with a string literal (`box.data = "1020"`) narrows
// `box.data.includes("02")` to `_includesMaybeString` in pure (the global twin checks module set).
const box = {
  data: () => 1
};
box.data = "1020";
export const result = _includesMaybeString(_ref = box.data).call(_ref, "02");