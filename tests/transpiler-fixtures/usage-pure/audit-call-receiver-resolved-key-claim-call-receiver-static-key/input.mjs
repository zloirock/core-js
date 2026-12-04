// The optional chain guards a call to get(). Its result receives at under a plain property name.
globalThis.claimBox = { list: ['ab', 'cd'], get: function () { return ['ef']; } };
export const callReceiverStaticKey = globalThis.window?.self.claimBox.get().at(0);
