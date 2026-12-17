// Select the supplied or default receiver before reading the method.
// An undefined slot calls the fallback, while null still throws.
export function read(box) {
  function use({ y: { at } = fallback() } = { y: box.list }) { return at; }
  return use();
}
