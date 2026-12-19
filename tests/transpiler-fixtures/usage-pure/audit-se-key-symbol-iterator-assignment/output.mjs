import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
// Computed iterator-key assignment in value position: coerces a possibly-nullish receiver
// (`source`) before the key effect, omits the check for literal `arr`, and yields the receiver.
let eff = 0;
const arr = [3];
let it;
const r1 = (eff++, it = _getIteratorMethod(arr), arr);
let viaOpaque;
const r2 = ({} = source, eff++, viaOpaque = _getIteratorMethod(source), source);
export const r = [r1, r2, it, viaOpaque, eff];