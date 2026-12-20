// Function expression return annotation `: number[]` narrows an opaque body.
declare const raw: any;
const getArr = function (): number[] {
  return raw;
};
getArr().at(-1);
