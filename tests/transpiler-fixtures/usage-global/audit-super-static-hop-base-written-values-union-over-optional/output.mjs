import "core-js/modules/es.array.of";
// An optional member hop over a branching container base union resolves `super.of` to `es.array.of`.
let optionalNs = {
  Base: Boolean
};
if (c) optionalNs = {
  Base: Array
};
class OverOptional extends optionalNs?.Base {
  static go() {
    return super.of(1);
  }
}
export { OverOptional };