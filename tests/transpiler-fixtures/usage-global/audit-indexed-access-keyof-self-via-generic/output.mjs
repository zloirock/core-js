import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// `t[k]` where `k: keyof T` can read extra subtype keys outside the named properties of `T`'s
// constraint, so `t[k].at(0)` stays generic (`es.array.at` + `es.string.at`).
function f<T extends {
  a: string[];
  b: string[];
}>(t: T, k: keyof T) {
  // @ts-expect-error the member read is the probe, and the right answer is a type without it
  return t[k].at(0);
}
f({
  a: ['x'],
  b: ['y']
}, 'a');