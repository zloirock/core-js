// `DataView#byteLength` narrows to number, so chained `.at(0)` injects no array/string polyfill.
new DataView(new ArrayBuffer(8)).byteLength.toFixed(2);
new DataView(new ArrayBuffer(8)).byteLength.at(0);
