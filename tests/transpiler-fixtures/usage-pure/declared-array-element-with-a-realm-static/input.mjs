// A leaf fallback keeps this declaration on the capture path.
// Preserve the sibling read without requiring native Promise.
const [{ data: { at = 1 } = [], Promise: { all } }] = [window];
use(at, all);
