// A local default can stand in for the slot. The method still belongs
// to the supplied array when the default is skipped.
const fallback = [1];
export function read({ items: { find } = fallback }) {
  return find;
}
