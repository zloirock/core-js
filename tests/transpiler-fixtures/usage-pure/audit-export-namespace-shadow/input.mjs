// `export * as Ns from './ns.js'` creates no local binding; verify that namespace re-export
// syntax coexists cleanly with polyfill emission for local Array instance methods.
export * as Ns from './ns.js';
const arr = [1, 2, 3];
arr.includes(1);
arr.flat();
