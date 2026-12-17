// Keep the getter in the selected literal and dispatch on
// its result even after a sequence prefix.
const box = { get hit() { effect(); } };
const { slot: { [Symbol.iterator]: it } } = (0, { get slot() { box.hit; return 'abc'; } });
use(it);
