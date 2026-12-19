// Array destructuring supplies the global object. The key effect must
// still precede the rest copy when the constructor is missing.
const [{ Promise: { [(effect(), 'all')]: all }, ...rest }] = [globalThis];
use(all, rest);
