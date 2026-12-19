// The sibling remains in order. Only a missing slot runs the factory,
// and the supplied value also needs the instance method.
export function read({ id, items: { find } = loadItems(1) }, extra) {
  return [id, find, extra];
}
