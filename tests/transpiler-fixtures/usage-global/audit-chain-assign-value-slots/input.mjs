// Chain assignments in pattern slots, branching arms, container slots, and callee inits install
// the chain tail; using `Iterator.zip` keeps the branching arm unmasked by array-pattern syntax.
let key = 'isArray', k2;
[key] = [k2 = 'fromAsync'];
export const patternSlot = Array[key]([]);

let arm = [Object], a2;
arm = c ? (a2 = [Iterator]) : [Object];
const [{ zip }] = arm;
export const branchingArm = zip([]);

const box = { k: Object };
let s2;
box.k = s2 = Promise;
const { k: { allSettled } } = box;
export const containerSlot = allSettled([]);

let m2;
const mk = m2 = () => globalThis;
export const calleeInit = mk().Array.of(1);
