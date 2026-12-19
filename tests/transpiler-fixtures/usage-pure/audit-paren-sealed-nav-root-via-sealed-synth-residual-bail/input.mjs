// Parameter-default synth swap with a custom sibling (`customK`) preserves the sealed probe via
// an IIFE guard returning `{ groupBy: _Object$groupBy, get customK() { ... } }`.
export function viaSealedSynthResidualBail({ groupBy: sn1, customK: sn2 } = (globalThis.window?.self.window).Object) { return [sn1, sn2]; }
