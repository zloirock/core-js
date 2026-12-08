// Compound assignments to `_ref` are user-owned; generated temporaries skip `_ref`
// and pick `_ref2` and `_ref3`.
let _ref = 0;
_ref += 5;
_ref *= 2;
[1, 2, 3].at(0);
[4, 5, 6].findLast(x => x > _ref);
