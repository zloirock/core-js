// An install of a dispatching prototype in an arm the build never takes never runs, so the binding keeps
// its initializer's family across `if`, `&&`, ternary, and `||`; each dead arm installs a conflicting
// prototype (`String` / `Array` / `Iterator`) paired with a polymorphic method so any leak is visible.
const list = [1];
if (typeof Symbol == 'undefined') Object.setPrototypeOf(list, String.prototype);
use(list.includes(1));
const map = new Map();
typeof Symbol == 'undefined' && (map.__proto__ = Array.prototype);
use(map.at(0));
const kept = [1];
if (typeof Symbol != 'undefined') Object.setPrototypeOf(kept, String.prototype);
use(kept.padEnd(3));
const picked = [1];
typeof Symbol == 'undefined' ? Object.setPrototypeOf(picked, Iterator.prototype) : 0;
use(picked.find(Boolean));
const fallen = [1];
typeof Symbol != 'undefined' || Object.setPrototypeOf(fallen, Iterator.prototype);
use(fallen.flatMap(x => [x]));
