// A mixed array literal in a `for-of` head `[Object, { fromEntries: 0 }]`: the emitter mirrors
// the known constructor element inline as `{ fromEntries: _Object$fromEntries }` while leaving
// the plain object element untouched, without relocating the loop head binding.
const seen = [];
for (const { fromEntries } of [Object, { fromEntries: 0 }]) {
  seen.push(typeof fromEntries);
}
export { seen };
