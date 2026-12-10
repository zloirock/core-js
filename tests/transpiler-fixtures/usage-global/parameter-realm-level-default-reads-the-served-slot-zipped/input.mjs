// A realm key nested in a parameter's pattern reads `Iterator.zip` through the `globalThis` default,
// and its inner `= Set` default stays live because callers may pass an object lacking `Iterator`.
export function zipped({ Iterator: { zip } = Set } = globalThis) {
  return zip;
}
