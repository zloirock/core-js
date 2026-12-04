// Writes through a stored window keep their self hops and assignment targets. Usage-global loads the
// dependencies of the original expressions.
let w, k = 'keyed';
(w = globalThis.window).self.Set = function () {};
(w = globalThis.window).self[k] = 1;
(w = globalThis.window).self.counted++;
(w = globalThis.window).self.added += 1;
(w = globalThis.window).self.defaulted ||= 1;
[(w = globalThis.window).self.element] = [1];
({ v: (w = globalThis.window).self.property } = { v: 1 });
for ((w = globalThis.window).self.head of [1]);
(w = globalThis.window).self.self.deep = 1;
(w = globalThis['window']).self.computed = 1;
(0, w = globalThis.window).self.prefixed = 1;
let g;
(g = globalThis).self.realmStored = 1;
delete (w = globalThis.window).self.deleted;
export { w, g };
