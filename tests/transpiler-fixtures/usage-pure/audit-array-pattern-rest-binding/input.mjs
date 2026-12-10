// Rest target in ArrayPattern binds `Array`, shadowing the global constructor so `Array.from(first)`
// stays unrewritten instead of folding to `_Array$from`.
const [first, ...Array] = list;
const x = Array.from(first);
first;
x;
