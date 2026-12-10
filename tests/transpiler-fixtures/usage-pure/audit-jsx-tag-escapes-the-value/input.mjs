// A JSX tag names its binding to a renderer, so reference-enumeration narrows drop to generic
// `_at`: array element type, object-literal alias closure, and class static field closure.
// Each shape is paired with a tag-free control that keeps `_atMaybeArray`.
const elementRetype = [['a']];
export const viaElement = elementRetype[0].at(0);

const aliasClosure = { xs: ['a'] };
export const viaAlias = aliasClosure.xs.at(0);

class FieldBox {
  static xs = ['a'];
}
export const viaClass = FieldBox.xs.at(0);

export const tags = [
  <elementRetype.Sub x={1} />,
  <aliasClosure.Sub x={2} />,
  <FieldBox.Sub x={3} />,
];

// Controls: identical shapes with no JSX tag escape keep `_atMaybeArray`.
const cleanElement = [['a']];
const cleanAlias = { xs: ['a'] };
class CleanFieldBox {
  static xs = ['a'];
}
export const clean = [cleanElement[0].at(0), cleanAlias.xs.at(0), CleanFieldBox.xs.at(0)];
