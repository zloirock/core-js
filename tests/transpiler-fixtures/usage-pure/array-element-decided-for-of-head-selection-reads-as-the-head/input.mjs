// Each loop head holds a known constructor. Its fallback can be dropped, and the native pattern reads groupBy
// or try from that constructor.
for (const M of [Map]) {
  const [{ groupBy }, count] = [M || Object, 1];
  use(groupBy, count);
}
for (const P of [Promise]) {
  const [{ try: attempt }] = [P ?? Object];
  use(attempt);
}
