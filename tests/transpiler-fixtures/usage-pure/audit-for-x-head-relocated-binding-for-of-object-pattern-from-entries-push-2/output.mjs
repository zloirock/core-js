import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// A const constructor alias inside a `for-of` array literal `[Ctor]`: value resolution follows
// `Ctor` to `Object` and mirrors the element inline as `{ fromEntries: _Object$fromEntries }`.
const seen = [];
const Ctor = Object;
for (const {
  fromEntries: viaAlias
} of [{
  fromEntries: _Object$fromEntries
}]) {
  _pushMaybeArray(seen).call(seen, typeof viaAlias);
}
export { seen };