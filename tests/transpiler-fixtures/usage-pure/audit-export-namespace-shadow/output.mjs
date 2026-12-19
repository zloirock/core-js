import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// `export * as Ns from './ns.js'` creates no local binding; verify that namespace re-export
// syntax coexists cleanly with polyfill emission for local Array instance methods.
export * as Ns from './ns.js';
const arr = [1, 2, 3];
_includesMaybeArray(arr).call(arr, 1);
_flatMaybeArray(arr).call(arr);