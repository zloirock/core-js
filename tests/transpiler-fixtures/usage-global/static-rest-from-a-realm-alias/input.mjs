// Read the stored realm before binding the method. The native rest
// copy must exclude Array without a temporary array for the write.
const g = globalThis;
let from, rest;
({ Array: { from }, ...rest } = g);
use(from, rest);
