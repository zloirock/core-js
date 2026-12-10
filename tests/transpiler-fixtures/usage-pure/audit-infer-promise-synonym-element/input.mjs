// An `infer U` element pattern over a Promise synonym (`PromiseLike` / `Thenable`) must unwrap
// the same as `Promise<infer U>`: both fold to `Promise`, so `U` binds to the awaited array
// element and emits `_atMaybeArray` / `_includesMaybeArray`. Without the fold, both take the
// false branch (`string`) and emit string helpers instead.
type Unwrap<P> = P extends PromiseLike<infer U> ? U : string;
type UnwrapT<P> = P extends Thenable<infer U> ? U : string;
interface Thenable<T> { then(cb: (value: T) => unknown): unknown; }
declare const a: Unwrap<Promise<number[]>>;
declare const b: UnwrapT<Promise<string[]>>;
a.at(0);
b.includes('a');
