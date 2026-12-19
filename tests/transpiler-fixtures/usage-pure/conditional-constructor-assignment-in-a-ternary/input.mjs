// Replacing the assignment must keep it in the true arm. On the other
// path the unassigned constructor still throws at the static read.
function read(flag) {
  let M, S;
  flag ? { Map: M, Set: S } = globalThis : 0;
  return M.groupBy([7], value => value);
}
