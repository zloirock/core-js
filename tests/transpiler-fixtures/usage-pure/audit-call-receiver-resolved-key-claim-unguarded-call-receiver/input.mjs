// The call receiver is unguarded. Evaluate get() and the increment in the computed at key in source order.
globalThis.claimBox = { list: ['ab', 'cd'], get: function () { return ['ef']; } };
let k = 0;
// the same claim WITHOUT an enclosing guard keeps its own emission - the negative that pins the
// consumed-nav condition rather than the mere presence of a claim
export const unguardedCallReceiver = globalThis.self.claimBox.get()[(k++, 'at')](0);
export { k };
