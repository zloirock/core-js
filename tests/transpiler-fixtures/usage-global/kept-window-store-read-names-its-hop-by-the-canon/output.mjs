import "core-js/modules/es.global-this";
import "core-js/modules/web.self";
// Reads through a stored window keep the written self hops. Usage-global loads their dependencies.
let n;
const key = 'window';
export const literalKey = (n = globalThis['window']).self.literalSlot;
export const templateKey = (n = globalThis[`window`]).self.templateSlot;
export const boundKey = (n = globalThis[key]).self.boundSlot;
export const deeperRun = (n = globalThis['window']).self.self.deeperSlot;
export const backedStore = (n = globalThis.window.self).self.backedSlot;
export { n };