import _Array$from from "@core-js/pure/actual/array/from";
// Conditional `pick ? Array : userObj` in property `w` with a trailing computed property `[k()]`
// keeps `[k()]` in place, mirrors `Array.from` in the `Array` arm, and leaves `userObj` raw.
let pick = 1;
const userObj = {};
function k() {
  return key;
}
{
  const {
    w: {
      from: f
    }
  } = {
    w: pick ? {
      from: _Array$from
    } : userObj,
    [k()]: 1
  };
}