import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
// A held read escaping through a TS cast `(castStep.a as any).b` widens `.at` to generic,
// while dereferencing a method through a cast `(derefCast.a as any).has()` keeps `.includes` narrow to Array.
function take(sink) {
  const castStep = {
    a: {
      b: {
        data: ['x'],
        read() {
          return this.data.at(0);
        }
      }
    }
  };
  sink((castStep.a as any).b);
}
take(x => x);
const derefCast = {
  a: {
    list: [2],
    has() {
      return this.list.includes(2);
    }
  }
};
(derefCast.a as any).has();