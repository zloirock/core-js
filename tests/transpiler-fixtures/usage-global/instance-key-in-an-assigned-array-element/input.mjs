// The values property belongs to the record, not the array enclosing it.
// The default for values must not mask a supplied method.
const list = [{ values: [1, 2] }];
let at;
([{ values: { at } = [] }] = list);
use(at.call([1, 2], -1));
