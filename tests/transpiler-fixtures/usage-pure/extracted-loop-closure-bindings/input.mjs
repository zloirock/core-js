// Both extracted (`name`, `find`) and residual (`label`) locals retain their per-iteration closure.
export function register(rows, handlers) {
  for (const row of rows) {
    const { name, label, find } = row;
    handlers[label] = () => [name, find()];
  }
}
