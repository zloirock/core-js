// IIFE return annotation `: number[]` narrows an opaque body.
declare const raw: any;
(function getArr(): number[] {
  return raw;
})().at(-1);
