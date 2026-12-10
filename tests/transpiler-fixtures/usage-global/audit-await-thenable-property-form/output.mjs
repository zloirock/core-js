import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Structural TS Thenables with property-form `then` narrow `await` to their resolved generics:
// `(await x).at(-1)` emits only `es.array.at` and `(await y).includes('a')` only `es.string.includes`.
interface IfaceThenable<T> {
  then: (cb: (v: T) => any) => IfaceThenable<T>;
}
type AliasThenable<T> = {
  then: (cb: (v: T) => any) => AliasThenable<T>;
};
async function ifaceProbe(x: IfaceThenable<number[]>) {
  (await x).at(-1);
}
async function aliasProbe(y: AliasThenable<string>) {
  (await y).includes('a');
}
ifaceProbe(undefined as any);
aliasProbe(undefined as any);