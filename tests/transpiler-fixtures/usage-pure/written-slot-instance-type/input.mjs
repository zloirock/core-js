// A container slot the file wrote no longer holds the literal type: an instance method read through
// a pattern write, a slot of a pattern alias, or the literal a call yields dispatches generically in pure
// (`_at`, `_includes`, `_entries`).
const box = { a: [1, 2] };
box.a = 'ab';
let viaWrite = [];
({ a: viaWrite } = box);
export const last = viaWrite.at(-1);
const list = [[1, 2]];
list[0] = 'cd';
const [alias] = [list];
const [viaAlias] = alias;
export const has = viaAlias.includes('d');
const make = () => ({ f: 'ef' });
const made = make();
made.f = [[1], [2]];
export const entries = made.f.entries();
