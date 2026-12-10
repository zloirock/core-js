import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// User class with property-form `then!: (cb: (v: T) => any) => ...` narrows `await` to the
// resolved generic: `(await x).at(-1)` emits only `es.array.at` and `(await y).includes('a')` only `es.string.includes`.
class ArrayThenable<T> {
  then!: (cb: (v: T) => any) => ArrayThenable<T>;
}
class StringThenable<T> {
  then!: (cb: (v: T) => any) => StringThenable<T>;
}
async function arrayProbe(x: ArrayThenable<number[]>) {
  (await x).at(-1);
}
async function stringProbe(y: StringThenable<string>) {
  (await y).includes('a');
}
arrayProbe(undefined as any);
stringProbe(undefined as any);