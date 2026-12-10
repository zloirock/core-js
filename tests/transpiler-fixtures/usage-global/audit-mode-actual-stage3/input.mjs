// `mode: 'actual'` includes Stage 3 proposals on top of `stable`: `Promise.allKeyed` emits
// `esnext.promise.all-keyed` in `actual` mode, whereas `mode: 'stable'` skips it.
const keyed = Promise.allKeyed({ a: 1 });
const last = [1, 2, 3].at(-1);
console.log(keyed, last);
