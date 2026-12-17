// The enum selects the static owner only on the supplied branch.
// Preserve the empty alternative and resolve the key at the call site.
enum Keys { owner = 'Array' }
export function read(flag) {
  return (({ from }: { from?: typeof Array.from } = {}) => from)(flag ? globalThis[Keys.owner] : {});
}
