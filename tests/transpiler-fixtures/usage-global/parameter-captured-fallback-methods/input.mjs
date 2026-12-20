// The supplied slot and the fallback can both provide the receiver.
// Cover both method reads without assuming the slot is absent.
export function read(box) {
  function use({ y: { at, includes } = fallback() } = { y: box.list }) { return [at, includes]; }
  return use();
}
