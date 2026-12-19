// Short-circuiting synth receivers in usage-global: one distinct constructor per row (`Array`, `Map`,
// `Object`, `String`) so neither the navigation nor any mirrored key can be dropped unseen.
export function overAHop({ of, from } = globalThis.window?.self.Array) {
  return [of, from];
}
export function unpolyfilledSibling({ groupBy, other } = globalThis.window?.Map) {
  return [groupBy, other];
}
export const viaIifeArgument = (({ entries, other }) => [entries, other])(globalThis.window?.self.Object);
export function directlyUnderTheGuard({ fromCodePoint, raw, other } = globalThis.window?.String) {
  return [fromCodePoint, raw, other];
}
