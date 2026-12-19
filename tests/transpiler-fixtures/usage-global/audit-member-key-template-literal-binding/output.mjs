import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
// Const-bound single-quasi TemplateLiteral computed keys narrow `data[sKey].at(0)` strictly to
// `es.string.at` and `data[aKey].includes(1)` strictly to `es.array.includes`.
declare const data: {
  foo: string;
  bar: number[];
};
const sKey = `foo`;
const aKey = `bar`;
data[sKey].at(0);
data[aKey].includes(1);