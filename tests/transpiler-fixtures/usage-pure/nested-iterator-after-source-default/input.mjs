// The right-hand side stores the array before the first default clears its binding.
// Read the iterator from that stored array, including when its name is destructured.
let array = [7];
let ignored, iterator;
({ x: ignored = (array = null), y: { [Symbol.iterator]: iterator } } = { y: array });
let other = [8];
let fallback, name;
({ x: fallback = (other = null), y: { [Symbol.iterator]: { name } } } = { y: other });
export { ignored, iterator, fallback, name };
