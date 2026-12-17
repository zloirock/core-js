import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
// The selected array supplies both the extracted receiver and a neighbouring binding.
// Build that array only once, including the call in the extracted slot.
const [_ref, _ref2] = [getUser(), 2];
const name = _nameMaybeFunction(_ref);
const count = _ref2;
use(name, count);