// Destructuring with an optional-chain nullish fallback (`obj?.constructor ?? Array`): mirrors
// `{ from: _Array$from }` on the fallback branch while keeping the optional chain intact.
const { from } = obj?.constructor ?? Array;
export { from };
