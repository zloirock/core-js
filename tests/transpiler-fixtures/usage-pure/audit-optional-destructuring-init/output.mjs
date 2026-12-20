import _Array$from from "@core-js/pure/actual/array/from";
// Destructuring with an optional-chain nullish fallback (`obj?.constructor ?? Array`): mirrors
// `{ from: _Array$from }` on the fallback branch while keeping the optional chain intact.
const {
  from
} = obj?.constructor ?? {
  from: _Array$from
};
export { from };