// A comma-joined destructuring of a static that the target has natively, in a `case` body.
// The sequence is split into statements, the static stays as written and nothing is imported.
export function read(which) {
  let of;
  switch (which) {
    case 1:
      ({
        of
      } = Array);
      break;
    default:
      of = null;
  }
  return of;
}