// The first read supplies the nested receiver. A queued rewrite of
// the same property must not erase the method or the following read.
export function read(box) {
  let at, a, x;
  ({ values: { a, data: { at } = [] } = {}, x } = box);
  return [at, a, x];
}
