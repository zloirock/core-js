// Chain-assignment receiver wrapping a side-effecting sequence `(b = (logCall(), Array))`:
// preserves `b = (logCall(), Array);` as a standalone statement so `logCall()` and the write
// to `b` still run, then extracts `const from = _Array$from`.
const { from } = (b = (logCall(), Array));
from;
