// `DataView#getFloat32()` narrows to number, so chained `.at(0)` injects no array/string polyfill.
new DataView(new ArrayBuffer(8)).getFloat32(0).toFixed(2);
new DataView(new ArrayBuffer(8)).getFloat32(0).at(0);
