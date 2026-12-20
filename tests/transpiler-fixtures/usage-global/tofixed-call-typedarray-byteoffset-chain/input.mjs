// `Uint8Array#byteOffset` narrows to number, so chained `.at(0)` injects no array/string polyfill.
new Uint8Array(8).byteOffset.toFixed(2);
new Uint8Array(8).byteOffset.at(0);
