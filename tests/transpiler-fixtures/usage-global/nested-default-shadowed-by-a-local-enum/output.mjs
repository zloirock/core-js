import "core-js/modules/es.array.at";
// The parameter calls the outer function. Moving its default into the
// body would read the local enum before initialization.
function fallback() {
  return [7];
}
export function read({
  row: {
    at
  } = fallback()
}: {
  row?: number[];
}) {
  enum fallback {
    A = 1
  }
  return [at?.call([7], 0), fallback.A];
}