// A quiet computed realm hop (`globalThis.window['window'].Number`) rides the landing onto
// `_globalThis.Number` just like its dotted twin.
let i;
export const computedHopRidesTheFold = (i = globalThis.window['window'].Number)?.isInteger(1);
export { i };
