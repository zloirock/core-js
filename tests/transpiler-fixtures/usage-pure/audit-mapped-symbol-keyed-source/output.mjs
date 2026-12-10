import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
var _ref, _ref2;
// Interface with a computed `[Symbol.iterator]` member: passthrough `{ [K in keyof I]: I[K] }`
// preserves `items` (`_includesMaybeArray`), while key enumeration (`as K`) bails safely to
// generic `_at` on the computed symbol key.
interface I {
  [Symbol.iterator]: () => Iterator<number>;
  items: number[];
}
type Pass = { [K in keyof I]: I[K] };
type Enum = { [K in keyof I as K]: I[K] };
declare const p: Pass;
declare const e: Enum;
_includesMaybeArray(_ref = p.items).call(_ref, 1);
_at(_ref2 = e.items).call(_ref2, 0);