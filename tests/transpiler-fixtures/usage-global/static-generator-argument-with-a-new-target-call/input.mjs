// The constructor makes an optional call through `new.target` of a static the class does not define.
// `Array` reaches the generator method as an argument: the modules of every `Array` static are added,
// with the iteration modules the generator and the spread need.
class C {
  constructor() {
    new.target.count?.();
  }
  static *list({ from }) {
    yield from([1]);
  }
}
new C();
export const lists = [...C.list(Array)];
