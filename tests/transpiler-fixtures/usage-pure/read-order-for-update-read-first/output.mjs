import _globalThis from "@core-js/pure/actual/global-this";
import _Promise from "@core-js/pure/actual/promise";
var _globalThis$PromiseWritten;
// The first update reads the ponyfill. The next update sees the preceding store.
let r;
const Shim = function Shim() {};
const out = [];
for (let i = 0; i < 2; out[out.length] = (!_globalThis$PromiseWritten ? _Promise : Promise) === Shim, _globalThis.Promise = Shim, _globalThis$PromiseWritten = true, i++) {}
r = out;
use(r);