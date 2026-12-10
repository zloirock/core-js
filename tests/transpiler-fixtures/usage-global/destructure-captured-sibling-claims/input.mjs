// Capturing an instance leaf keeps outer static siblings live; `Array.of` in `following` stays
// observable independently of `captured`'s array-pattern `es.array.from`.
export function captured(effect) {
  let held;
  const [{ Array: { prototype: { at } }, Object: { keys }, other }] = [held = (effect(), globalThis)];
  return [at, keys, other, held];
}
export function following(effect) {
  const { Array: { of } } = globalThis, { [(effect(), 'flat')]: flat } = Array.prototype;
  return [of, flat];
}
