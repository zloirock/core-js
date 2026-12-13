import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Flow `typeof name` annotation narrows an opaque value to string without init masking.
function foo(name: string, raw: any) {
  const alias: typeof name = raw;
  _atMaybeString(alias).call(alias, -1);
}