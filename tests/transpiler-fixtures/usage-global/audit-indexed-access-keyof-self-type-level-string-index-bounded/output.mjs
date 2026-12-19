import "core-js/modules/es.array.at";
// Intersecting with `string` (`T[keyof T & string]`) excludes symbol keys and narrows `.at(0)`
// strictly to `es.array.at`.
export function stringKey<T extends Record<string, number[]>>(value: T[keyof T & string]) {
  return value.at(0);
}