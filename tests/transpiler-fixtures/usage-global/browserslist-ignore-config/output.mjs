import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// Ignoring Browserslist bypasses both the local Chrome config and host targets. Keep the Array.from polyfill.
Array.from(x);