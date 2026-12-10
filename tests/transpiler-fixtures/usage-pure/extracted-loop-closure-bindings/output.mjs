import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
// Both extracted (`name`, `find`) and residual (`label`) locals retain their per-iteration closure.
export function register(rows, handlers) {
  for (const row of rows) {
    const name = _nameMaybeFunction(row);
    const {
        label
      } = row,
      find = _findMaybeArray(row);
    handlers[label] = () => [name, find()];
  }
}