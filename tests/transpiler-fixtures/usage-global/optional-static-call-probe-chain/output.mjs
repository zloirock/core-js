import "core-js/modules/es.object.entries";
import "core-js/modules/es.object.get-own-property-names";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.object.values";
import "core-js/modules/es.string.repeat";
import "core-js/modules/es.string.pad-start";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.find-last";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.of";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.to-reversed";
import "core-js/modules/es.array.unscopables.flat";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.self";
// The static binding is defined, but the earlier window probe still guards the whole chain.
// Each chain uses a distinct static and tail method so every route is independently observable.
export function optionalTail() {
  let held;
  const value = (held = globalThis.window)?.self.Array.from?.([effect()]).at?.(0);
  return [held, value];
}
export function plainTail() {
  return globalThis.window?.Array.of?.(2).includes(2);
}
export function doubleOptional() {
  return globalThis.window?.Object?.entries?.({
    a: 3
  }).find?.(Boolean);
}
export function computedKey() {
  return globalThis.window?.Object[effect(), 'values']?.({
    a: 4
  }).findLast?.(Boolean);
}
// A returned undefined still throws at the next plain member; only the root short-circuits.
export function undefinedValue() {
  return globalThis.window?.Object.keys?.({}).toReversed()[0].padStart?.(2);
}
// Parentheses end the chain, so an absent window makes the outer read throw.
export function sealed() {
  return (globalThis.window?.Object.getOwnPropertyNames?.({})).flat?.();
}