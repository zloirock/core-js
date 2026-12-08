// An explicitly undefined keyed loop slot uses the mirrored `from` default stub; a defined `Array`
// property inside the literal iteration element stays native per the literal-wrapper contract.
const out = [];
for (const { k: { from } = Array } of [{ k: undefined }, { k: Array }]) out.push(from([1]).length);
export { out };
