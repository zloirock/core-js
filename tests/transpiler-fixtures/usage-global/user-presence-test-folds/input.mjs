// In usage-global a presence test this build always answers stays as written and its dead branch
// injects nothing (each dead branch holds a distinct polyfilled API so any leak is visible);
// probes (`window`), unrooted functions (`queueMicrotask`), and prototype checks keep both branches live.
export const resolved = typeof Promise != 'undefined' && Promise.withResolvers();
export const viaStatic = Array.from ? Array.from(list) : Object.groupBy(list, fn);
export const keyed = 'allSettled' in Promise ? Promise.allSettled(list) : Array.fromAsync(list);
export const prototyped = 'finally' in Promise.prototype ? task.finally(done) : Iterator.concat(list);
export const fallbackOf = Array.of || Object.fromEntries;
export const symbolic = typeof Symbol === 'function' ? Symbol('x') : Object.hasOwn(list, 'a');
export const legacy = typeof Map === 'undefined' ? Math.sumPrecise(list) : new Map();
export const grouped = (typeof Set) === 'undefined' ? new AggregateError(list) : new Set(list);
export const reversed = 'function' === (typeof Promise) ? Promise.try(task) : structuredClone(done);
export const probed = typeof window !== 'undefined' ? window.WeakMap : DisposableStack;
export const queued = typeof queueMicrotask === 'function' ? queueMicrotask(task) : new Float32Array(value);
if (typeof Iterator !== 'undefined') use(Iterator.from(list)); else use(new WeakSet());
