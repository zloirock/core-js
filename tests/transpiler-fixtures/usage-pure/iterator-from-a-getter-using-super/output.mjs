import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
// The super read must stay on the getter's home object. Extract
// the iterator from the value returned by the getter.
export function read(proto) {
  const it = _getIteratorMethod({
    __proto__: proto,
    get slot() {
      return super.x;
    }
  }.slot);
  return it;
}