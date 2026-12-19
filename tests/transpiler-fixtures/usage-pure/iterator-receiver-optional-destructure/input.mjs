// Destructuring `{ at }` from `globalThis.self.box?.list ?? []` collapses `globalThis.self` to `_self` and extracts `_at(...)`.
export function read(choice) {
  const effects = [];
  globalThis.box = choice ? { list: [3] } : null; const { at } = globalThis.self.box?.list ?? []; return at.call([3], 0);
}
