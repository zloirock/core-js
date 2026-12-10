import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
// Repeated pattern leaves (`{ from, from: dup }`) share one property in the synthesized literal,
// while repeated outer hops (`{ JSON: { parse }, JSON: { stringify } }`) bail the synth and stay
// native off `_globalThis`; declarators extract per-prop and `for-of` handles alias keys.
function f({
  Array: {
    from,
    from: dup
  }
} = {
  Array: {
    from: _Array$from
  }
}) {
  return [from, dup];
}
export { f };
function g({
  JSON: {
    parse
  },
  JSON: {
    stringify
  }
} = _globalThis) {
  return [parse, stringify];
}
export { g };
const of = _Array$of;
const {
  Array: {
    isArray
  }
} = _globalThis;
let headOf, headAlias;
for (const {
  of: h1,
  ['of']: h2
} of [{
  of: _Array$of
}]) {
  headOf = h1;
  headAlias = h2;
  break;
}
export const r = [of(1), isArray([]), typeof headOf, typeof headAlias, headOf === headAlias];