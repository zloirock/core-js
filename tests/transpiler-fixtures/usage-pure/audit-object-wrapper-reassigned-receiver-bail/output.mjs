// Object-literal wrapper `w = { a: Array }` is reassigned to `{ a: {} }` before `w.a.from`:
// without the reassignment `w.a.from([1])` resolves to `_Array$from([1])`, while the dominating
// reassignment bails and leaves `w.a.from` native without throwing on `w.a`.
let w = {
  a: Array
};
w = {
  a: {}
};
w.a.from && w.a.from([1]);