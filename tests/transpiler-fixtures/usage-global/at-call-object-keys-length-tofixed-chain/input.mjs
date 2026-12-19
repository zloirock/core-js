// `Object.keys(x).length` narrows to number: direct `.toFixed(2)` injects `es.number.to-fixed` and `.at(0)` injects no array/string polyfill.
Object.keys(x).length.toFixed(2);
Object.keys(x).length.at(0);
