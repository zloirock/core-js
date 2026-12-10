import "core-js/modules/es.string.includes";
// `Record<PropertyKey, string>` constrains symbol keys too, narrowing `t[k].includes('a')`
// strictly to `es.string.includes`.
function bounded<T extends Record<PropertyKey, string>>(t: T, k: keyof T) {
  return t[k].includes('a');
}