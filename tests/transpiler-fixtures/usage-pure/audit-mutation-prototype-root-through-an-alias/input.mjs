// a prototype patch names its constructor through the value canon, so the realm reached by an
// ALIAS records the same pair the bare spelling does. the key decides what the pair says: a
// readable one names the slot and leaves everything else alone, an unreadable one hides which
// member of the prototype was replaced. Statics stay independent. String dispatch observes
// the named 'at' patch; a dynamic Number key does not specifically name 'toFixed'.
const xs = { raw: [''] };
const g = globalThis;
g.String.prototype.at = patch;
String.raw(xs);
'ab'.at(0);

globalThis.Number.prototype[key] = patch;
Number.isFinite(1);
(1).toFixed(2);
