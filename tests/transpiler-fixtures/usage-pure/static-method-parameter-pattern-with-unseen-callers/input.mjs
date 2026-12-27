// The instance hands its class out through `constructor`, so the static method is also called
// under another name, there with an object that has its own `from`. The direct call still passes
// `Array` itself, and the method takes the `Array.from` helper only when it gets `Array`.
class C {
  static read({ from }) {
    return from([1]);
  }
}
const seen = new C().constructor;
export const lists = [seen.read({ from: () => [9] }), C.read(Array)];
