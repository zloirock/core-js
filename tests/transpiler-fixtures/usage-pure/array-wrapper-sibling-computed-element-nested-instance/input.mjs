// Nested array elements select array or generic at according to the receiver. The pattern beside the rest
// binding retains its native at read.
const seen = [];
const eff = t => (seen.push(t), t);
const realm = () => globalThis;
const opaque = () => JSON.parse('{}');
const c = seen.length === 0;
const [{ Array: { prototype: { at: a1 } } }, t1] = [realm(), eff('t1')];
const [{ Array: { prototype: { at: a2 } } }, t2] = [opaque(), eff('t2')];
const [{ Array: { prototype: { at: a3 } } }, t3] = [(c ? globalThis : realm()), eff('t3')];
const [{ Array: { prototype: { at: a4 } } }, t4] = [globalThis.window?.self, eff('t4')];
const [{ Array: { prototype: { at: a5 } } }, ...r5] = [realm(), eff('t5')];
const [t6, { Array: { prototype: { at: a6 } } }] = [eff('t6'), realm()];
export { a1, t1, a2, t2, a3, t3, a4, t4, a5, r5, a6, t6, seen };
