import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// A mixed array literal in a `for-of` head `[Object, { fromEntries: 0 }]`: the emitter mirrors
// the known constructor element inline as `{ fromEntries: _Object$fromEntries }` while leaving
// the plain object element untouched, without relocating the loop head binding.
const seen = [];
for (const {
  fromEntries
} of [{
  fromEntries: _Object$fromEntries
}, {
  fromEntries: 0
}]) {
  _pushMaybeArray(seen).call(seen, typeof fromEntries);
}
export { seen };