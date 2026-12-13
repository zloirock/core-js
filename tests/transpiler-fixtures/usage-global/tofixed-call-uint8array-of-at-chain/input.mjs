// `Uint8Array.of().at(0)` narrows to number, so direct chained `.includes(1)` injects no array/string polyfill.
Uint8Array.of(1, 2, 3).at(0).toFixed(2);
Uint8Array.of(1, 2, 3).at(0).includes(1);
