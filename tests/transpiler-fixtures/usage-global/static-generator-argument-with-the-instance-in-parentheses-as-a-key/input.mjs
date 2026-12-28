// The instance stands in parentheses as the key of a read on another object, which hands the class
// nowhere. The argument of a static generator with a parameter pattern still counts as handed over,
// more than this closed class needs: the modules of every `Array` static are added, beside the
// modules the generator itself needs.
class C {
  constructor(seen) {
    this.known = seen[(this)];
  }
  static * list({ from }) {
    yield from([1]);
  }
}
new C({});
export const first = C.list(Array).next().value;
