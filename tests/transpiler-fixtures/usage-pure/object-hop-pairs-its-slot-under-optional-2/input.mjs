// A slot value selected by a conditional (`other ? globalThis : globalThis`) routes through the
// selecting-receiver channel rather than object-hop pairing, leaving `WeakRef` native.
const other = {};
const { w: { WeakRef: keptByBranch } } = { w: other ? globalThis : globalThis };
export default [keptByBranch];
