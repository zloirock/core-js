// The assignment moved out of a loop head must read the selected receiver.
// A fallback for the method itself is separate from the missing data slot.
let at;
for ({ data: { at = 1 } = [] } of [{ data: 'xy' }, {}]) use(at.call([1, 2], -1));
