// The sibling belongs to the element pattern, not the surrounding
// array. Extract the method and keep the following property read.
const list = [{ values: [1, 2], x: 1 }];
let at, x;
([{ values: { at } = [], x }] = list);
use(at.call([1, 2], -1), x);
