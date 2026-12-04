// The type parameters and infer bindings occupy type positions. Usage-pure leaves these declarations alone,
// including unshadowed type references.
export interface Box<Set> {
  v: Set;
}
export function f<WeakSet>(v: WeakSet): WeakSet {
  return v;
}
export class C<WeakMap> {
  m(v: WeakMap): void {}
}
export type F<Symbol> = (v: Symbol) => Symbol;
export type Picked<T> = T extends Array<infer Promise> ? Promise : never;
export type Fallen<T> = T extends Array<infer SuppressedError> ? 1 : SuppressedError;
// @ts-expect-error the global namespace named as a type is the shape under test
export interface Plain {
  v: Reflect;
}