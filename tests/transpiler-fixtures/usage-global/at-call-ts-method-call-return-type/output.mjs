import "core-js/modules/es.array.at";
// Object method return annotation `: number[]` narrows an opaque body.
declare const raw: any;
const obj = {
  getArr(): number[] {
    return raw;
  }
};
obj.getArr().at(-1);