import _at from "@core-js/pure/actual/instance/at";
import _entries from "@core-js/pure/actual/instance/entries";
// An emptied sole object-destructuring host over pure `rec` extracts both instance leaves and
// drops the wrapper husk (array-neighbour side effects live in `-expression-statement-3`).
let viaEmptiedObject = _entries(rec.w);
let viaEmptiedObjectAt = _at(rec.y);
[viaEmptiedObject, viaEmptiedObjectAt];
export { viaEmptiedObject };