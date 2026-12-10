// Claimed statics retain their polyfills beside object rest.
// Rest keeps its source and exclusions; instance slots remain native, so the bodyless `for-of`
// stays unbraced with only the body's `seen.push(...)` polyfilled.
const rows = Object.assign([1, [2]], { extra: 7 });
const seen = [];
for (const { at, ...rest } of [rows]) seen.push(typeof at, 'at' in rest);
export { seen };
