// A missing loop element falls back to the mirrored `from` default stub; an explicit `Array`
// inside the literal iteration element stays native per the literal-wrapper contract.
const out = [];
for (const [{ from } = Array] of [[], [Array]]) out.push(from([1]).length);
export { out };
