import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
var _ref, _ref2, _ref3;
// An implicit-any overload arm (no return annotation) stays in the overload set so calls routed
// to it stay generic (`_at`, `_includes`), while a fully-annotated set selects the matching arm.
interface Parser {
  parse(x: string): string[];
  parse(x: number);
}
declare const p: Parser;
export const viaInterface = _at(_ref = p.parse(123)).call(_ref, 0);
declare class Codec {
  decode(x: number);
  decode(x: string): number[];
}
declare const c: Codec;
export const viaDeclareClass = _includes(_ref2 = c.decode(5)).call(_ref2, 1);

// a fully-annotated set still arg-narrows to the matching second arm (`number[]`, not `string`)
interface Parser2 {
  parse(x: string): string;
  parse(x: number): number[];
}
declare const p2: Parser2;
export const viaAnnotatedPair = _atMaybeArray(_ref3 = p2.parse(123)).call(_ref3, 0);