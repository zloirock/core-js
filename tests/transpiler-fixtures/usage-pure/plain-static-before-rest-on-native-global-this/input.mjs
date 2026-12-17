// Read the native global once before binding Promise.any.
// The rest copy excludes Promise even when there is no computed key.
const { Promise: { any }, ...rest } = globalThis;
use(any, rest);
