import "core-js/modules/es.array.at";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.at";
import "core-js/modules/web.self";
// The optional chain guards a call to get(). Its result receives at under a plain property name.
globalThis.claimBox = {
  list: ['ab', 'cd'],
  get: function () {
    return ['ef'];
  }
};
export const callReceiverStaticKey = globalThis.window?.self.claimBox.get().at(0);