import _Array$from from "@core-js/pure/actual/array/from";
// Param-free body IIFE `(arg => Array)(Object)` peels through to `Array` independently of the
// unused argument, so `const { from } = Result` folds directly to `const from = _Array$from`.
const Result = (arg => Array)(Object);
const from = _Array$from;
from([1, 2]);