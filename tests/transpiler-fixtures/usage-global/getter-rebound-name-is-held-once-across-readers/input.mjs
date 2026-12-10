// A name a getter of the same pattern rebinds (`arr = ...` inside the accessor) is held once
// across the pattern's readers: each scenario uses its own binding so every getter actually fires.
let arr1 = [1, 2];
Object.defineProperty(arr1, 'at', { get() { arr1 = 'xy'; return () => 'own'; } });
const { at: a1, flat: f1 } = arr1;
let arr2 = [1, 2], a2, f2;
Object.defineProperty(arr2, 'includes', { get() { arr2 = 'xy'; return () => 'own'; } });
({ includes: a2, flatMap: f2 } = (eff(), arr2));
let arr3 = [1, 2];
Object.defineProperty(arr3, 'with', { get() { arr3 = 'xy'; return () => 'own'; } });
const { w: { with: a3, findLast: f3 } } = { w: arr3 };
let list = [1, 2];
Object.defineProperty(list, Symbol.iterator, { get() { list = 'xy'; return [][Symbol.iterator]; } });
const { [Symbol.iterator]: it4, [Symbol.asyncIterator]: ait4 } = list;
use(a1, f1, a2, f2, a3, f3, it4, ait4);
