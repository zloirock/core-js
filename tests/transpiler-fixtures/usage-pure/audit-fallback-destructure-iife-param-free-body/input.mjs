// Param-free body IIFE `(arg => Array)(Object)` peels through to `Array` independently of the
// unused argument, so `const { from } = Result` folds directly to `const from = _Array$from`.
const Result = (arg => Array)(Object);
const { from } = Result;
from([1, 2]);
