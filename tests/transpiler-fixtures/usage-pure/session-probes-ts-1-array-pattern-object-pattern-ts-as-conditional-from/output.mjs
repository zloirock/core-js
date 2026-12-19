import _Array$from from "@core-js/pure/actual/array/from";
// Unwrapping `as any` inside a literal array element mirrors `Array.from` in the conditional
// `Array` arm (`pick ? Array : userObj`) while leaving `userObj` raw.
let pick = 1;
const userObj = {};
{
  const [{
    from: f
  }] = [(pick ? {
    from: _Array$from
  } : userObj) as any];
}