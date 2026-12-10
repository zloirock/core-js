import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
// Single-quasi TemplateLiteral computed keys narrow `data[`foo`].at(0)` strictly to
// `es.string.at` and `data[`bar`].includes(1)` strictly to `es.array.includes`.
declare const data: {
  foo: string;
  bar: number[];
};
data[`foo`].at(0);
data[`bar`].includes(1);