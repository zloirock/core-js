import "core-js/modules/es.string.repeat";
import "core-js/modules/es.number.to-fixed";
// `typeof obj.count` narrows `x` to `number` with no initializer: `.at(0)` emits no array/string `.at`.
declare const obj: {
  count: number;
};
type T = typeof obj.count;
declare const x: T;
x.toFixed(2);
// @ts-expect-error number has no .at; losing narrowing would emit array/string .at
x.at(0);