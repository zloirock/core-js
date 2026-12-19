// Standalone bodyless `if` destructuring assignments substitute pristine constructors and keep
// unknown members and rest patterns as residual reads.
let custom1, custom2, r, g;
if (c1()) ({ Map: { custom: custom1 } } = globalThis);
if (c2()) ({ Promise: { custom: custom2, ...r } } = globalThis);
if (c3()) ({ Iterator: { zip: g, customI } } = globalThis);
console.log(custom1, custom2, r, g);
