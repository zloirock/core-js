// A quiet computed realm hop below the fold (`globalThis['window'].window.Number`) rides the landing
// onto `_globalThis.Number` just like its dotted twin.
let j;
export const computedHopBelowTheFoldRidesToo = (j = globalThis['window'].window.Number)?.isInteger(1);
export { j };
