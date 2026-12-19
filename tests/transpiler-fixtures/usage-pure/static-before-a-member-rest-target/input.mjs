// Run the key and bind the static before copying into the member target.
// A second pass must not import the excluded Promise constructor.
let all;
const box = {};
flag && (({ Promise: { [(effect(), 'all')]: all }, ...box.rest } = globalThis), 0);
use(all, box.rest);
