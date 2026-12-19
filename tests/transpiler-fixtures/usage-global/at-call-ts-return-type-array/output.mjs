import "core-js/modules/es.array.at";
// Function return annotation `: number[]` narrows an opaque body.
declare const raw: any;
function getArr(): number[] {
  return raw;
}
getArr().at(-1);