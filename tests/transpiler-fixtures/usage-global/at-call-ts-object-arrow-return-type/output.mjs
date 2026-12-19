import "core-js/modules/es.array.at";
// Object arrow property return annotation `: number[]` narrows an opaque body.
declare const raw: any;
const obj = {
  getArr: (): number[] => raw
};
obj.getArr().at(-1);