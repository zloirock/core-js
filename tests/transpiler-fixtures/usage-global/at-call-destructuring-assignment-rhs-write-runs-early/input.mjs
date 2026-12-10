// The pre-assignment call sees only the original array (`es.array.includes`), while the default
// running after the RHS write observes the string replacement alongside the initial array.
const o = { f: [1, 2], m() { return this.f.includes(1); } };
o.m();
let q;
[q] = [o.f = 'str'];
export { q };

export function duringAssignment() {
  const box = { f: [7], m() { return this.f.at(0); } };
  let result;
  [result = box.m()] = (box.f = 'str', []);
  return result;
}
