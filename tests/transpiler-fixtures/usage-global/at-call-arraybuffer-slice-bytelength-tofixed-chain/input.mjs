// `ArrayBuffer#slice().byteLength` narrows to number: direct `.toFixed(2)` injects `es.number.to-fixed` and `.at(0)` injects no array/string polyfill.
new ArrayBuffer(8).slice(0, 4).byteLength.toFixed(2);
new ArrayBuffer(8).slice(0, 4).byteLength.at(0);
