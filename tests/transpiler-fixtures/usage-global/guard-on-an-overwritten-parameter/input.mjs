// The guard describes the old function. The assignment can replace it
// with an array, so the subsequent includes call still needs a polyfill.
export function read(xs) {
  if (typeof xs === 'function') {
    let flat;
    ({ at: xs, flat } = xs);
    return [xs.includes(42), flat];
  }
}
