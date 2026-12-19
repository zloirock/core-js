// A computed string still names a static. Exclude the constructor
// from the rest without destructuring it when it is absent.
const { Promise: { ['all']: all }, ...rest } = globalThis;
use(all, rest);
