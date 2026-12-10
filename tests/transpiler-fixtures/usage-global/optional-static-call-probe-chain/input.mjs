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
  return globalThis.window?.Object?.entries?.({ a: 3 }).find?.(Boolean);
}
export function computedKey() {
  return globalThis.window?.Object[(effect(), 'values')]?.({ a: 4 }).findLast?.(Boolean);
}
// A returned undefined still throws at the next plain member; only the root short-circuits.
export function undefinedValue() {
  return globalThis.window?.Object.keys?.({}).toReversed()[0].padStart?.(2);
}
// Parentheses end the chain, so an absent window makes the outer read throw.
export function sealed() {
  return (globalThis.window?.Object.getOwnPropertyNames?.({})).flat?.();
}
