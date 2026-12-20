// A structural Flow thenable propagates the value supplied through its then callback.
// Class property spelling retains the fulfillment type.
class ClassThenable<T> {
  then: (cb: (v: T) => any) => ClassThenable<T>;
}
async function classProbe(a: ClassThenable<Array<number>>) {
  (await a).at(-1);
}
classProbe();
