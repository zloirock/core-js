// Select the receiver once, then dispatch both methods on that value.
// A supplied slot skips the fallback entirely.
export function read(box) {
  function use({ y: { at, includes } = fallback() } = { y: box.list }) { return [at, includes]; }
  return use();
}
