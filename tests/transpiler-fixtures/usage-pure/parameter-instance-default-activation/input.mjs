// A caller mirror inside a parameter default owns the captured receiver in that activation when
// a non-literal leaf default (`at = fallback`) keeps extraction at the call site; native sibling
// getters close over that capture.
function methods({ at = fallback, flat, length }) { return [at, flat, length]; }
export function read(result = methods([1, [2]])) { return result; }
