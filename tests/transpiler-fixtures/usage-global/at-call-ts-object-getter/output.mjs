import "core-js/modules/es.array.at";
// Object-literal getter return annotation `: number[]` narrows an opaque body.
declare const raw: any;
const obj = {
  get items(): number[] {
    return raw;
  }
};
obj.items.at(-1);