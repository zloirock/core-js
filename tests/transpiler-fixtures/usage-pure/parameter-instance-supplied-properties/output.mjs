// A known custom object keeps its own properties, including undefined values, even with a literal
// default (`at = 1`) that would otherwise allow body extraction for an array argument.
function read({
  at = 1,
  flat
}) {
  return [at, flat];
}
export const result = read({
  at: undefined,
  flat: custom
});