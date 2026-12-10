// Nested array-wrapper destructure `const [{ of }] = w` injects `es.array.of` even when `w` is
// reassigned afterward, observable independently of array-pattern's `es.array.from`.
let w = [Array];
const [{ of }] = w;
of(1, 2, 3);
w = [];
