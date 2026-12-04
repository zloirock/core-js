import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The ESM fixture uses Array.from and an array's at method. Usage-global inserts both dependencies as imports.
Array.from([1, 2]);
[].at(0);