// A loop-head element default and its trailing sibling retain their own array positions.
// In usage-pure, `from` is served for the `undefined` fallback default; an explicit `Array`
// inside the literal iteration element stays native per the literal-wrapper contract.
const out = [];
for (const [{ from } = Array, tail] of [[undefined, 1], [Array, 2]]) out.push(from([1]).length + tail);
export { out };
