import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
// Extracting the parameter cannot serve both nested receiver choices.
// Leave the pattern in place so the caller can still supply its receiver.
export function read({
  outer: {
    data: {
      find
    } = {
      find: _findMaybeArray(load(1))
    }
  } = load(2)
}) {
  return find;
}