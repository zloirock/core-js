// A pattern level over a selection or call pairs every arm and disagreeing return: each paired
// arm supplies a constructor that owns the queried static so dropping either arm loses its module.
const flag = globalThis.flag;
const make = () => ({ a: Number });
function pick() { if (flag) return { a: Object }; return { a: Reflect }; }
const { a: HeadSelected } = flag ? { a: Array } : { a: Iterator };
const { k: { a: NestedSelected } } = { k: flag ? { a: Object } : { a: Map } };
const { k: { a: NestedCall } } = { k: make() };
const { k: { a: NestedReturns } } = { k: pick() };
export const r = [
  HeadSelected.from([1]),
  NestedSelected.groupBy([1], x => x),
  NestedCall.isInteger(1),
  NestedReturns.getOwnPropertyDescriptor(val, 'a'),
];
