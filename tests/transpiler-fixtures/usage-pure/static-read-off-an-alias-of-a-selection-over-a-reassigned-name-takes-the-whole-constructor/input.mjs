// A constructor selected through a reassigned alias keeps its whole entry. The Object arm of maps.groupBy
// gets an identity check, while from and withResolvers remain reads of the selected receiver.
const iterated = [];
for (let X of [Iterator, Array]) {
  if (iterated.length) X = null;
  const held = X ?? Object;
  iterated.push(typeof held.from);
}
export { iterated };
let M = Map;
if (globalThis.c) M = null;
const maps = M || Object;
export const grouped = maps.groupBy([1, 2], x => x % 2);
let P = Promise;
if (globalThis.c) P = null;
const promises = globalThis.d ? Object : P;
export const resolvers = typeof promises.withResolvers;
let U = URL;
if (globalThis.c) U = null;
const urls = U;
export const parsable = urls.canParse('x:');
