// Both reads address the original parameter, even after the first assignment
// rebinds it. Keep the receiver until the second read.
export function read(xs) {
  let flat;
  ({ at: xs, flat } = xs);
  return flat;
}
