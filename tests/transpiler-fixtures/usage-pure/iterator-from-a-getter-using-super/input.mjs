// The super read must stay on the getter's home object. Extract
// the iterator from the value returned by the getter.
export function read(proto) {
  const { slot: { [Symbol.iterator]: it } } = { __proto__: proto, get slot() { return super.x; } };
  return it;
}
