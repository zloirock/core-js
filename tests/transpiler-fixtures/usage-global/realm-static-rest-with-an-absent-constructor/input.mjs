// Exclude Promise from the rest without destructuring an absent host constructor.
// The static comes from its own import in pure mode.
const { Promise: { all }, ...rest } = globalThis;
use(all, rest);
