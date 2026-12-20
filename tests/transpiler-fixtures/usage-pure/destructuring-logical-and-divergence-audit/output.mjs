import _Array$from from "@core-js/pure/actual/array/from";
// A truthy condition selects Array.from. A falsy non-nullish primitive supplies an undefined property.
// Destructuring null or undefined throws.
const {
  from
} = cond && {
  from: _Array$from
};
use(from);