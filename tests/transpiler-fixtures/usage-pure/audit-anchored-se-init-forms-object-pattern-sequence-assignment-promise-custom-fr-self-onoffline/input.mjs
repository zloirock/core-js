// An assignment nested in an anchored sequence prefix collapses its `self` hop to `_globalThis`
// while the outer loop declarator reads `customFR: fr` off `_Promise`.
let customFR, outFR;
for (const { Promise: { customFR: fr } } = (({ self: { onoffline: customFR } } = globalThis), globalThis); !outFR;) outFR = fr;

export const r = [customFR, outFR];
