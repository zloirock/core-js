import _Map from "@core-js/pure/actual/map/constructor";
// `import type Map from "./not-a-real-mod"` is a type-only default import; it must NOT shadow
// the runtime global `Map`, so direct `new Map()` still rewrites to `new _Map()`.
import type Map from "./not-a-real-mod";
const m = new _Map();
const r = m.has(1);
export { r };