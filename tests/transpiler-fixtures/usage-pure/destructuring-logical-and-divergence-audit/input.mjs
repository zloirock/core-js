// A truthy condition selects Array.from. A falsy non-nullish primitive supplies an undefined property.
// Destructuring null or undefined throws.
const { from } = cond && Array;
use(from);
