// Cumulative exit guards (`Array.isArray` and `typeof === 'string'`) each eliminate one `.includes`
// family, leaving only `es.iterator.includes`.
function foo(x: any) {
  if (Array.isArray(x)) return;
  if (typeof x === 'string') return;
  x.includes(1);
}
