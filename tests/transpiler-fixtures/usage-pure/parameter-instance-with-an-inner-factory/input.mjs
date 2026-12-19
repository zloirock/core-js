// The factory supplies a missing slot. A supplied slot needs the same method
// without calling the factory.
export function read({ items: { find } = loadItems() }) {
  return find;
}
