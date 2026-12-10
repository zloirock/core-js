// Every host keeps the RHS value and runs its effects before the target writes.
// Each assignment reads a distinct static so dropping any host changes the import set.
let from, of, assign, is, entries, values, hasOwn;
function makeArray() { consume(from); return Array; }
function makeEntries() { return Object; }
function makeValues() { return Object; }
const held = ({ from } = makeArray());
consume(held === Array, from([2]));
const tail = (consume(), ({ of } = globalThis.Array));
consume(tail === Array, of(1));
const branch = (({ assign } = consume() ? Object : Object), 7);
if (({ is } = Object)) consume(is);
const read = () => ({ entries } = makeEntries());
consume(read() === Object);
label: ({ values } = makeValues());
// A foreign branch retains its own values.
const foreign = { hasOwn: undefined };
const custom = ({ hasOwn } = consume() ? foreign : Object);
consume(custom, assign, values, hasOwn, branch);
