import "core-js/modules/es.string.at";
// `ConstructorParameters<typeof Holder>[0]` resolves from the last public constructor overload
// (`input: string`), narrowing `value.at(0)` strictly to `es.string.at`.
class Holder {
  constructor(input: number[]);
  constructor(input: string);
  constructor(input: number[] | string) {}
}
function first(value: ConstructorParameters<typeof Holder>[0]) {
  return value.at(0);
}
export const result = first("hello");