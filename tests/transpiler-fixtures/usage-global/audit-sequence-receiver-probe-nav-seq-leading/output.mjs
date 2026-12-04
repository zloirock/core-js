import "core-js/modules/es.global-this";
import "core-js/modules/web.self";
// The optional navigation runs in the discarded first position of a sequence. Its global dependencies remain,
// and the value is 'x'.
globalThis.seqBox = {
  list: ['ab', 'cd'],
  n: 7
};
export const seqLeading = (globalThis.window?.self.seqBox.n, 'x');