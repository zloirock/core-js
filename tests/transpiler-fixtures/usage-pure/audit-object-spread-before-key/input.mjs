// A spread BEFORE an explicit own property (`{ ...base, foo: [1, 2, 3] }`) is overridden by
// the explicit key, so `obj.foo` still narrows to Array and emits `_atMaybeArray`.
const base = { foo: 1 };
const obj = {
  ...base,
  foo: [1, 2, 3]
};
const r = obj.foo;
r.at(0);
