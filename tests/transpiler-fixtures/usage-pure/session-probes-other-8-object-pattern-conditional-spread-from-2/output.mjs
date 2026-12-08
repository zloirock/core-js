import _Array$from from "@core-js/pure/actual/array/from";
// Conditional `pick ? Array : userObj` in property `w` followed by spreading an empty array (`...rest`)
// keeps `...rest` in place, mirrors `Array.from` in the `Array` arm, and leaves `userObj` raw.
let pick = 1;
const userObj = {};
const rest = [];
{
  const {
    w: {
      from: f
    }
  } = {
    w: pick ? {
      from: _Array$from
    } : userObj,
    ...rest
  };
}