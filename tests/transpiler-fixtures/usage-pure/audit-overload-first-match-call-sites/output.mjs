import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2, _ref3, _ref4;
// Every overload call-return site selects the matching second arm by argument type rather than
// defaulting to the first signature: call signature, `typeof fn` alias, ambient chain, and interface method.
interface Make {
  (x: number): number[];
  (x: string): string;
}
declare const make: Make;
export const viaCallSignature = _atMaybeString(_ref = make('x')).call(_ref, 0);
declare function fn(x: number): number[];
declare function fn(x: string): string;
declare const aliased: typeof fn;
export const viaTypeofCall = _includesMaybeString(_ref2 = aliased('x')).call(_ref2, 'x');
declare function pick(x: string): {
  m: number[];
};
declare function pick(x: number): {
  m: string;
};
export const viaAmbientChain = _atMaybeString(_ref3 = pick(0).m).call(_ref3, 0);
interface Wrap {
  m(x: string): {
    v: number[];
  };
  m(x: number): {
    v: string;
  };
}
declare const w: Wrap;
export const viaMemberChain = _includesMaybeString(_ref4 = w.m(0).v).call(_ref4, 'a');