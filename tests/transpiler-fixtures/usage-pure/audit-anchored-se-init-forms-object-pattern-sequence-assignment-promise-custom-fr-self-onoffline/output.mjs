import _globalThis from "@core-js/pure/actual/global-this";
import _Promise from "@core-js/pure/actual/promise/constructor";
// An assignment nested in an anchored sequence prefix collapses its `self` hop to `_globalThis`
// while the outer loop declarator reads `customFR: fr` off `_Promise`.
let customFR, outFR;
for (const {
  customFR: fr
} = ({
  onoffline: customFR
} = _globalThis, _Promise); !outFR;) outFR = fr;
export const r = [customFR, outFR];