// Independent nested reads retain source order and separate repeated getters with distinct methods.
export function read(source, effect) {
  const [{ w: { values }, y: { includes } }] = [source, effect()];
  return [values, includes];
}
export function repeated(source) {
  const [{ w: { at: first }, w: { findLast: second } }] = [source];
  return [first, second];
}
