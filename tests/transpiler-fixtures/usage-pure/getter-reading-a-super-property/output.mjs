import _at from "@core-js/pure/actual/instance/at";
// Only the getter has the home object needed for this super read.
// Moving its return into the enclosing function would be invalid.
export function read(proto) {
  const at = _at({
    __proto__: proto,
    get slot() {
      return super.x;
    }
  }.slot);
  return at;
}