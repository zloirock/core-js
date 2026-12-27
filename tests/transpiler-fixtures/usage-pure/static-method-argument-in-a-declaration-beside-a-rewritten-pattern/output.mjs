import _Array$from from "@core-js/pure/actual/array/from";
import _JSON$parse from "@core-js/pure/actual/json/parse";
// A static method with one visible caller sits in a declaration that a rewritten static pattern
// splits. The caller passes `true`, so the method takes the `Array.from` helper alone and nothing
// is imported for `Iterator`, the same as with the pattern declared apart.
const parse = _JSON$parse;
const go = () => {
  const C = class {
      static pick(c) {
        return _Array$from([parse('1')]);
      }
    },
    built = new C();
  return C.pick(true);
};
export const r = go();