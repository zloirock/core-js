// Reading the receiver through a local alias can revisit the
// parameter while its pattern is being lowered. Keep the write.
export function read(xs, other) {
  let box = xs;
  if (other) box = other;
  if (typeof xs === 'function') {
    let flat;
    ({ at: xs, flat } = box);
    return [xs.includes(42), flat];
  }
}
