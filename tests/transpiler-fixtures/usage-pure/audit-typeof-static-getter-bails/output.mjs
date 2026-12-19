import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
// `typeof X.staticGetter` is a VALUE read: TS says `ReturnType<typeof X.getter>` is
// `ReturnType<V>` (V = the getter's value type), so the typeof-family member lookup bails
// on accessor kinds instead of handing the getter node to the function-type extractor
// (which would return V itself and mis-type the receiver as a function - a total bail
// with NO injection, leaving the native call broken on old engines)
class X {
  static get sg(): () => number[] {
    return () => [1];
  }
  static sm(): string[] {
    return ['a'];
  }
}
type FromGetter = ReturnType<typeof X.sg>;
declare const g: FromGetter;
export const viaGetter = _at(g as any).call(g as any, 0);

// a setter-only accessor bails the same way (the accessor-kind guard is get/set-agnostic)
class Y {
  static set ss(v: number[]) {}
}
// @ts-expect-error the setter property has an array type, which is not callable
type FromSetter = ReturnType<typeof Y.ss>;
declare const s: FromSetter;
export const viaSetter = _at(s as any).call(s as any, 1);

// a genuine static METHOD keeps the precise return narrow
type FromMethod = ReturnType<typeof X.sm>;
declare const m: FromMethod;
export const viaMethod = _includesMaybeArray(m as any).call(m as any, 'a');