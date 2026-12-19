// The parameter supplies the root at runtime. The keys lookup stays generic and the Array property is read
// from the parameter.
let hits = 0;
export function fromParameter(root) {
  let paramBind, paramFrom;
  ({ Object: { keys: { [(hits++, 'bind')]: paramBind } }, Array: { [(hits++, 'from')]: paramFrom } } = root);
  return [typeof paramBind, typeof paramFrom];
}
