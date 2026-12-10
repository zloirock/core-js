// Parameter-default synth swap over a sealed probe emits the probe read ahead of the mirrored
// `{ getPrototypeOf: _Object$getPrototypeOf }` default literal.
export function viaSealedSynthDefault({ getPrototypeOf: sp1 } = (globalThis.window?.self.window).Object) { return sp1; }
