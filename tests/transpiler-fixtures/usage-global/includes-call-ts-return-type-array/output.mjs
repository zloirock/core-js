import "core-js/modules/es.array.includes";
// Declared return type `: number[]` narrows `getArr().includes(1)` to `es.array.includes` despite an opaque body.
declare const raw: any;
function getArr(): number[] {
  return raw;
}
getArr().includes(1);