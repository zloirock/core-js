// Cross-product of key union (`'at' | 'from'`) and receiver union (`[3] | Array`) injects
// both `es.array.at` and `es.array.from`.
let mixedKey = 'at';
if (c) mixedKey = 'from';
var recv = [3];
if (d) recv = Array;
export const crossProduct = recv[mixedKey];
