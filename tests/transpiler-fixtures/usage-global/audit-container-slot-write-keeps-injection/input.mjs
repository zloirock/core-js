// Global injection follows written/repositioned container slots and reaching bindings, while an
// unknown receiver injects no static (`es.object.group-by` stays absent).
const w = { k: Object };
w.k = Map;
const { k: { groupBy } } = w;
const b = [Object];
b.reverse();
const { 0: { entries } } = b;
let O = Object;
O = Promise;
const { allSettled: reachingValue } = O;
const cleanContainer = { k: Object };
const { k: { fromEntries: viaCleanContainer } } = cleanContainer;
export function unknownReceiverNoStaticInjection(anything) {
  const { groupBy: nothingInjected } = anything;
  return nothingInjected;
}
const repositioned = [{ q: 1 }, Array];
const methodName = 'reverse';
repositioned[methodName]();
export const viaRepositionedMember = typeof repositioned[0].of;
export { groupBy, entries, reachingValue, viaCleanContainer };
