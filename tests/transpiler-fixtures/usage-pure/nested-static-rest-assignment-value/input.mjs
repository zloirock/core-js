// Bind the static before copying the rest. The assignment still yields
// its receiver, including when the outer pattern is an array.
let entries, rest, isInteger, others, of, tail, z;
const source = { w: Object, extra: 1 };
const held = ({ w: { entries }, ...rest } = source);
const target = { n: Number, more: 2 };
const same = ({ n: { isInteger }, ...others } = target) === target;
const count = ([{ s: { of }, ...tail }, z] = [{ s: Array, e: 1 }, 2]).length;
use(held === source, same, count, entries({}), isInteger(1), of(2), rest, others, tail, z);
