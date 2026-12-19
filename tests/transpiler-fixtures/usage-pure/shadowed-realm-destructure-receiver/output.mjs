import _at from "@core-js/pure/actual/instance/at";
// Extract the instance property from the parameter that shadows the realm name.
export function read(self) {
  const at = _at(self);
  return at;
}