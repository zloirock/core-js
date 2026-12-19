import "core-js/modules/es.array.at";
// Optional call preserves the function return annotation `: number[]` over an opaque body.
declare const raw: any;
function getArr(): number[] {
  return raw;
}
getArr?.().at(-1);