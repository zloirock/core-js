// Array destructure of non-iterable `Array` must not alias `bar` to `Array`: `bar.of(1)` must
// not inject `es.array.of` (while iterator-family imports come solely from the array pattern).
const [bar] = Array;
bar.of(1);
