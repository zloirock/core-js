// A `||` / `??` parameter default whose left always yields a constructor through a call, an IIFE,
// a static container slot, a class static, or a sequence expression mirrors that left into a
// literal whose non-polyfilled keys read off the preserved left argument.
const mkM = () => Map;
const box = { U: Map };
class K { static U = Map; }
export function viaCall({ groupBy, prototype } = mkM() || Object) { return [groupBy, prototype]; }
export function viaIife({ groupBy, prototype } = (() => Map)() ?? Object) { return [groupBy, prototype]; }
export function viaSlot({ groupBy, prototype } = box.U || Object) { return [groupBy, prototype]; }
export function viaStatic({ groupBy, prototype } = K.U ?? Object) { return [groupBy, prototype]; }
export function viaSequence({ groupBy, prototype } = (0, mkM()) || Object) { return [groupBy, prototype]; }
function local({ groupBy, prototype } = mkM() || Object) { return [groupBy, prototype]; }
export const viaLocal = local();
