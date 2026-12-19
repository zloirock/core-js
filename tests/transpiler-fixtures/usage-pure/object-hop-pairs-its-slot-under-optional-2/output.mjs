import _globalThis from "@core-js/pure/actual/global-this";
// A slot value selected by a conditional (`other ? globalThis : globalThis`) routes through the
// selecting-receiver channel rather than object-hop pairing, leaving `WeakRef` native.
const other = {};
const {
  w: {
    WeakRef: keptByBranch
  }
} = {
  w: other ? _globalThis : _globalThis
};
export default [keptByBranch];