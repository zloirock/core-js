// The rest target writes the imported static before the copy. A second
// pass must recognize the exclusion without importing the constructor.
let all, rest;
({ Promise: { [(effect(), 'all')]: all }, ...rest } = globalThis);
use(all, rest);
