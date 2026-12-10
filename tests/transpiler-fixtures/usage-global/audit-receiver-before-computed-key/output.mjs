import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.global-this";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
import "core-js/modules/web.self";
// Usage-global parity for computed-key member calls across nav, plain, literal, and local-binding
// receivers (receiver capture/evaluation ordering is locked by the pure twin).
globalThis.orderBox = {
  list: ['ab', 'cd'],
  n: 4
};
let k = 0;
export const memberReceiver = globalThis.window?.self.orderBox.list[k++, 'at'](0);
export const memberReceiverPlain = globalThis.orderBox.list[k++, 'at'](0);
export const deepMemberReceiver = globalThis.window?.self.orderBox.list[k++, 'includes']('a');

// A literal receiver is constructed before its computed key; an unchanged local binding needs no capture.
const bound = ['ab', 'cd'];
export const literalReceiver = ['ab', 'cd'][k++, 'at'](0);
export const bindingReceiver = bound[k++, 'at'](0);
export { k };