import _Array$from from "@core-js/pure/actual/array/from";
// Conditional `pick ? Array : userObj` in property `w` followed by an object spread (`...more`)
// keeps `...more` in place, mirrors `Array.from` in the `Array` arm, and leaves `userObj` raw.
let pick = 1;
const userObj = {};
const more = {};
{
  const {
    w: {
      from: f
    }
  } = {
    w: pick ? {
      from: _Array$from
    } : userObj,
    ...more
  };
}