// Computed iterator-key assignment in value position: coerces a possibly-nullish receiver
// (`source`) before the key effect, omits the check for literal `arr`, and yields the receiver.
let eff = 0;
const arr = [3];
let it;
const r1 = ({ [(eff++, Symbol.iterator)]: it } = arr);
let viaOpaque;
const r2 = ({ [(eff++, Symbol.iterator)]: viaOpaque } = source);
export const r = [r1, r2, it, viaOpaque, eff];
