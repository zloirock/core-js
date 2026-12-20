// Bare global writes across assignment forms each inject their own constructor family (`URL` in
// the `for-of` pattern head avoids `for-of`'s own `Symbol` syntax imports), while binding patterns
// declare locals and inject nothing for their names.
Promise = shim;
[Map] = pair;
({ Set } = box);
({ w: WeakMap } = box);
[...WeakSet] = pool;
[Iterator = fallback] = pair;
[[AggregateError]] = deep;
for ([URL] of streams);
const [DisposableStack] = locals;
use(DisposableStack);
function boundParam([SuppressedError]) { return SuppressedError; }
try { g(); } catch ({ AsyncDisposableStack }) { use(AsyncDisposableStack); }
for (const [AsyncIterator] of streams) use(AsyncIterator);
