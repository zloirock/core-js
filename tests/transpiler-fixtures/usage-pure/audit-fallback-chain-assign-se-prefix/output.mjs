import _Array$from from "@core-js/pure/actual/array/from";
b = (logCall(), Array);
// Chain-assignment receiver wrapping a side-effecting sequence `(b = (logCall(), Array))`:
// preserves `b = (logCall(), Array);` as a standalone statement so `logCall()` and the write
// to `b` still run, then extracts `const from = _Array$from`.
const from = _Array$from;
from;