// The key effect precedes copying the remaining properties. A missing
// constructor must not be coerced merely to exclude its key.
const { Promise: { [(effect(), 'all')]: all }, ...rest } = globalThis;
use(all, rest);
