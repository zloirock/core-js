// A static method with one visible caller sits in a declaration that a rewritten static pattern
// splits. The caller passes `true`, so the method takes the `Array.from` helper alone and nothing
// is imported for `Iterator`, the same as with the pattern declared apart.
const { parse } = JSON,
  go = () => {
    const C = class {
        static pick(c) {
          return (c ? Array : Iterator).from([parse('1')]);
        }
      },
      built = new C();
    return C.pick(true);
  };
export const r = go();
