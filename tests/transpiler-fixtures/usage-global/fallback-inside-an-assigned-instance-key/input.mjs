// The outer values read must leave the inner fallback in control
// of the receiver. The supplied data can be a string or an array.
export function read(box) {
  let at;
  ({ values: { data: { at } = [] } = {} } = box);
  return at;
}
