// The exclusion comes before the key effect and the extracted static.
// A second pass must not import the excluded Promise constructor.
let all;
const box = {};
flag && (({ Promise: { [(effect(), 'all')]: all }, ...box.rest } = globalThis), 0);
use(all, box.rest);
