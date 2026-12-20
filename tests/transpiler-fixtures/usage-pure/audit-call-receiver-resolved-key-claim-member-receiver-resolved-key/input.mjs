// The optional chain guards the list receiver. The computed key increments k before selecting at.
globalThis.claimBox = { list: ['ab', 'cd'], get: function () { return ['ef']; } };
let k = 0;
export const memberReceiverResolvedKey = globalThis.window?.self.claimBox.list[(k++, 'at')](0);
export { k };
