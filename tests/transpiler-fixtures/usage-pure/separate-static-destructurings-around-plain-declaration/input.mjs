// Array.from and Array.of are bound by separate declarations with an ordinary declaration between them.
// Preserve their order.
const { from } = Array;
const plain = 1;
const { of } = Array;
plain;
