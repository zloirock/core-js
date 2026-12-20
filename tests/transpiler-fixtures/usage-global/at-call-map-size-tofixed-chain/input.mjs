// `Map#size` narrows to number: direct `.toFixed(2)` injects `es.number.to-fixed` and `.at(0)` injects no array/string polyfill.
new Map().size.toFixed(2);
new Map().size.at(0);
