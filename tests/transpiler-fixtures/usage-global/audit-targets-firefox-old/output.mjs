import "core-js/modules/es.array.includes";
// Firefox 78 ESR baseline supports `Array#flat` natively while still needing `es.array.includes`.
const arr = [1, 2, 3];
const flat = arr.flat();
const includes = arr.includes(2);
console.log(flat, includes);