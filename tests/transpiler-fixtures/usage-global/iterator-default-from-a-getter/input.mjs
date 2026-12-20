// The getter must run even when the iterator binding has a fallback.
// A symbol lookup alone misses the method on a legacy string.
const box = { get hit() { effect(); } };
const { slot: { [Symbol.iterator]: it = 1 } } = { get slot() { box.hit; return 'abc'; } };
use(it);
