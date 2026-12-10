// Reassignment alternatives on `in` probes recover even when the initial value is uninjectable:
// receiver (`from`), both (`groupBy`), and logical-assign (`entries`) each own their static module.
let O = {};
if (globalThis.cond) O = Array;
export const viaReceiver = 'from' in O;
let O2 = {};
let K2 = 'nonexistent';
if (globalThis.cond) { O2 = Map; K2 = 'groupBy'; }
export const viaBoth = K2 in O2;
let O3 = null;
O3 ||= Object;
export const viaLogicalAssign = 'entries' in O3;
