// A computed instance assignment evaluates its receiver, then the key, then the method read.
// Consuming the assignment expression locks that it still yields the unchanged receiver.
let m;
const res = ({ [(effectful(), 'flat')]: m } = arr);
const probe = [1, 2].includes(2);
export { res, m, probe };
