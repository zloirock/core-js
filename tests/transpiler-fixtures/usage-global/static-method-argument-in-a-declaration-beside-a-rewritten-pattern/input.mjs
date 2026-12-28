// A static method with one visible caller sits in a declaration it shares with a static pattern.
// The caller passes `true`: the modules of `JSON.parse` and `Array.from` are added. Naming `Iterator`
// brings its constructor with the prototype methods, but not `Iterator.from`.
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
