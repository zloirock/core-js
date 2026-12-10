import "core-js/modules/es.object.entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.from-code-point";
import "core-js/modules/es.string.iterator";
import "core-js/modules/es.string.raw";
import "core-js/modules/web.dom-collections.iterator";
import "core-js/modules/web.self";
// Short-circuiting synth receivers in usage-global: one distinct constructor per row (`Array`, `Map`,
// `Object`, `String`) so neither the navigation nor any mirrored key can be dropped unseen.
export function overAHop({
  of,
  from
} = globalThis.window?.self.Array) {
  return [of, from];
}
export function unpolyfilledSibling({
  groupBy,
  other
} = globalThis.window?.Map) {
  return [groupBy, other];
}
export const viaIifeArgument = (({
  entries,
  other
}) => [entries, other])(globalThis.window?.self.Object);
export function directlyUnderTheGuard({
  fromCodePoint,
  raw,
  other
} = globalThis.window?.String) {
  return [fromCodePoint, raw, other];
}