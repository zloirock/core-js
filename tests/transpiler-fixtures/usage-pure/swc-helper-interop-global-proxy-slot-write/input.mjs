// SWC helper package shape: named `_` export aliased to a neutral local name `wrap` from
// `@swc/helpers/_/_interop_require_default` exercises the SOURCE-based helper matcher so the
// write taints `Map` and keeps `new Map` native.
import { _ as wrap } from "@swc/helpers/_/_interop_require_default";
var _g = wrap(require("@core-js/pure/actual/global-this"));
_g.default.Map = Shim;
new Map([[1, 2]]);
