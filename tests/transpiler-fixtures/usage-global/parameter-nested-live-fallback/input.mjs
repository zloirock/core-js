// The supplied slot or its fallback can provide the receiver for at.
// An undefined slot calls the fallback, while null still throws.
export function read(box) {
  function use({ y: { at } = fallback() } = { y: box.list }) { return at; }
  return use();
}
