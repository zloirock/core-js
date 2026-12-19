// An emptied sole object-destructuring host over pure `rec` extracts both instance leaves and
// drops the wrapper husk (array-neighbour side effects live in `-expression-statement-3`).
let { w: { entries: viaEmptiedObject }, y: { at: viaEmptiedObjectAt } } = rec;
[viaEmptiedObject, viaEmptiedObjectAt];
export { viaEmptiedObject };
