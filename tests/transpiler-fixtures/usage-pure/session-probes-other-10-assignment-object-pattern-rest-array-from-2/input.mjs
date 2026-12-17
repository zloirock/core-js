// Assign the static and the rest inside the block. The outer rest stays untouched.
const rest = [];
{
let from, rest; ({ Array: { from }, ...rest } = globalThis); use(from, rest);
}
