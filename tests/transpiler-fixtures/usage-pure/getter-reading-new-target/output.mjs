import _at from "@core-js/pure/actual/instance/at";
// Even in a constructor, new.target is undefined inside the getter.
// Moving the read to the constructor would skip the array fallback.
export function Holder() {
  const at = _at({
    get slot() {
      return new.target || [];
    }
  }.slot);
  this.method = at;
}