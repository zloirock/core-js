import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
// Cross-product of key union (`'at' | 'from'`) and receiver union (`[3] | Array`) injects
// both `es.array.at` and `es.array.from`.
let mixedKey = 'at';
if (c) mixedKey = 'from';
var recv = [3];
if (d) recv = Array;
export const crossProduct = recv[mixedKey];