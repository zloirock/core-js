import "core-js/modules/es.string.at";
// Flow `typeof name` annotation narrows an opaque value to string without init masking.
function greet(name: string, raw: any) {
  const alias: typeof name = raw;
  alias.at(-1);
}